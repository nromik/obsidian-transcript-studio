import type { Annotation } from './reader';

export function annotationGroups(notes: readonly Annotation[]): readonly (readonly Annotation[])[] {
  const groups = new Map<string, Annotation[]>();
  for (const note of notes) {
    const kind = note.kind === 'html' ? 'obsidian' : note.kind;
    const target = note.anchorTarget;
    const key =
      note.kind === 'footnote' || (!note.anchor && !note.comment)
        ? `${kind}:${note.source.start}`
        : note.anchor?.scope === 'segment'
          ? `${kind}:segment:${note.anchor.startMs}`
          : target
            ? `${kind}:text:${target.start}:${target.end}`
            : `${kind}:orphan:${note.source.start}`;
    const group = groups.get(key);
    if (group) group.push(note);
    else groups.set(key, [note]);
  }
  return [...groups.values()];
}
