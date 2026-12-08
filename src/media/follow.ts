export type FollowZone = 'outside' | 'hold' | 'center';

export function followZone(top: number, bottom: number, start: number, end: number): FollowZone {
  const height = end - start;
  if (height <= 0) return 'hold';
  if (bottom - top > height && top <= start + height / 2 && bottom >= start + height / 2)
    return 'center';
  const position = ((top + bottom) / 2 - start) / height;
  if (position < 0.1 || position > 0.9) return 'outside';
  return position >= 0.2 && position <= 0.8 ? 'center' : 'hold';
}

export function followScrollDelta(top: number, bottom: number, start: number, end: number): number {
  const height = end - start;
  if (height <= 0) return 0;
  // Keep long fragments stable while their readable portion spans the reading area.
  if (bottom - top > height && top <= start + height / 3 && bottom >= end - height * 0.2) return 0;
  if (top < start + height * 0.1 || bottom > end - height * 0.2) return top - start - height / 3;
  return 0;
}
