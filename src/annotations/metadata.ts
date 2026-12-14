import { getLocale, t } from '../i18n';
import type { Annotation } from './reader';

export function annotationMetadata(note: Annotation, locale = getLocale(), timeZone?: string) {
  const author = (
    note.comment?.displayName ??
    (typeof note.anchor?.displayName === 'string' ? note.anchor.displayName : '')
  ).trim();
  const savedDate =
    note.comment?.createdAt ??
    (typeof note.anchor?.createdAt === 'string' ? note.anchor.createdAt : '');
  let date = savedDate;
  if (savedDate && Number.isFinite(Date.parse(savedDate))) {
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(savedDate);
    date = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      ...(dateOnly
        ? { timeZone: 'UTC' }
        : { timeStyle: 'short', ...(timeZone ? { timeZone } : {}) }),
    }).format(new Date(savedDate));
  }
  return { author, date, savedDate };
}

function shortened(value: string, limit: number): string {
  const characters = Array.from(
    value
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .trim(),
  );
  return characters.length > limit
    ? characters.slice(0, limit - 1).join('') + '…'
    : characters.join('');
}

/** Bounded plain text belongs in the native tooltip; the click preview retains full Markdown. */
export function annotationHoverText(notes: readonly Annotation[]): string {
  const preview = notes.slice(0, 2).map((note) => {
    const metadata = annotationMetadata(note);
    const heading = [shortened(metadata.author, 60), shortened(metadata.date, 60)]
      .filter(Boolean)
      .join(' · ');
    return [heading, shortened(note.text, 160)].filter(Boolean).join('\n');
  });
  if (notes.length > 2) preview.push(t('annotations.moreNotes', { count: notes.length - 2 }));
  return preview.join('\n\n');
}
