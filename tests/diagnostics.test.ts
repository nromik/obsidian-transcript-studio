import { expect, it } from 'vitest';
import { sourceLocation, transcriptDiagnostics } from '../src/transcript/diagnostics';
it('locates unsupported version and aggregates segment errors without changing source', () => {
  const source =
    '---\r\ntranscript-format-version: 2\r\n---\r\n[00:00:02.000-00:00:01.000]\r\nText\r\n[00:00:02.000-00:00:03.000]\r\nText\r\n';
  const report = transcriptDiagnostics(source, { 'transcript-format-version': 2 });
  expect(report[0]).toContain('line 2, column 1');
  expect(report[0]).toContain('Supported: number 1');
  expect(report.some((item) => item.includes('reversed-range') && item.includes('line 4'))).toBe(
    true,
  );
  expect(report.some((item) => item.includes('duplicate-start'))).toBe(false);
  expect(source).toContain('transcript-format-version: 2');
});
it('distinguishes quoted version from numeric version and accepts missing version', () => {
  expect(transcriptDiagnostics('', { 'transcript-format-version': '1' })[0]).toContain('(string)');
  expect(transcriptDiagnostics('', {})).toEqual([]);
  expect(transcriptDiagnostics('', { 'transcript-format-version': 1 })).toEqual([]);
});
it('reports CRLF locations and all conflict markers', () => {
  expect(sourceLocation('a\r\nbc', 4)).toBe('line 2, column 2');
  expect(
    transcriptDiagnostics('<<<<<<< HEAD\ntext\n=======\nother\n>>>>>>> branch\n', {}).length,
  ).toBeGreaterThan(0);
});
