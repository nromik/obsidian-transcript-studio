import { describe, expect, it } from 'vitest';
import { DEFAULT_EXPORT, exportPath, exportTranscript } from '../src/export/engine';
const source =
  '---\nvideo: https://example.com/video\n---\n## 00:00:00.000 Intro\n[speaker: Speaker Alice]\n[00:00:00.000-00:00:10.000]\nHello **world**.\n\n## 00:00:10.000 Middle\n[00:00:10.000-00:00:20.000]\nSecond.\n\n## 00:00:20.000 End\n[00:00:20.000-00:00:30.000]\nLast.\n';
describe('export engine', () => {
  it('projects Markdown without changing source and respects flags', () => {
    const result = exportTranscript(source, {
      ...DEFAULT_EXPORT,
      speakers: false,
      start: false,
      end: false,
    });
    expect(result.text).toBe(
      '## Intro\n\nHello **world**.\n\n## Middle\n\nSecond.\n\n## End\n\nLast.',
    );
    expect(source).toContain('[speaker: Speaker Alice]');
  });
  it('exports structured JSON with optional fields and chapter selection', () => {
    const result = exportTranscript(
      source,
      {
        ...DEFAULT_EXPORT,
        format: 'json',
        selectedChapters: [10000],
        speakers: false,
        metadata: true,
      },
      { language: 'en' },
    );
    expect(JSON.parse(result.text)).toEqual({
      metadata: { language: 'en' },
      chapters: [{ startMs: 10000, title: 'Middle' }],
      segments: [{ startMs: 10000, endMs: 20000, text: 'Second.' }],
    });
  });
  it('validates YouTube intervals and emits chapters', () => {
    expect(exportTranscript(source, { ...DEFAULT_EXPORT, format: 'youtube' })).toMatchObject({
      text: '00:00 Intro\n00:10 Middle\n00:20 End',
      diagnostics: [],
    });
    expect(
      exportTranscript(source, { ...DEFAULT_EXPORT, format: 'youtube', selectedChapters: [10000] })
        .diagnostics,
    ).not.toHaveLength(0);
  });
  it('uses exact Media Extended times and rejects unsafe URLs', () => {
    expect(
      exportTranscript(source, {
        ...DEFAULT_EXPORT,
        format: 'media',
        mediaUrl: 'https://example.com/video',
        clip: true,
      }).text,
    ).toContain('#t=0,10');
    expect(() =>
      exportTranscript(source, {
        ...DEFAULT_EXPORT,
        format: 'media',
        mediaUrl: 'javascript:alert(1)',
      }),
    ).toThrow();
  });
  it('rejects traversal, absolute paths and invalid names', () => {
    expect(exportPath('_exports/sub', 'note', 'md')).toBe('_exports/sub/note.md');
    for (const path of ['../escape', '/absolute', 'a/../b', 'a\\b', 'C:/vault', 'a//b'])
      expect(() => exportPath(path, 'note', 'md')).toThrow();
    expect(() => exportPath('_exports', '../source', 'md')).toThrow();
  });
  it('retains unknown Markdown and CRLF content', () => {
    const result = exportTranscript(
      'Unrecognized\r\n\r\n[00:00:01.000-00:00:02.000]\r\nText\r\n',
      DEFAULT_EXPORT,
    );
    expect(result.text).toContain('Unrecognized');
    expect(result.text).toContain('Text');
  });
});
