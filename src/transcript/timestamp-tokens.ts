import { parseTimestamp } from '../core/time';

export interface TimestampToken {
  readonly start: number;
  readonly end: number;
  readonly startMs: number | null;
  readonly endMs: number | null;
  readonly explicitEnd: boolean;
}

/** Mask opaque Markdown without moving UTF-16 offsets or line endings. */
export function maskTimestampMarkdown(source: string): string {
  const chars = source.split('');
  const references = new Set<string>();
  const referenceKey = (label: string): string =>
    label.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const hide = (start: number, end: number): void => {
    for (let i = start; i < end; i++)
      if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = '\uFFFC';
  };
  for (let i = 0; i < source.length; i++) {
    if (chars[i] === '\uFFFC') continue;
    const char = source[i];
    if (i === 0 || source[i - 1] === '\n') {
      const rest = source.slice(i);
      const line = /^[^\n]*/.exec(rest)?.[0] ?? '';
      if (i === 0 && /^---\r?\n/.test(rest)) {
        const close = /^(?:---|\.\.\.)\r?$/gm;
        close.lastIndex = line.length + 1;
        const match = close.exec(rest);
        const end = match ? match.index + match[0].length : source.length;
        hide(i, end);
        i = end - 1;
        continue;
      }
      const fence = /^(?: {0,3}>[ \t]*)* {0,3}(`{3,}|~{3,})([^\r]*)\r?$/.exec(line);
      if (fence?.[1] && !(fence[1][0] === '`' && fence[2]?.includes('`'))) {
        let end = i + line.length + 1;
        for (; end < source.length;) {
          const following = /^[^\n]*/.exec(source.slice(end))?.[0] ?? '';
          const closing = /^(?: {0,3}>[ \t]*)* {0,3}(`{3,}|~{3,})[ \t]*\r?$/.exec(following)?.[1];
          end += following.length + 1;
          if (closing && closing[0] === fence[1][0] && closing.length >= fence[1].length) break;
        }
        hide(i, Math.min(end, source.length));
        i = end - 1;
        continue;
      }
      const reference = /^ {0,3}\[([^\]]+)\]:/.exec(line)?.[1];
      if (reference) {
        references.add(referenceKey(reference));
        hide(i, i + line.length);
        i += line.length - 1;
        continue;
      }
      if (/^(<{7}|={7}|>{7})( |$)/.test(line)) {
        i += line.length - 1;
        continue;
      }
      if (/^(?: {4}|\t)/.test(line) || /^(?: {0,3}>[ \t]?)+(?: {4}|\t)/.test(line)) {
        hide(i, i + line.length);
        i += line.length - 1;
        continue;
      }
    }
    const comment = source.startsWith('<!--', i)
      ? ['<!--', '-->']
      : source.startsWith('%%', i)
        ? ['%%', '%%']
        : null;
    if (comment?.[0] && comment[1]) {
      const close = source.indexOf(comment[1], i + comment[0].length);
      const end = close < 0 ? source.length : close + comment[1].length;
      hide(i, end);
      i = end - 1;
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
      hide(i, end);
      i = end - 1;
      continue;
    }
    if (char === '\\') {
      hide(i, i + 2);
      i++;
    } else if (char === '`') {
      const run = /^`+/.exec(source.slice(i))?.[0] ?? '`';
      let end = source.indexOf(run, i + run.length);
      while (end >= 0 && (source[end - 1] === '`' || source[end + run.length] === '`'))
        end = source.indexOf(run, end + run.length);
      if (end >= 0) {
        hide(i, end + run.length);
        i = end + run.length - 1;
      }
    } else if (source.startsWith('[[', i)) {
      const end = source.indexOf(']]', i + 2);
      const stop = end < 0 ? source.indexOf('\n', i) : end + 2;
      hide(i, stop < 0 ? source.length : stop);
      i = (stop < 0 ? source.length : stop) - 1;
    } else if (char === '[') {
      let depth = 1;
      let end = i + 1;
      for (; end < source.length && depth; end++) {
        if (source[end] === '\\') end++;
        else if (source[end] === '[') depth++;
        else if (source[end] === ']') depth--;
      }
      if (depth === 0 && (source[end] === '(' || source[end] === '[')) {
        const open = source[end];
        const close = open === '(' ? ')' : ']';
        depth = 1;
        let stop = end + 1;
        for (; stop < source.length && depth; stop++) {
          if (source[stop] === '\\') stop++;
          else if (source[stop] === open) depth++;
          else if (source[stop] === close) depth--;
        }
        hide(i, stop);
        i = stop - 1;
      } else if (source[i - 1] === '!') {
        hide(i, end);
        i = end - 1;
      }
    } else if (char === '<' && !/^<\d+:/.test(source.slice(i))) {
      const end = source.indexOf('>', i + 1);
      if (end >= 0) {
        hide(i, end + 1);
        i = end;
      } else if (/^<[a-z!/]/i.test(source.slice(i))) {
        const newline = source.indexOf('\n', i);
        const stop = newline < 0 ? source.length : newline;
        hide(i, stop);
        i = stop - 1;
      }
    }
  }
  for (const match of chars.join('').matchAll(/\[([^\]\n]+)\]/g)) {
    if (references.has(referenceKey(match[1] ?? '')))
      hide(match.index, match.index + match[0].length);
  }
  return chars.join('');
}

