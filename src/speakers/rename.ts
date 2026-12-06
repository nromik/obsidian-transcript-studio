import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';
import type { TextChange } from '../proofreading/segment-edit';

/** Only parser-recognized speaker markers are writable, never prose or code mentions. */
export function renameSpeaker(
  source: string,
  sourceStart: number,
  name: string,
  all: boolean,
): TextChange {
  const value = name.trim();
  if (!value || /[\r\n\]]/.test(value))
    throw new Error(t('speakers.rename.enterANonemptySpeakerNameWithoutLine'));
  const document = parseTranscript(source);
  if (document.diagnostics.some((item) => item.code === 'conflict'))
    throw new Error(t('chapters.rename.resolveSourceConflictMarkersBeforeEditing'));
  const segment = document.segments.find((item) => item.source.start === sourceStart);
  const markers = document.blocks.filter((block) => block.kind === 'speaker');
  const marker = markers.filter((block) => block.start < sourceStart).at(-1);
  const original = marker?.speaker;
  if (!segment || !original || original.name !== segment.speaker)
    throw new Error(t('speakers.rename.speakerChangedReopenTheEditor'));
  if (value === original.name) return { before: source, after: source };
  let after = source;
  for (const block of [...markers].reverse()) {
    const speaker = block.speaker;
    if (!speaker || (all ? speaker.name !== original.name : block !== marker)) continue;
    after = after.slice(0, speaker.nameSource.start) + value + after.slice(speaker.nameSource.end);
  }
  const updated = parseTranscript(after);
  if (
    updated.segments.length !== document.segments.length ||
    document.segments.some((item, index) => {
      const next = updated.segments[index];
      return (
        !next ||
        next.startMs !== item.startMs ||
        next.endMs !== item.endMs ||
        after.slice(next.body.start, next.body.end) !== source.slice(item.body.start, item.body.end)
      );
    })
  )
    throw new Error(t('speakers.rename.speakerNameWouldChangeTranscriptStructureChoose'));
  return { before: source, after };
}
