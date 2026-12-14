import { t } from '../i18n';
import { parseTranscript } from '../transcript/parser';
import { visibleCharacters } from './markdown-selection';
import { readAnnotations } from './reader';

/** Rebase speech edits between preserved comments; comment contents remain byte-exact. */
export function rebaseCommentRanges(before: string, after: string): string {
  const previous = readAnnotations(parseTranscript(before)).filter((note) => note.comment);
  if (!previous.length) return after;
  const document = parseTranscript(after);
  const all = readAnnotations(document);
  const next = all.filter((note) => note.comment);
  if (previous.length !== next.length) throw new Error(t('annotations.protectAnchoredText'));
  const mapOffset = (offset: number): number => {
    let previousEnd = 0;
    let currentEnd = 0;
    let previousStart = before.length;
    let currentStart = after.length;
    for (const [index, note] of previous.entries()) {
      const current = next[index];
      if (!current) throw new Error(t('annotations.protectAnchoredText'));
      if (note.source.end <= offset) {
        previousEnd = note.source.end;
        currentEnd = current.source.end;
      } else if (note.source.start >= offset) {
        previousStart = note.source.start;
        currentStart = current.source.start;
        break;
      }
    }
    let from = 0;
    const old = before.slice(previousEnd, previousStart);
    const updated = after.slice(currentEnd, currentStart);
    while (from < old.length && from < updated.length && old[from] === updated[from]) from++;
    let oldEnd = old.length;
    let newEnd = updated.length;
    while (oldEnd > from && newEnd > from && old[oldEnd - 1] === updated[newEnd - 1]) {
      oldEnd--;
      newEnd--;
    }
    const relative = offset - previousEnd;
    if (relative <= from) return currentEnd + relative;
    if (relative >= oldEnd) return currentEnd + (relative + newEnd - oldEnd);
    return currentEnd + from;
  };
  const patches: { start: number; end: number; replacement: string }[] = [];
  const excluded = all.flatMap((note) =>
    note.definition ? [note.source, note.definition] : [note.source],
  );
  for (const [index, note] of previous.entries()) {
    const current = next[index];
    if (
      !current ||
      before.slice(note.source.start, note.source.end) !==
        after.slice(current.source.start, current.source.end)
    )
      throw new Error(t('annotations.protectAnchoredText'));
    const target = note.anchorTarget;
    const token = current.comment?.rangeToken;
    if (!token || !note.comment?.length || !target || target.start === target.end) continue;
    const segment = document.segments.find((item) => item.source.start === current.segmentStart);
    if (!segment) throw new Error(t('annotations.protectAnchoredText'));
    const start = mapOffset(target.start);
    const length = visibleCharacters(after, segment.body, excluded).filter(
      (item) => item.start >= start && item.end <= current.source.start,
    ).length;
    if (length === note.comment.length) continue;
    const tokenStart = current.source.start + 2 + token.start;
    // An explicit invalid range prevents a preceding highlight from capturing an erased target.
    patches.push({
      start: tokenStart,
      end: current.source.start + 2 + token.end,
      replacement: `ts:${length}`,
    });
  }
  let result = after;
  for (const patch of patches.sort((a, b) => b.start - a.start))
    result = result.slice(0, patch.start) + patch.replacement + result.slice(patch.end);
  return result;
}
