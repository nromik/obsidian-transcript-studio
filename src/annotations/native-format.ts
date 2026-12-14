import { t } from '../i18n';

export interface CommentMetadata {
  readonly displayName?: string;
  readonly createdAt?: string;
  readonly length?: number;
}
export interface CommentHeader extends CommentMetadata {
  readonly bodyOffset: number;
  readonly literal?: true;
  readonly rangeToken?: { readonly start: number; readonly end: number };
}

export function encodeCommentText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n');
}

export function decodeCommentText(value: string): string {
  let result = '';
  for (let at = 0; at < value.length; at++) {
    const character = value[at];
    const next = value[at + 1];
    if (character === '\\' && (next === '\\' || next === 'n')) {
      result += next === 'n' ? '\n' : '\\';
      at++;
    } else {
      result += character;
    }
  }
  return result;
}

export function formatCommentCreationDate(date: Date, includeTime: boolean): string {
  const iso = date.toISOString();
  return includeTime ? iso.replace(/\.\d{3}Z$/, 'Z') : iso.slice(0, 10);
}

function iso(value: string): boolean {
  const match =
    /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(value);
  if (!match?.[1]) return false;
  const date = new Date(match[1]);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === match[1] &&
    Number.isFinite(Date.parse(value))
  );
}

/** Only an uninterrupted prefix is metadata; -- makes subsequent text literal. */
export function readCommentHeader(value: string): CommentHeader {
  let at = 0;
  let bodyOffset = 0;
  let literal = false;
  let displayName: string | undefined;
  let createdAt: string | undefined;
  let length: number | undefined;
  let rangeToken: CommentHeader['rangeToken'];
  for (;;) {
    const whitespace = /^\s*/.exec(value.slice(at))?.[0].length ?? 0;
    const start = at + whitespace;
    const tail = value.slice(start);
    const separator = /^--(?:[ \t]|(?=\r?\n|$))/.exec(tail);
    if (separator) {
      literal = true;
      bodyOffset = start + separator[0].length;
      break;
    }
    const range = /^ts:([^\s]+)(?=\s|$)/.exec(tail);
    const author = /^@(?:'((?:\\.|[^'\\])*)'|([^\s']+))(?=\s|$)/.exec(tail);
    const token = /^\S+/.exec(tail)?.[0];
    let size = 0;
    if (range && range[1] !== undefined && !rangeToken) {
      const number = /^\d+$/.test(range[1]) ? Number(range[1]) : NaN;
      length = Number.isSafeInteger(number) && number > 0 ? number : 0;
      rangeToken = { start, end: start + range[0].length };
      size = range[0].length;
    } else if (author && displayName === undefined) {
      displayName = (author[1] ?? author[2] ?? '').replace(/\\(['\\])/g, '$1');
      size = author[0].length;
    } else if (token && !createdAt && iso(token)) {
      createdAt = token;
      size = token.length;
    } else break;
    at = start + size;
    bodyOffset = at + (/^\s*/.exec(value.slice(at))?.[0].length ?? 0);
  }
  return {
    bodyOffset,
    ...(literal ? { literal: true as const } : {}),
    ...(displayName !== undefined ? { displayName } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(length !== undefined ? { length } : {}),
    ...(rangeToken ? { rangeToken } : {}),
  };
}

export function writeComment(text: string, metadata: CommentMetadata = {}): string {
  if (!text.trim()) throw new Error(t('annotations.empty'));
  if (text.includes('%%') || text.includes('<!-- ts-annotation-anchor:'))
    throw new Error(t('annotations.delimiter'));
  const prefix: string[] = [];
  if (metadata.length !== undefined) {
    if (!Number.isSafeInteger(metadata.length) || metadata.length < 1)
      throw new Error(t('annotations.invalidTarget'));
    prefix.push(`ts:${metadata.length}`);
  }
  if (metadata.displayName) {
    const name = metadata.displayName;
    if (/[\r\n]/.test(name) || name.includes('%%')) throw new Error(t('annotations.delimiter'));
    prefix.push(/^[^\s'\\]+$/.test(name) ? `@${name}` : `@'${name.replace(/['\\]/g, '\\$&')}'`);
  }
  if (metadata.createdAt) {
    if (!iso(metadata.createdAt)) throw new Error(t('annotations.delimiter'));
    prefix.push(metadata.createdAt);
  }
  const literal =
    readCommentHeader(text).bodyOffset > 0 || (prefix.length > 0 && /^\s/.test(text))
      ? `-- ${encodeCommentText(text)}`
      : encodeCommentText(text);
  return `%%${prefix.length ? prefix.join(' ') + ' ' : ''}${literal}%%`;
}
