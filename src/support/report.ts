import { ERROR_CODES, sanitizeEnvironment } from '../diagnostics/diagnostics';
import type { DiagnosticEvent, Environment } from '../diagnostics/diagnostics';
import { t } from '../i18n';

export interface ReportInput {
  kind: 'bug' | 'feature';
  description: string;
  steps: string;
  expected: string;
  actual: string;
  environment: Partial<Environment>;
  events: readonly DiagnosticEvent[];
  includeEvents: boolean;
  includeStack: boolean;
}

export function reportEvents(events: readonly DiagnosticEvent[], includeStack: boolean): object[] {
  return events
    .slice(-100)
    .filter((event) => Object.hasOwn(ERROR_CODES, event.code))
    .map((event) => ({
      timestamp: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(event.timestamp)
        ? event.timestamp
        : 'unknown',
      code: event.code,
      ...ERROR_CODES[event.code],
      component: ['view', 'settings', 'source', 'media', 'plugin'].includes(event.component)
        ? event.component
        : 'plugin',
      count: Number.isSafeInteger(event.count) && event.count > 0 ? event.count : 1,
      ...(includeStack
        ? {
            stack:
              event.stack
                ?.filter((line) => /^at main\.js:\d{1,8}:\d{1,8}$/.test(line))
                .slice(0, 10) ?? [],
          }
        : {}),
    }));
}

export function buildReport(input: ReportInput): string {
  const section = (label: string, text: string): string => `## ${label}\n\n${text.trim()}\n`;
  const diagnostics = {
    environment: sanitizeEnvironment(input.environment),
    ...(input.includeEvents || input.includeStack
      ? {
          events: reportEvents(
            input.includeEvents ? input.events : input.events.slice(-1),
            input.includeStack,
          ),
        }
      : {}),
  };
  return [
    `# ${t(input.kind === 'feature' ? 'support.feature' : 'support.report')}`,
    section(t('support.description'), input.description),
    section(t('support.steps'), input.steps),
    section(t('support.expected'), input.expected),
    section(t('support.actual'), input.actual),
    section(
      t('support.diagnostics'),
      `\`\`\`json\n${JSON.stringify(diagnostics, null, 2)}\n\`\`\``,
    ),
  ].join('\n');
}

/** A build-time repository only, with no query, credentials, fragment or arbitrary external host. */
export function feedbackRepository(value: string): string | null {
  return !/\/\.{1,2}\/?$/.test(value) &&
    /^https:\/\/github\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\/?$/.test(value)
    ? value.replace(/\/$/, '')
    : null;
}

export function githubIssue(
  repository: string,
  title: string,
  report: string,
): { url: string; copy: boolean } {
  const base = feedbackRepository(repository);
  if (!base) throw new Error(t('support.invalidRepository'));
  const url = `${base}/issues/new?${new URLSearchParams({ title: title.slice(0, 120), body: report })}`;
  // Conservative browser/OS handoff limit, measured after percent encoding.
  return url.length <= 2000 ? { url, copy: false } : { url: `${base}/issues/new`, copy: true };
}
