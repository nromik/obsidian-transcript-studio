import { t } from '../i18n';
import { parseTranscript } from './parser';

export function sourceLocation(source: string, offset: number): string {
  const prefix = source.slice(0, offset);
  return t('diagnostics.lineColumn', {
    line: prefix.split('\n').length,
    column: offset - prefix.lastIndexOf('\n'),
  });
}

/** Aggregate recoverable problems without modifying or repairing the source. */
export function transcriptDiagnostics(
  source: string,
  properties: Record<string, unknown>,
): string[] {
  const explanations: Record<string, string> = {
    'invalid-range': t('diagnostics.invalidTimestampOrIncompleteRangeDuration'),
    'zero-duration': t('diagnostics.explicitIntervalHasZeroDuration'),
    'beyond-media': t('diagnostics.timestampIsBeyondTheKnownMediaDuration'),
    'timestamp-outlier': t('diagnostics.localTimePeakFollowedByAReturn'),
    'reversed-range': t('diagnostics.endTimePrecedesStartTime'),
    'empty-body': t('diagnostics.timestampRangeHasNoTranscriptText'),
    'duplicate-start': t('diagnostics.moreThanOneSegmentHasThisStart'),
    overlap: t('diagnostics.segmentTimeRangesOverlapCheckWhetherThis'),
    'out-of-order': t('diagnostics.segmentStartsBeforeThePreviousSegment'),
    'unclosed-frontmatter': t('diagnostics.yAMLFrontmatterHasNoClosingDelimiter'),
    conflict: t('diagnostics.unresolvedGitConflictMarkerResolveConflictsBefore'),
    'duplicate-chapter': t('diagnostics.moreThanOneChapterHasThisStart'),
    'out-of-order-chapter': t('diagnostics.chapterTimesAreNotInAscendingOrder'),
  };
  const document = parseTranscript(source);
  const lines = source.split('\n');
  const messages = document.diagnostics.map((item) => {
    const line = source.slice(0, item.source.start).split('\n').length;
    return t('diagnostics.entry', {
      location: sourceLocation(source, item.source.start),
      explanation: explanations[item.code] ?? item.code,
      code: item.code,
      source: lines[line - 1] ?? '',
    });
  });
  const version = properties['transcript-format-version'];
  if (version !== undefined && version !== 1) {
    const start = document.frontmatter?.start ?? 0;
    const raw = document.frontmatter ? source.slice(start, document.frontmatter.end) : '';
    const match =
      /^(?:[ \t]*)(?:transcript-format-version|"transcript-format-version"|'transcript-format-version')\s*:/m.exec(
        raw,
      );
    const location = match
      ? sourceLocation(source, start + match.index)
      : t('diagnostics.yAMLProperties');
    messages.unshift(
      t('diagnostics.unsupportedTranscriptFormatVersionSupportedNumberOr', {
        location: location,
        version: JSON.stringify(version),
        type: typeof version,
      }),
    );
  }
  return messages;
}
