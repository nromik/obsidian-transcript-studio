/** Only numeric locations in this plugin's bundle survive; never exception text or function names. */
export function sanitizeStack(error: unknown): string[] {
  if (!error || typeof error !== 'object') return [];
  try {
    const descriptor = Object.getOwnPropertyDescriptor(error, 'stack');
    const stack: unknown =
      descriptor && 'value' in descriptor
        ? descriptor.value
        : error instanceof Error
          ? error.stack
          : undefined;
    if (typeof stack !== 'string') return [];
    return [
      ...stack
        .slice(0, 32_000)
        .matchAll(/\/plugins\/transcript-studio\/main\.js:(\d{1,8}):(\d{1,8})(?=[)\s]|$)/g),
    ]
      .slice(0, 10)
      .map((match) => `at main.js:${match[1]}:${match[2]}`);
  } catch {
    return [];
  }
}
