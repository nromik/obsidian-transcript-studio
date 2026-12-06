/** Parse colon-separated time using integer milliseconds and right-padded fractions. */
export function parseTimestamp(value: string): number | null {
  const match = /^(?:(\d+):([0-5]\d):|(?:([0-9]+):))([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(value);
  if (!match) return null;
  const milliseconds =
    Number(match[1] ?? 0) * 3_600_000 +
    Number(match[2] ?? match[3]) * 60_000 +
    Number(match[4]) * 1_000 +
    Number((match[5] ?? '').padEnd(3, '0'));
  return Number.isSafeInteger(milliseconds) ? milliseconds : null;
}
