import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildReport, feedbackRepository, githubIssue, reportEvents } from '../src/support/report';
import type { ReportInput } from '../src/support/report';
import { deliverReport } from '../src/support/transport';
import { Diagnostics } from '../src/diagnostics/diagnostics';
import { sanitizeStack } from '../src/diagnostics/stack';
import { setLocale } from '../src/i18n';

const repository = 'https://github.com/example/public-feedback';
const input = (): ReportInput => ({
  kind: 'bug',
  description: 'My problem',
  steps: '1. Open Studio',
  expected: 'Readable view',
  actual: 'Blank view',
  environment: { pluginVersion: '0.1.0' },
  events: [],
  includeEvents: false,
  includeStack: false,
});
afterEach(() => setLocale('en'));

describe('report builder', () => {
  it('builds all sections offline without side effects, with diagnostics opt-in', () => {
    const diagnostics = new Diagnostics();
    diagnostics.report(new Error('private note token secret'), 'source');
    const report = buildReport({ ...input(), events: diagnostics.snapshot() });
    for (const section of [
      'Problem description',
      'Steps to reproduce',
      'Expected behavior',
      'Actual behavior',
      'Diagnostics',
    ])
      expect(report).toContain(`## ${section}`);
    expect(report).toContain('My problem');
    expect(report).not.toContain('TS-APP-001');
    expect(report).not.toMatch(/private|secret|token/);
    expect(
      buildReport({ ...input(), events: diagnostics.snapshot(), includeEvents: true }),
    ).toContain('TS-APP-001');
  });

  it('whitelists diagnostic fields and sanitizes stack locations before collection and again before export', () => {
    const error = new Error('speaker Alice /Users/private/file.md token=abc');
    error.stack =
      'Error: secret\n at Alice (app://vault/.obsidian/plugins/transcript-studio/main.js:12:34)\n at Bob (/private/main.js:99:88)';
    expect(sanitizeStack(error)).toEqual(['at main.js:12:34']);
    const diagnostics = new Diagnostics();
    diagnostics.report(error, 'view');
    const event = diagnostics.snapshot()[0];
    expect(event).toBeDefined();
    if (!event) return;
    const injected = {
      ...event,
      stack: [...(event.stack ?? []), 'Alice private secret'],
      secret: 'token',
    };
    const report = buildReport({
      ...input(),
      includeStack: true,
      events: [injected],
      environment: { locale: 'Alice', pluginVersion: '/private' },
    });
    expect(report).toContain('at main.js:12:34');
    expect(report).not.toMatch(/Alice|Bob|private|secret|token|app:\/\//);
    expect(JSON.stringify(reportEvents(diagnostics.snapshot(), false))).not.toContain('main.js');
    const hostile = Object.defineProperty({}, 'stack', {
      get: () => {
        throw new Error('getter');
      },
    });
    expect(sanitizeStack(hostile)).toEqual([]);
  });

  it('includes only the latest event for stack-only selection and clears retained stack locations', () => {
    const diagnostics = new Diagnostics();
    diagnostics.report(null, 'source');
    diagnostics.report(null, 'media', 'TS-SERVICE-001');
    const report = buildReport({ ...input(), includeStack: true, events: diagnostics.snapshot() });
    expect(report).not.toContain('TS-APP-001');
    expect(report).toContain('TS-SERVICE-001');
    diagnostics.clear();
    expect(diagnostics.snapshot()).toEqual([]);
    diagnostics.report(null, 'source');
    expect(diagnostics.snapshot()).toHaveLength(1);
  });

  it('localizes the same report flow and feature requests', () => {
    setLocale('ru');
    const report = buildReport({ ...input(), kind: 'feature' });
    expect(report).toContain('Предложить функцию');
    expect(report).toContain('Шаги воспроизведения');
  });
});

describe('explicit delivery', () => {
  const delivery = () => ({
    copy: vi.fn<(text: string) => Promise<void>>(async () => {}),
    export: vi.fn<(text: string) => Promise<void>>(async () => {}),
    open: vi.fn(),
  });

  it('copies and exports exactly the preview without any browser request', async () => {
    const preview = buildReport(input());
    const target = delivery();
    expect(await deliverReport('copy', preview, 'Title', repository, target)).toBe('copied');
    expect(target.copy).toHaveBeenCalledWith(preview);
    expect(await deliverReport('export', preview, 'Title', repository, target)).toBe('exported');
    expect(target.export).toHaveBeenCalledWith(preview);
    expect(target.open).not.toHaveBeenCalled();
  });

  it('opens a prefilled issue without submitting or claiming submission', async () => {
    const target = delivery();
    expect(await deliverReport('github', 'Report # &?\n🙂', 'Title &?', repository, target)).toBe(
      'opened',
    );
    const url = new URL(target.open.mock.calls[0]?.[0] as string);
    expect(url.searchParams.get('body')).toBe('Report # &?\n🙂');
    expect(url.searchParams.get('title')).toBe('Title &?');
    expect(url.pathname).toBe('/example/public-feedback/issues/new');
    expect(target.copy).not.toHaveBeenCalled();
  });

  it('uses encoded URL length and copies long reports before opening an empty issue', async () => {
    const target = delivery();
    const report = '🙂'.repeat(1000);
    expect(githubIssue(repository, 'Title', report).copy).toBe(true);
    expect(await deliverReport('github', report, 'Title', repository, target)).toBe(
      'copiedAndOpened',
    );
    expect(target.copy).toHaveBeenCalledWith(report);
    expect(target.open).toHaveBeenCalledWith(`${repository}/issues/new`);
    expect(target.copy.mock.invocationCallOrder[0]).toBeLessThan(
      target.open.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('preserves the report when clipboard/export/browser handoff fails', async () => {
    const target = delivery();
    target.copy.mockRejectedValueOnce(new Error('offline clipboard'));
    await expect(
      deliverReport('github', 'x'.repeat(5000), 'Title', repository, target),
    ).rejects.toThrow();
    expect(target.open).not.toHaveBeenCalled();
    target.export.mockRejectedValueOnce(new Error('disk'));
    await expect(deliverReport('export', 'report', 'Title', repository, target)).rejects.toThrow();
    target.open.mockImplementationOnce(() => {
      throw new Error('browser');
    });
    await expect(deliverReport('github', 'report', 'Title', repository, target)).rejects.toThrow();
  });

  it.each([
    'http://github.com/a/b',
    'https://evil.test/a/b',
    'https://github.com/a/b?token=secret',
    'https://user:token@github.com/a/b',
    'https://github.com/a/b#fragment',
    'https://github.com/a/b/issues',
    'javascript:alert(1)',
    '',
  ])('rejects unsafe feedback repository %s', (value) => {
    expect(feedbackRepository(value)).toBeNull();
    expect(() => githubIssue(value, 'title', 'report')).toThrow();
  });
});
