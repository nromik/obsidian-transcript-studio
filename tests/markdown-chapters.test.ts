import { describe, expect, it } from 'vitest';
import { parseTranscript } from '../src/transcript/parser';
import { legacyChapters, writeChapterHeadings } from '../src/chapters/chapters';
import { projectTranscript, PROFILES } from '../src/views/projection';
const source =
  'Preface\n\n[speaker: Speaker 1]\n\n[00:00:01.123-00:00:02.456]\nFirst **text** [link](note).\n\n[00:00:03.789-00:00:05.000]\nSecond text.\n';
const legacy = ['00:00:01.123 Intro', '00:00:03.789 Next'];

describe('Markdown chapters', () => {
  it.each(['\n', '\r\n'])(
    'inserts exact headings without losing any original line, %j',
    (newline) => {
      const original = source.replaceAll('\n', newline);
      const chapters = legacyChapters(original, legacy);
      const output = writeChapterHeadings(original, chapters, 'merge');
      const parsed = parseTranscript(output);
      expect(parsed.chapters.map((chapter) => chapter.startMs)).toEqual([1123, 3789]);
      expect(parsed.segments.map((segment) => segment.speaker)).toEqual(['Speaker 1', 'Speaker 1']);
      expect(output.replace(/^## [^\r\n]+\r?\n\r?\n/gm, '')).toBe(original);
      expect(writeChapterHeadings(output, chapters, 'merge')).toBe(output);
      const first = parsed.chapters[0];
      expect(first?.content?.end).toBe(parsed.chapters[1]?.source?.start);
      expect(first?.source && output.slice(first.source.start, first.source.end)).toBe(
        `## 00:00:01.123 Intro${newline}`,
      );
    },
  );
  it('does not recognize ordinary headings or headings in fences, callouts or frontmatter', () => {
    const input =
      '---\ntext: |\n  ## 00:00:01.123 YAML\n---\n## Ordinary\n```md\n## 00:00:01.123 Code\n```\n> ## 00:00:01.123 Quote\n## 00:99:00.000 Invalid\n## [00:00:01.123] Real\n';
    expect(parseTranscript(input).chapters.map((chapter) => chapter.title)).toEqual(['Real']);
  });
  it('retains ordinary headings and text across clear and replace', () => {
    const input = source.replace('Preface', '## Ordinary\nPreface');
    const chapters = legacyChapters(input, legacy);
    const output = writeChapterHeadings(input, chapters, 'replace');
    const clear = writeChapterHeadings(output, [], 'clear');
    expect(parseTranscript(clear).chapters).toEqual([]);
    expect(clear).toContain('## Ordinary\nPreface');
    expect(clear).toContain('First **text** [link](note).');
    expect(parseTranscript(clear).segments.map((segment) => segment.startMs)).toEqual([1123, 3789]);
  });
  it('refuses duplicate starts, unmatched chapters and conflicting native titles', () => {
    const chapters = legacyChapters(source, legacy);
    const duplicate = `${source}\n[00:00:01.123-00:00:02.456]\nDuplicate`;
    expect(() => writeChapterHeadings(duplicate, chapters, 'merge')).toThrow();
    expect(() =>
      writeChapterHeadings(
        source,
        [{ startMs: 9000, timestamp: '00:00:09.000', title: 'Missing' }],
        'merge',
      ),
    ).toThrow('unique exact');
    const conflict = source.replace('[00:00:01.123', '## 00:00:01.123 Different\n\n[00:00:01.123');
    expect(() => writeChapterHeadings(conflict, chapters, 'merge')).toThrow('conflict');
    expect(() =>
      writeChapterHeadings(
        source,
        [
          chapters[0] ?? { startMs: 1123, timestamp: '', title: 'A' },
          chapters[0] ?? { startMs: 1123, timestamp: '', title: 'A' },
        ],
        'replace',
      ),
    ).toThrow('Duplicate');
  });
  it('warns for duplicate heading times and preserves all source blocks', () => {
    const input = '## 00:00:01.123 One\nbody\n## 00:00:01.123 Two\nbody\n';
    const parsed = parseTranscript(input);
    expect(parsed.diagnostics.some((item) => item.code === 'duplicate-chapter')).toBe(true);
    expect(parsed.blocks.map((block) => input.slice(block.start, block.end)).join('')).toBe(input);
  });
  it('uses Markdown over legacy, separates timestamp/title and hides empty prefixes', () => {
    const input = '## 00:00:01.123 Native\n\n[00:00:01.123-00:00:02.456]\nText';
    for (const options of Object.values(PROFILES)) {
      const projection = projectTranscript(input, ['00:00:01.123 Legacy'], options);
      expect(projection.sections).toHaveLength(1);
      expect(projection.sections[0]?.title).toBe('Native');
      expect(projection.sections[0]?.startMs).toBe(1123);
      expect(projection.warnings.join(' ')).toContain('take precedence');
      expect(parseTranscript(input).chapters[0]?.timestamp).toBe('00:00:01.123');
    }
  });
  it('keeps a nonempty prefix and reads legacy documents without rewriting', () => {
    const output = writeChapterHeadings(source, legacyChapters(source, legacy), 'merge');
    expect(projectTranscript(output, undefined, PROFILES.Reading).sections[0]?.title).toBe(
      'Unassigned',
    );
    expect(
      projectTranscript(source, legacy, PROFILES.Reading).sections.map((section) => section.title),
    ).toEqual(['Unassigned', 'Intro', 'Next']);
    expect(projectTranscript('', undefined, PROFILES.Reading).sections).toEqual([]);
  });
  it('preserves legacy label text and refuses orphan or malformed metadata', () => {
    expect(legacyChapters(source, legacy, { '00:00:01.123': 'Custom label' })[0]?.title).toBe(
      'Intro — Custom label',
    );
    expect(() => legacyChapters(source, undefined, { '00:00:01.123': 'Lost' })).toThrow('Orphan');
    expect(() => legacyChapters(source, legacy, { '00:00:09.000': 'Lost' })).toThrow('Orphan');
    expect(() => legacyChapters(source, legacy, { '00:00:01.123': 42 })).toThrow('Invalid');
  });
});