const TIME = '\\d+:[\\d:.,]*';
const expression = new RegExp(`^(${TIME})(?:[ \\t]*(-->|[-–—→+])[ \\t]*(-?${TIME}))?$`);
const bare = new RegExp(`^${TIME}(?:[ \\t]*(?:-->|[-–—→+])[ \\t]*(?:-?${TIME})?)?`);
const pairs: Record<string, string> = { '[': ']', '(': ')', '{': '}', '<': '>' };

/** Scan candidates, consuming invalid ranges whole so their operands cannot leak out. */
export function timestampTokens(line: string): TimestampToken[] {
  const tokens: TimestampToken[] = [];
  for (let i = 0; i < line.length; i++) {
    const opening = line[i] ?? '';
    const closing = pairs[opening];
    let raw = '';
    let end = i;
    if (closing) {
      if (!/^\d+:/.test(line.slice(i + 1))) continue;
      const tail = line.slice(i + 1);
      let close = -1;
      for (const match of tail.matchAll(/[\])}]|>/g)) {
        if (match[0] === '>' && tail.slice(Math.max(0, match.index - 2), match.index) === '--')
          continue;
        close = match.index;
        break;
      }
      const nextOpening = tail.search(/[[({<]/);
      if (nextOpening >= 0 && (close < 0 || nextOpening < close)) {
        i += nextOpening;
        continue;
      }
      if (close < 0) {
        i += tail.length;
        continue;
      }
      end = i + close + 2;
      raw = tail.slice(0, close);
      if (line[end - 1] !== closing) {
        i = end - 1;
        continue;
      }
    } else {
      if (!/\d/.test(opening)) continue;
      const prefix = line.slice(0, i);
      const structural =
        /^(?: {0,3}>[ \t]*)*(?: {0,3}(?:[-+*]|\d+[.)])[ \t]+)?[ \t]*(?:\*{1,2}|_{1,2})?$/.test(
          prefix,
        );
      if (
        !structural &&
        !/^\[speaker[ \t]*:[^\]\n]+\][ \t]*$/.test(prefix) &&
        !/;[ \t]*(?:\*{1,2}|_{1,2})?$/.test(prefix)
      )
        continue;
      raw = bare.exec(line.slice(i))?.[0] ?? '';
      if (!raw) continue;
      end = i + raw.length;
      if (/[\p{L}\p{N}_:.,\])}>]/u.test(line[end] ?? ' ')) {
        i = end - 1;
        continue;
      }
    }
    const match = expression.exec(raw.trim());
    const startMs = parseTimestamp(match?.[1] ?? '');
    const operand = match?.[3] ? parseTimestamp(match[3]) : null;
    const explicitEnd = Boolean(match?.[2]);
    const computed =
      match?.[2] === '+' && startMs !== null && operand !== null ? startMs + operand : operand;
    const endMs = computed !== null && Number.isSafeInteger(computed) ? computed : null;
    tokens.push({ start: i, end, startMs, endMs, explicitEnd });
    i = end - 1;
  }
  return tokens;
}
