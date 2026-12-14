import { expect, it } from 'vitest';
import { editableAnnotationText } from '../src/annotations/content';
import { createAnnotation, editAnnotation } from '../src/annotations/edit';
import { parseTranscript } from '../src/transcript/parser';
import { readAnnotations } from '../src/annotations/reader';

function first(source: string) {
  const note = readAnnotations(parseTranscript(source))[0];
  if (!note) throw new Error('missing footnote');
  return note;
}
it('round trips inline footnote brackets and backslashes over repeated saves', () => {
  const original = '[00:00] Word.';
  let source = createAnnotation(original, 0, 12, 'footnote', 'a [link] and \\backslash').after;
  for (let i = 0; i < 4; i++) {
    const note = first(source);
    expect(editableAnnotationText(note)).toBe('a [link] and \\backslash' + '!'.repeat(i));
    expect(editAnnotation(source, note, editableAnnotationText(note)).after).toBe(source);
    source = editAnnotation(source, note, editableAnnotationText(note) + '!').after;
  }
});
it.each(['\n', '\r\n'])(
  'retains full multiparagraph footnote content and stable continuation indentation with %j',
  (newline) => {
    let source =
      '[00:00] Speech[^a].\n\n[^a]: first\n    next\n\n    second paragraph\n\n# Tail'.replace(
        /\n/g,
        newline,
      );
    const content = 'first\nnext\n\nsecond paragraph';
    expect(editableAnnotationText(first(source))).toBe(content);
    expect(editAnnotation(source, first(source), content).after).toBe(source);
    for (let i = 0; i < 3; i++) {
      source = editAnnotation(
        source,
        first(source),
        editableAnnotationText(first(source)) + '!',
      ).after;
      expect(editableAnnotationText(first(source))).toBe(content + '!'.repeat(i + 1));
      expect(source).toContain(`${newline}    next`);
      expect(source).not.toContain(`${newline}        next`);
      expect(source).toContain('# Tail');
    }
  },
);

it('does not allow speech editing to silently erase an existing handwritten comment', async () => {
  const { editSegment, segmentDraft } = await import('../src/proofreading/segment-edit');
  const source = '[00:00] Word%%manual note%% and more.';
  const draft = segmentDraft(source, 0);
  expect(() => editSegment(draft, draft.text.replace('%%manual note%%', ''))).toThrow('annotation');
  expect(editSegment(draft, draft.text.replace('more', 'additional speech')).after).toContain(
    '%%manual note%%',
  );
});
