import { decodeCommentText, readCommentHeader } from './native-format';
import type { CommentHeader } from './native-format';
import { visibleCharacters } from './markdown-selection';
import { readAnchor, resolveAnchor } from './anchor';
import type { AnnotationAnchor } from './anchor';
import type { SourceSpan, TranscriptDocument } from '../transcript/parser';

export type AnnotationKind = 'obsidian' | 'html' | 'footnote' | 'callout';
export interface Annotation {
  readonly comment?: CommentHeader;
  readonly targetText?: string;
  readonly anchor?: AnnotationAnchor;
  readonly anchorTarget?: SourceSpan | null;
  readonly kind: AnnotationKind;
  readonly source: SourceSpan;
  readonly body: SourceSpan;
  readonly text: string;
  readonly segmentStart: number | null;
  readonly reference?: string;
  readonly definition?: SourceSpan;
}

/** Source coordinates, rather than matching quoted words, distinguish repeated phrases. */
export function readAnnotations(document: TranscriptDocument): readonly Annotation[] {
  const { source } = document;
  const result: Annotation[] = [];
  const definitions = new Map<string, { source: SourceSpan; body: SourceSpan }[]>();
  const key = (value: string): string => value.trim().toLowerCase();
  const add = (
    kind: AnnotationKind,
    start: number,
    end: number,
    body: SourceSpan,
    reference?: string,
    definition?: SourceSpan,
  ): void => {
    const segment = document.segments.find(
      (item) => start >= item.body.start && start < item.body.end,
    );
    const metadata = pendingAnchors.get(start);
    const ownedLineBreak =
      kind === 'callout' && metadata?.anchor.trailingLineBreak === true
        ? (/^\r?\n/.exec(source.slice(end))?.[0].length ?? 0)
        : 0;
    const comment =
      kind === 'obsidian' && !metadata
        ? readCommentHeader(source.slice(body.start, body.end))
        : undefined;
    const contentBody = comment ? { start: body.start + comment.bodyOffset, end: body.end } : body;
    const text = source.slice(contentBody.start, contentBody.end);
    result.push({
      ...(comment ? { comment } : {}),
      ...(metadata ? { anchor: metadata.anchor } : {}),
      kind,
      source: { start: metadata?.start ?? start, end: end + ownedLineBreak },
      body: contentBody,
      text: comment ? decodeCommentText(text) : text,
      segmentStart: segment?.source.start ?? null,
      ...(reference !== undefined ? { reference } : {}),
      ...(definition ? { definition } : {}),
    });
  };
  const pendingAnchors = new Map<number, { start: number; anchor: AnnotationAnchor }>();
  const references: { start: number; end: number; label: string }[] = [];
  let fence: { char: string; length: number } | null = null;
  for (let i = 0; i < source.length;) {
    if (document.frontmatter && i < document.frontmatter.end) {
      i = document.frontmatter.end;
      continue;
    }
    if (i === 0 || source[i - 1] === '\n') {
      const line = /^[^\n]*/.exec(source.slice(i))?.[0] ?? '';
      const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)/.exec(line);
      if (delimiter?.[1]) {
        if (!fence && !(delimiter[1][0] === '`' && delimiter[2]?.includes('`')))
          fence = { char: delimiter[1][0] ?? '`', length: delimiter[1].length };
        else if (
          fence &&
          delimiter[1][0] === fence.char &&
          delimiter[1].length >= fence.length &&
          !delimiter[2]?.trim()
        )
          fence = null;
        i += line.length + 1;
        continue;
      }
      if (fence || /^(?: {4}|\t)/.test(line)) {
        i += line.length + 1;
        continue;
      }
      const definition = /^ {0,3}\[\^([^\]]+)\]:[ \t]*/.exec(line);
      if (definition?.[1]) {
        let end = i + line.length;
        const continuation = /^\r?\n(?:[ \t]*\r?\n)*(?: {4}|\t)[^\n]*/;
        for (;;) {
          const next = continuation.exec(source.slice(end));
          if (!next) break;
          end += next[0].length;
        }
        const label = key(definition[1]);
        const contentEnd = source[end - 1] === '\r' ? end - 1 : end;
        const entry = {
          source: { start: i, end: contentEnd },
          body: { start: i + definition[0].length, end: contentEnd },
        };
        definitions.set(label, [...(definitions.get(label) ?? []), entry]);
        i = end;
        continue;
      }
      if (/^ {0,3}>[ \t]*\[!/.test(line)) {
        let end = i + line.length;
        while (/^\r?\n {0,3}>/.test(source.slice(end))) {
          const next = /^\r?\n[^\n]*/.exec(source.slice(end))?.[0] ?? '';
          end += next.length;
        }
        const contentEnd = source[end - 1] === '\r' ? end - 1 : end;
        add('callout', i, contentEnd, { start: i, end: contentEnd });
        i = end;
        continue;
      }
    }
    if (fence) {
      i++;
      continue;
    }
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (source[i] === '`') {
      const run = /^`+/.exec(source.slice(i))?.[0] ?? '`';
      let end = source.indexOf(run, i + run.length);
      while (end >= 0 && (source[end - 1] === '`' || source[end + run.length] === '`'))
        end = source.indexOf(run, end + run.length);
      i = end < 0 ? i + run.length : end + run.length;
      continue;
    }
    const delimiter = source.startsWith('<!--', i)
      ? ['<!--', '-->']
      : source.startsWith('%%', i)
        ? ['%%', '%%']
        : null;
    if (delimiter?.[0] && delimiter[1]) {
      const end = source.indexOf(delimiter[1], i + delimiter[0].length);
      if (end < 0) break; // An unfinished comment is preserved, never offered for destructive editing.
      const stop = end + delimiter[1].length;
      if (delimiter[0] === '<!--') {
        const header = /^\s*ts-annotation-anchor:\s*([\s\S]*?)\s*$/.exec(source.slice(i + 4, end));
        const anchor = header?.[1] ? readAnchor(header[1]) : null;
        if (anchor) {
          const gap = /^\s*/.exec(source.slice(stop))?.[0].length ?? 0;
          const next = source.startsWith('> ', stop + gap) ? stop + gap : stop;
          pendingAnchors.set(next, { start: i, anchor });
          i = stop;
          continue;
        }
      }

      add(delimiter[0] === '%%' ? 'obsidian' : 'html', i, stop, {
        start: i + delimiter[0].length,
        end,
      });
      i = stop;
      continue;
    }
    if (source.startsWith('^[', i)) {
      let depth = 1;
      let end = i + 2;
      for (; end < source.length && depth > 0; end++) {
        if (source[end] === '\\') end++;
        else if (source[end] === '[') depth++;
        else if (source[end] === ']') depth--;
      }
      if (!depth) {
        add('footnote', i, end, { start: i + 2, end: end - 1 });
        i = end;
        continue;
      }
    }
    const reference = /^\[\^([^\]\n]+)\]/.exec(source.slice(i));
    if (reference?.[1]) {
      references.push({ start: i, end: i + reference[0].length, label: reference[1] });
      i += reference[0].length;
      continue;
    }
    i++;
  }
  for (const reference of references) {
    const matches = definitions.get(key(reference.label));
    // Duplicate or missing definitions are ambiguous: retain Markdown without guessing a target.
    const definition = matches?.length === 1 ? matches[0] : undefined;
    if (definition)
      add(
        'footnote',
        reference.start,
        reference.end,
        definition.body,
        reference.label,
        definition.source,
      );
  }
  result.sort((a, b) => a.source.start - b.source.start);
  const excluded = result.flatMap((note) =>
    note.definition ? [note.source, note.definition] : [note.source],
  );
  return result.map((note) => {
    if (note.anchor)
      return { ...note, anchorTarget: resolveAnchor(document, note.anchor, excluded) };
    if (!note.comment && note.kind !== 'footnote') return note;
    const segment = document.segments.find((item) => item.source.start === note.segmentStart);
    let point = { start: note.source.start, end: note.source.start };
    if (!segment) return { ...note, anchorTarget: point };
    const characters = visibleCharacters(source, segment.body, excluded).filter(
      (item) => item.end <= note.source.start,
    );
    const preceding = characters.at(-1)?.end ?? segment.body.start;
    point = { start: preceding, end: preceding };
    let length = note.comment?.length;
    if (length === undefined && note.kind === 'obsidian') {
      // Adjacent comments do not interrupt the immediately preceding native highlight.
      let prefix = source.slice(segment.body.start, note.source.start);
      for (const span of [...excluded].sort((a, b) => b.start - a.start))
        if (span.start >= segment.body.start && span.end <= note.source.start)
          prefix =
            prefix.slice(0, span.start - segment.body.start) +
            prefix.slice(span.end - segment.body.start);
      const highlight = /(?:^|[^\\])==((?:(?!==)[^\n])*)==$/.exec(prefix);
      if (highlight?.[1])
        length = visibleCharacters(highlight[1], { start: 0, end: highlight[1].length }, []).length;
    }
    if (!length || length > characters.length) return { ...note, anchorTarget: point };
    const selected = characters.slice(-length);
    const first = selected[0];
    const last = selected.at(-1);
    return first && last
      ? {
          ...note,
          anchorTarget: { start: first.start, end: last.end },
          targetText: selected.map((item) => item.value).join(''),
        }
      : { ...note, anchorTarget: point };
  });
}
