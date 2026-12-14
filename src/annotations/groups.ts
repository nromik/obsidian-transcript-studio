import type { Annotation } from './reader';

function groupKey(note: Annotation): string {
  const kind = note.kind === 'html' ? 'obsidian' : note.kind;
  if (note.kind === 'footnote' || (!note.anchor && !note.comment))
    return `${kind}:${note.source.start}`;
  if (note.anchor?.scope === 'segment') return `${kind}:segment:${note.anchor.startMs}`;
  const target = note.anchorTarget;
  if (target) return `${kind}:text:${target.start}:${target.end}`;
  return `${kind}:orphan:${note.source.start}`;
}

export function annotationGroups(notes: readonly Annotation[]): readonly (readonly Annotation[])[] {
  const groups = new Map<string, Annotation[]>();
  for (const note of notes) {
    const key = groupKey(note);
    const group = groups.get(key);
    if (group) group.push(note);
    else groups.set(key, [note]);
  }
  return [...groups.values()];
}
