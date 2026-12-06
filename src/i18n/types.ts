import type { en } from './locales/en';

export type TranslationKey = keyof typeof en;
export type Message =
  string | Readonly<Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }>;
export type Locale = Readonly<Record<TranslationKey, Message>>;
export type Dictionary = Partial<Locale>;
export type Parameters = Readonly<Record<string, string | number>>;
type Slots<S extends string> = S extends `${string}{${infer Name}}${infer Rest}`
  ? Name extends '' | `${string} ${string}`
    ? Slots<Rest>
    : Name | Slots<Rest>
  : never;
type Text<M> = M extends string ? M : M extends { other: string } ? M[keyof M] : never;
type Names<K extends TranslationKey> = Slots<Text<(typeof en)[K]> & string>;
export type TranslationArguments<K extends TranslationKey> = [Names<K>] extends [never]
  ? [parameters?: Record<string, never>]
  : [parameters: { readonly [P in Names<K>]: P extends 'count' ? number : string | number }];
export type Translator = <K extends TranslationKey>(
  key: K,
  ...args: TranslationArguments<K>
) => string;
