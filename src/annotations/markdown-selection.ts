import type { Segment, SourceSpan } from '../transcript/parser';

export interface Character {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

function renderedCharacters(text: string): Character[] {
  let offset = 0;
  return Array.from(text, (value) => {
    const character = { value, start: offset, end: offset + value.length };
    offset += value.length;
    return character;
  });
}

export function normalized(characters: readonly Character[]): Character[] {
  const result: Character[] = [];
  for (const character of characters) {
    if (/\s/.test(character.value)) {
      const last = result.at(-1);
      if (!last) continue;
      if (last.value === ' ') result[result.length - 1] = { ...last, end: character.end };
      else result.push({ ...character, value: ' ' });
    } else result.push(character);
  }
  if (result.at(-1)?.value === ' ') result.pop();
  return result;
}

function markdownCharacters(
  source: string,
  segment: Pick<Segment, 'body'>,
  excluded: readonly SourceSpan[],
) {
  const raw = source.slice(segment.body.start, segment.body.end);
  const hidden = new Set<number>();
  const envelopes: {
    start: number;
    end: number;
    contentStart: number;
    contentEnd: number;
    atomic: boolean;
    code?: boolean;
  }[] = [];
  const hide = (start: number, end: number): void => {
    for (let i = start; i < end; i++) hidden.add(i);
  };
  for (const span of excluded)
    hide(
      Math.max(0, span.start - segment.body.start),
      Math.min(raw.length, span.end - segment.body.start),
    );
  const escaped = new Set<number>();
  for (let i = 0; i < raw.length - 1; i++)
    if (!hidden.has(i) && raw[i] === '\\' && /[\\`*_{}[\]()#+\-.!|>~=&<]/.test(raw[i + 1] ?? '')) {
      hidden.add(i);
      escaped.add(i + 1);
      i++;
    }
  const code: { start: number; end: number }[] = [];
  for (const match of raw.matchAll(/(`+)([^\n]*?)\1/g)) {
    if (hidden.has(match.index) || escaped.has(match.index)) continue;
    const delimiter = match[1]?.length ?? 0;
    const start = match.index + delimiter;
    const end = match.index + match[0].length - delimiter;
    hide(match.index, start);
    hide(end, end + delimiter);
    code.push({ start: match.index, end: end + delimiter });
    envelopes.push({
      start: match.index,
      end: end + delimiter,
      contentStart: start,
      contentEnd: end,
      atomic: true,
      code: true,
    });
  }
  const syntax = raw
    .split('')
    .map((char, index) =>
      hidden.has(index) ||
      escaped.has(index) ||
      code.some((span) => index >= span.start && index < span.end)
        ? '\uFFFC'
        : char,
    )
    .join('');
  for (const match of syntax.matchAll(
    /!?\[([^\]\n]+)\]\((?:\\.|[^)\\\n])*\)|\[\[([^|\]\n]+)\|([^\]\n]+)\]\]/g,
  )) {
    if (hidden.has(match.index)) continue;
    if (match[0].startsWith('!')) {
      hide(match.index, match.index + match[0].length);
      continue;
    }
    const label = match[1] ?? match[3];
    if (!label) continue;
    const labelOffset = match[1] ? 1 : match[0].indexOf('|') + 1;
    const start = match.index + labelOffset;
    const end = start + label.length;
    hide(match.index, start);
    hide(end, match.index + match[0].length);
    envelopes.push({
      start: match.index,
      end: match.index + match[0].length,
      contentStart: start,
      contentEnd: end,
      atomic: true,
    });
  }
  for (;;) {
    const size = hidden.size;
    const current = syntax
      .split('')
      .map((char, index) => (hidden.has(index) ? '\uFFFC' : char))
      .join('');
    for (const match of current.matchAll(/(\*\*|__|~~|==|\*|_)([^\n]+?)\1/g)) {
      if (hidden.has(match.index)) continue;
      const delimiter = match[1] ?? '';
      const content = match[2] ?? '';
      if (
        delimiter.startsWith('_') &&
        /[\p{L}\p{N}]/u.test(raw[match.index - 1] ?? '') &&
        /[\p{L}\p{N}]/u.test(content[0] ?? '')
      )
        continue;
      const start = match.index + delimiter.length;
      const end = start + content.length;
      hide(match.index, start);
      hide(end, end + delimiter.length);
      envelopes.push({
        start: match.index,
        end: end + delimiter.length,
        contentStart: start,
        contentEnd: end,
        atomic: false,
      });
    }
    if (hidden.size === size) break;
  }
  for (const match of syntax.matchAll(/\[\[([^|\]\n]+)\]\]/g)) {
    if (hidden.has(match.index)) continue;
    hide(match.index, match.index + 2);
    hide(match.index + match[0].length - 2, match.index + match[0].length);
  }
  const entities = new Map<number, { value: string; end: number }>();
  let supported = !/<[!/?a-z][^>]*>/i.test(syntax) && !/^ {0,3}(?:[-+*] |\d+[.)] |>)/m.test(syntax);
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00a0',
  };
  for (const match of syntax.matchAll(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi)) {
    if (hidden.has(match.index)) continue;
    const token = match[1] ?? '';
    const number = token.startsWith('#')
      ? Number.parseInt(token.slice(/^#x/i.test(token) ? 2 : 1), /^#x/i.test(token) ? 16 : 10)
      : NaN;
    const value =
      token.startsWith('#') &&
      number > 0 &&
      number <= 0x10ffff &&
      !(number >= 0xd800 && number <= 0xdfff)
        ? String.fromCodePoint(number)
        : named[token];
    if (value === undefined) {
      supported = false;
      continue;
    }
    const end = match.index + match[0].length;
    entities.set(match.index, { value, end });
    hide(match.index, end);
  }
  const characters: Character[] = [];
  let offset = 0;
  for (const value of raw) {
    const entity = entities.get(offset);
    if (entity) characters.push({ value: entity.value, start: offset, end: entity.end });
    else if (!hidden.has(offset))
      characters.push({ value, start: offset, end: offset + value.length });
    offset += value.length;
  }
  return { characters, envelopes, supported };
}

export function visibleCharacters(
  source: string,
  span: SourceSpan,
  excluded: readonly SourceSpan[],
): Character[] {
  const mapped = markdownCharacters(source, { body: span }, excluded);
  if (!mapped.supported) return [];
  return normalized(mapped.characters).map((item) => ({
    ...item,
    start: item.start + span.start,
    end: item.end + span.start,
  }));
}

/** Conservative source map for common inline Markdown; unsupported renderings fail closed. */
export function markdownSelectionSpan(
  source: string,
  segment: Segment,
  rendered: string,
  from: number,
  to: number,
  excluded: readonly SourceSpan[],
): (SourceSpan & { readonly insertionOffset?: number }) | null {
  if (from < 0 || to <= from || to > rendered.length) return null;
  const { characters, envelopes, supported } = markdownCharacters(source, segment, excluded);
  if (!supported) return null;
  const mapped = normalized(characters);
  const visible = normalized(renderedCharacters(rendered));
  if (mapped.map((item) => item.value).join('') !== visible.map((item) => item.value).join(''))
    return null;
  const first = visible.findIndex((item) => item.end > from);
  let last = visible.length - 1;
  while (last >= 0 && (visible[last]?.start ?? Infinity) >= to) last--;
  let start = mapped[first]?.start;
  let end = mapped[last]?.end;
  if (start === undefined || end === undefined || end <= start) return null;
  let insertionOffset: number | undefined;
  for (const envelope of envelopes) {
    if (start >= envelope.contentEnd || end <= envelope.contentStart) continue;
    if (envelope.code && (start > envelope.contentStart || end < envelope.contentEnd)) return null;
    if (envelope.atomic && (start > envelope.contentStart || end < envelope.contentEnd)) {
      if (end <= envelope.contentEnd) insertionOffset = segment.body.start + envelope.end;
      continue;
    }
    if (start === envelope.contentStart) start = envelope.start;
    if (end === envelope.contentEnd) end = envelope.end;
  }
  return {
    start: segment.body.start + start,
    end: segment.body.start + end,
    ...(insertionOffset !== undefined ? { insertionOffset } : {}),
  };
}

export function markdownPointOffset(
  source: string,
  segment: Segment,
  rendered: string,
  at: number,
  excluded: readonly SourceSpan[],
): number | null {
  if (at < 0 || at > rendered.length) return null;
  const { characters, envelopes, supported } = markdownCharacters(source, segment, excluded);
  if (!supported) return null;
  const mapped = normalized(characters);
  const visible = normalized(renderedCharacters(rendered));
  if (mapped.map((item) => item.value).join('') !== visible.map((item) => item.value).join(''))
    return null;
  let index = visible.findIndex((item) => item.end >= at);
  let offset = at === 0 ? mapped[0]?.start : mapped[index]?.end;
  if (offset === undefined) return null;
  const isWordCharacter = (value: string): boolean => /[\p{L}\p{M}\p{N}_]/u.test(value);
  if (
    !isWordCharacter(visible[index]?.value ?? '') &&
    visible[index]?.end === at &&
    isWordCharacter(visible[index + 1]?.value ?? '')
  )
    index++;
  const pointOffset = mapped[index]?.end;
  if (pointOffset === undefined) return null;
  for (const envelope of envelopes)
    if (envelope.code && pointOffset > envelope.contentStart && pointOffset <= envelope.contentEnd)
      return null;
  if (isWordCharacter(visible[index]?.value ?? ''))
    while (isWordCharacter(visible[index + 1]?.value ?? '')) index++;
  offset =
    at === 0 && !isWordCharacter(visible[index]?.value ?? '')
      ? mapped[0]?.start
      : mapped[index]?.end;
  if (offset === undefined) return null;
  for (const envelope of envelopes) {
    if (offset === envelope.contentEnd) offset = envelope.end;
  }
  return segment.body.start + offset;
}
