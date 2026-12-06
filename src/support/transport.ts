import { githubIssue } from './report';

export interface ReportDelivery {
  copy: (text: string) => Promise<void>;
  export: (text: string) => Promise<void>;
  open: (url: string) => void;
}

/** Called only by explicit modal actions; construction and preview have no side effects. */
export async function deliverReport(
  action: 'copy' | 'export' | 'github',
  report: string,
  title: string,
  repository: string,
  delivery: ReportDelivery,
): Promise<'copied' | 'exported' | 'opened' | 'copiedAndOpened'> {
  if (action === 'copy') {
    await delivery.copy(report);
    return 'copied';
  }
  if (action === 'export') {
    await delivery.export(report);
    return 'exported';
  }
  const target = githubIssue(repository, title, report);
  // A failed clipboard copy must not open an empty issue and lose the full report.
  if (target.copy) await delivery.copy(report);
  delivery.open(target.url);
  return target.copy ? 'copiedAndOpened' : 'opened';
}
