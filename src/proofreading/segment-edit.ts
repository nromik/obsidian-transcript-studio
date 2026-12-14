import { rebaseCommentRanges } from '../annotations/rebase';
import { readAnnotations } from '../annotations/reader';
import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';

export interface SegmentDraft {
  readonly source: string;
  readonly sourceStart: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export interface TextChange {
  readonly before: string;
  readonly after: string;
}

export function segmentDraft(source: string, sourceStart: number): SegmentDraft {
  if (/^(?:<{7}|={7}|>{7})(?: |$)/m.test(source))
    throw new Error(t('chapters.rename.resolveSourceConflictMarkersBeforeEditing'));
  const segment = parseTranscript(source).segments.find(
    (item) => item.source.start === sourceStart,
  );
  if (!segment) throw new Error(t('proofreading.segmentEdit.segmentChangedReopenTheEditor'));
  const body = source.slice(segment.body.start, segment.body.end);
  // Preserve trailing line endings and blank separators outside the editable text.
  const suffix = /(?:\r?\n[ \t]*)+$/.exec(body)?.[0] ?? '';
  const end = segment.body.end - suffix.length;
  return {
    source,
    sourceStart,
    text: source.slice(segment.body.start, end),
    start: segment.body.start,
    end,
  };
}

export function editSegment(draft: SegmentDraft, text: string): TextChange {
  if (!text.trim()) throw new Error(t('proofreading.segmentEdit.segmentTextCannotBeEmpty'));
  const normalized = text.replace(/\r\n?/g, '\n');
  if (normalized === draft.text.replace(/\r\n?/g, '\n'))
    return { before: draft.source, after: draft.source };
  const newline = draft.source.includes('\r\n') ? '\r\n' : '\n';
  const replacement = normalized.replace(/\n/g, newline);
  const rawAfter = draft.source.slice(0, draft.start) + replacement + draft.source.slice(draft.end);
  const after = rebaseCommentRanges(draft.source, rawAfter);
  const beforeDocument = parseTranscript(draft.source);
  const afterDocument = parseTranscript(after);
  const notesBefore = readAnnotations(beforeDocument);
  const notesAfter = readAnnotations(afterDocument);
  const noteKey = (note: (typeof notesBefore)[number]): string =>
    JSON.stringify([note.kind, note.text, note.anchor ?? null]);
  const remaining = new Map<string, number>();
  for (const note of notesAfter)
    remaining.set(noteKey(note), (remaining.get(noteKey(note)) ?? 0) + 1);
  for (const note of notesBefore) {
    const count = remaining.get(noteKey(note)) ?? 0;
    if (count === 0) throw new Error(t('annotations.protectAnchoredText'));
    remaining.set(noteKey(note), count - 1);
  }
  if (
    notesBefore.some(
      (note) =>
        !notesAfter.some(
          (next) =>
            JSON.stringify(next.anchor) === JSON.stringify(note.anchor) &&
            next.text === note.text &&
            (!note.anchorTarget || next.anchorTarget),
        ),
    )
  )
    throw new Error(t('annotations.protectAnchoredText'));
  const delta = after.length - draft.source.length;
  const target = beforeDocument.segments.findIndex(
    (segment) => segment.source.start === draft.sourceStart,
  );
  if (
    /^(?:<{7}|={7}|>{7})(?: |$)/m.test(after) ||
    beforeDocument.blocks.length !== afterDocument.blocks.length ||
    beforeDocument.blocks.some(
      (block, index) => block.kind !== afterDocument.blocks[index]?.kind,
    ) ||
    beforeDocument.segments.length !== afterDocument.segments.length ||
    beforeDocument.segments.some((segment, index) => {
      const next = afterDocument.segments[index];
      const shift = index > target ? delta : 0;
      return (
        !next ||
        next.startMs !== segment.startMs ||
        next.endMs !== segment.endMs ||
        next.speaker !== segment.speaker ||
        next.paragraph !== segment.paragraph ||
        next.source.start !== segment.source.start + shift ||
        next.body.start !== segment.body.start + shift ||
        next.body.end !== segment.body.end + (index >= target ? delta : 0)
      );
    })
  )
    throw new Error(t('proofreading.segmentEdit.editTextOnlyKeepTimestampSpeakerChapter'));
  return { before: draft.source, after };
}
