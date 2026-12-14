import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseTranscript } from '../src/transcript/parser';

it('preserves the annotation playground and its fourteen real timed segments', () => {
  const source = readFileSync('examples/annotation-playground.md', 'utf8');
  const document = parseTranscript(source);
  expect(document.diagnostics).toEqual([]);
  expect(document.segments.map((segment) => segment.startMs)).toEqual([
    0, 8000, 16000, 24000, 34000, 44000, 54000, 68000, 80000, 88000, 98000, 108000, 118000, 130000,
  ]);
  expect(document.segments.map((segment) => segment.speaker)).toEqual([
    ...Array<string>(5).fill('Alex'),
    ...Array<string>(4).fill('Morgan'),
    ...Array<string>(5).fill('Alex'),
  ]);
  expect(document.source).toBe(source);
  expect(document.blocks.map((block) => source.slice(block.start, block.end)).join('')).toBe(
    source,
  );
});
