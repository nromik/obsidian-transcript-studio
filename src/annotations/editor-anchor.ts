/** Prefer the annotation's visible marker over the containing segment's rectangle. */
export function annotationEditorAnchor(
  host: HTMLElement | null,
  sourceStart: number,
): HTMLElement | null {
  return (
    host?.querySelector<HTMLElement>(`[data-annotation-marker-start~="${sourceStart}"]`) ??
    host?.querySelector<HTMLElement>(`[data-annotation-start="${sourceStart}"]`) ??
    null
  );
}
