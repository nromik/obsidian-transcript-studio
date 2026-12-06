import { expect, it } from 'vitest';
import { renameChapter } from '../src/chapters/rename';

it('changes only title and retains wrapped timestamp, closing markers and CRLF', () => {
  const source =
    'Intro\r\n## (00:00:01.123) Old title ###\r\n[00:00:01.123-00:00:02.000]\r\nText\r\n';
  expect(renameChapter(source, 1123, 'New title')).toBe(source.replace('Old title', 'New title'));
});
it('rejects ambiguous, stale, multiline and conflicted input', () => {
  const source = '## 00:00:01.000 Title\n';
  expect(() => renameChapter(source + source, 1000, 'New')).toThrow();
  expect(() => renameChapter(source, 2000, 'New')).toThrow();
  for (const title of ['', 'New\nHeading', 'New ###'])
    expect(() => renameChapter(source, 1000, title)).toThrow();
  expect(() => renameChapter('<<<<<<< ours\n' + source, 1000, 'New')).toThrow();
});
