import { expect, it } from 'vitest';
import { renameSpeaker } from '../src/speakers/rename';
import { parseTranscript } from '../src/transcript/parser';

const source =
  '---\ntranscript-studio: true\ncustom: Alice\n---\n[speaker :  Alice  ]\n[00:05] Alice in prose.\n## 00:10 Chapter\n[00:10] Second.\n[speaker: Bob]\n[00:15] Bob text.\n[speaker: Alice]\n[00:20] Alice again.\n```\n[speaker: Alice]\n```\n### Alice\n<!-- [speaker: Alice] -->\n';
it.each(['\n', '\r\n'])(
  'renames just the current speaker marker and preserves everything else (%j)',
  (newline) => {
    const text = source.replace(/\n/g, newline);
    const change = renameSpeaker(text, text.indexOf('[00:10]'), '  Виталий 李  ', false);
    expect(change.before).toBe(text);
    expect(change.after).toBe(text.replace('[speaker :  Alice  ]', '[speaker :  Виталий 李  ]'));
    expect(parseTranscript(change.after).segments.map((item) => item.speaker)).toEqual([
      'Виталий 李',
      'Виталий 李',
      'Bob',
      'Alice',
    ]);
  },
);
it('renames all recognized matching markers, never prose, YAML, code or comments', () => {
  const change = renameSpeaker(source, source.indexOf('[00:05]'), '李', true);
  expect(change.after).toBe(
    source
      .replace('[speaker :  Alice  ]', '[speaker :  李  ]')
      .replace('[speaker: Alice]\n[00:20]', '[speaker: 李]\n[00:20]'),
  );
});
it('edits the later occurrence independently and can merge into an existing speaker', () => {
  const change = renameSpeaker(source, source.indexOf('[00:20]'), 'Bob', false);
  expect(parseTranscript(change.after).segments.map((item) => item.speaker)).toEqual([
    'Alice',
    'Alice',
    'Bob',
    'Bob',
  ]);
});
it('never renames ordinary H3 headings even when their text matches a speaker', () => {
  const text = '[speaker: Alice]\n[00:05] Text\n### Speaker Alice\n[00:10] Next\n### Alice\n';
  expect(renameSpeaker(text, text.indexOf('[00:05]'), 'Алиса', true).after).toBe(
    text.replace('[speaker: Alice]', '[speaker: Алиса]'),
  );
  expect(() => renameSpeaker('### Speaker Alice\n[00:05] Text', 18, 'Алиса', true)).toThrow();
});
it.each(['', '  ', 'Bad\nName', 'Bad\rName', 'Bad]Name', '%%'])(
  'rejects invalid or structurally unsafe names %j',
  (name) => {
    expect(() => renameSpeaker(source, source.indexOf('[00:05]'), name, true)).toThrow();
  },
);
it('blocks missing markers, stale segment offsets and conflicts, and leaves no-op writes unchanged', () => {
  expect(() => renameSpeaker('00:05 Text', 0, 'Alice', false)).toThrow();
  expect(() => renameSpeaker(source, -1, 'Alice', false)).toThrow();
  expect(() =>
    renameSpeaker(`${source}<<<<<<< HEAD\n`, source.indexOf('[00:05]'), 'New', false),
  ).toThrow();
  expect(renameSpeaker(source, source.indexOf('[00:05]'), 'Alice', true)).toEqual({
    before: source,
    after: source,
  });
});
