declare const __FEEDBACK_REPOSITORY__: string;
export const FEEDBACK_REPOSITORY =
  typeof __FEEDBACK_REPOSITORY__ === 'string'
    ? __FEEDBACK_REPOSITORY__
    : 'https://github.com/nromik/obsidian-transcript-studio';
