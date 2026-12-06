import { en } from '../../src/i18n/locales/en';
import { createTranslator } from '../../src/i18n';
import type { Dictionary, Message } from '../../src/i18n/types';

/** Test-only accenting and 40% expansion; interpolation tokens remain intact. */
export function pseudoMessage(text: string): string {
  const accents: Record<string, string> = {
    a: 'á',
    e: 'ë',
    i: 'ï',
    o: 'ö',
    u: 'ü',
    A: 'Á',
    E: 'Ë',
  };
  const body = text.replace(/\{\w+\}|[aeiouAE]/g, (token) => accents[token] ?? token);
  const length = Array.from(text.replace(/\{\w+\}/g, '')).length;
  return `⟦${body}${'·'.repeat(Math.ceil(length * 0.4))}⟧`;
}

export const pseudoDictionary: Dictionary = Object.fromEntries(
  Object.entries(en).map(([key, message]): [string, Message] => [
    key,
    typeof message === 'string'
      ? pseudoMessage(message)
      : { one: pseudoMessage(message.one), other: pseudoMessage(message.other) },
  ]),
);
export const pseudoT = createTranslator('en-XA', pseudoDictionary);
