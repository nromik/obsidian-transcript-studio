import type { Annotation } from './reader';

/** Remove storage escaping/continuation indentation once at the editor boundary. */
export function editableAnnotationText(note: Annotation): string {
  if (note.kind !== 'footnote') return note.text;
  if (note.reference)
    return note.text
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line, index) => (index ? line.replace(/^(?: {4}|\t)/, '') : line))
      .join('\n');
  return note.text.replace(/\\([\\[\]])/g, '$1');
}
