import { anchorMetadata, captureAnchor } from '../../src/annotations/anchor';
import type { AnnotationAnchor, AnnotationIdentity } from '../../src/annotations/anchor';
import { writeCallout } from '../../src/annotations/callout';
import type { CalloutStyle } from '../../src/annotations/callout';
import { parseTranscript } from '../../src/transcript/parser';
import type { AnnotationKind } from '../../src/annotations/reader';

/** Historical storage fixture, independent of the production writer for new comments. */
export function createLegacyAnnotation(
  source: string,
  segmentStart: number,
  offset: number,
  kind: AnnotationKind,
  text: string,
  callout?: CalloutStyle,
  anchor?: AnnotationAnchor,
  identity?: AnnotationIdentity,
) {
  const segment = parseTranscript(source).segments.find(
    (item) => item.source.start === segmentStart,
  );
  if (!segment) throw new Error('missing segment');
  const target =
    anchor ?? captureAnchor(source, segment, { start: segment.body.start, end: offset });
  if (!target) throw new Error('missing anchor');
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const metadata = anchorMetadata({
    ...target,
    ...(!anchor ? { scope: 'segment' } : {}),
    ...(kind === 'callout' ? { trailingLineBreak: true } : {}),
    ...identity,
  });
  const comment =
    kind === 'obsidian'
      ? `%%${text}%%`
      : kind === 'html'
        ? `<!--${text}-->`
        : kind === 'footnote'
          ? `^[${text}]`
          : `${newline}${newline}${writeCallout(text, callout, newline)}${newline}`;
  return {
    before: source,
    after: source.slice(0, offset) + metadata + comment + source.slice(offset),
  };
}
