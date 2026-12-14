import { expect, it, vi } from 'vitest';
import { annotationEditorAnchor } from '../src/annotations/editor-anchor';

it('anchors editing to the exact annotation marker, including grouped markers', () => {
  const marker = {} as HTMLElement;
  const querySelector = vi.fn().mockReturnValue(marker);
  expect(annotationEditorAnchor({ querySelector } as unknown as HTMLElement, 42)).toBe(marker);
  expect(querySelector).toHaveBeenCalledExactlyOnceWith('[data-annotation-marker-start~="42"]');
});

it('uses the expanded annotation when no marker is rendered', () => {
  const article = {} as HTMLElement;
  const querySelector = vi.fn().mockReturnValueOnce(null).mockReturnValueOnce(article);
  expect(annotationEditorAnchor({ querySelector } as unknown as HTMLElement, 42)).toBe(article);
  expect(querySelector).toHaveBeenLastCalledWith('[data-annotation-start="42"]');
});

it('allows the caller to fall back to the segment when the annotation is absent', () => {
  expect(annotationEditorAnchor(null, 42)).toBeNull();
  expect(
    annotationEditorAnchor({ querySelector: () => null } as unknown as HTMLElement, 42),
  ).toBeNull();
});
