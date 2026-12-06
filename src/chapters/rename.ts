import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';

/** Replace only the recognized title, retaining timestamp spelling and line endings. */
export function renameChapter(source: string, startMs: number, title: string): string {
  if (/^(?:<{7}|={7}|>{7})(?: |$)/m.test(source))
    throw new Error(t('chapters.rename.resolveSourceConflictMarkersBeforeEditing'));
  title = title.trim();
  if (!title || /[\r\n]/.test(title))
    throw new Error(t('chapters.rename.enterASingleLineChapterTitle'));
  const matches = parseTranscript(source).chapters.filter((chapter) => chapter.startMs === startMs);
  const chapter = matches[0];
  if (matches.length !== 1 || !chapter?.source)
    throw new Error(t('chapters.rename.chapterIsMissingOrAmbiguousReopenChapters'));
  const line = source.slice(chapter.source.start, chapter.source.end);
  const prefix = /^ {0,3}##[ \t]+(?:\[[^\]]+\]|\([^)]+\)|\S+)[ \t]+/.exec(line)?.[0];
  if (!prefix) throw new Error(t('chapters.rename.chapterHeadingChanged'));
  const offset = chapter.source.start + prefix.length;
  const output = source.slice(0, offset) + title + source.slice(offset + chapter.title.length);
  const updated = parseTranscript(output).chapters.find(
    (item) => item.source?.start === chapter.source?.start,
  );
  if (updated?.title !== title)
    throw new Error(t('chapters.rename.enterAValidChapterTitleWithoutClosing'));
  return output;
}
