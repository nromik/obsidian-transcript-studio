export function youtubeId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const host = url.hostname;
    const id =
      host === 'youtu.be'
        ? url.pathname.slice(1)
        : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)
          ? url.pathname === '/watch'
            ? url.searchParams.get('v')
            : /^\/(?:embed|shorts|live)\/([^/]+)$/.exec(url.pathname)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export interface TimedSegment {
  readonly startMs: number;
  readonly endMs: number;
}

/** Sorted by start time, with source order resolving simultaneous speakers. */
export function activeSegment<T extends TimedSegment>(
  segments: readonly T[],
  timeMs: number,
): T | undefined {
  let low = 0;
  let high = segments.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const segment = segments[mid];
    if (segment && segment.startMs <= timeMs) low = mid + 1;
    else high = mid;
  }
  // Overlaps are valid: an earlier speaker may still be active after a later one ends.
  for (let index = low - 1; index >= 0; index--) {
    const segment = segments[index];
    if (segment && timeMs < segment.endMs) return segment;
  }
  return undefined;
}
