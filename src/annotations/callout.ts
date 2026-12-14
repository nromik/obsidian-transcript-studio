import { t } from '../i18n';

export interface CalloutStyle {
  readonly type: string;
  readonly title: string;
  readonly fold: '' | '+' | '-';
}
export const DEFAULT_CALLOUT: CalloutStyle = { type: 'note', title: '', fold: '' };

export function readCallout(markdown: string): { style: CalloutStyle; text: string } | null {
  const lines = markdown.split(/\r?\n/);
  const header = /^ {0,3}>[ \t]*\[!([\w-]+)\]([+-]?)[ \t]*(.*)$/.exec(lines[0] ?? '');
  if (!header?.[1] || lines.slice(1).some((line) => !/^ {0,3}>/.test(line))) return null;
  return {
    style: {
      type: header[1],
      title: header[3] ?? '',
      fold: header[2] === '+' ? '+' : header[2] === '-' ? '-' : '',
    },
    text: lines
      .slice(1)
      .map((line) => line.replace(/^ {0,3}>[ \t]?/, ''))
      .join('\n'),
  };
}

export function writeCallout(
  text: string,
  style: CalloutStyle = DEFAULT_CALLOUT,
  newline = '\n',
): string {
  if (
    !/^[\w-]+$/.test(style.type) ||
    /[\r\n]/.test(style.title) ||
    !['', '+', '-'].includes(style.fold)
  )
    throw new Error(t('annotations.delimiter'));
  const title = style.title ? ` ${style.title}` : '';
  return `> [!${style.type}]${style.fold}${title}${newline}> ${text.replace(/\r\n?/g, '\n').replace(/\n/g, `${newline}> `)}`;
}
