import { sanitizeStack } from './stack';
export const ERROR_CODES = {
  'TS-APP-001': { category: 'application', severity: 'error' },
  'TS-MD-001': { category: 'markdown', severity: 'warning' },
  'TS-YOUTUBE-153': { category: 'external', severity: 'error' },
  'TS-SERVICE-001': { category: 'external', severity: 'error' },
  'TS-APP-000': { category: 'application', severity: 'info' },
  'TS-APP-002': { category: 'application', severity: 'critical' },
} as const;
export type ErrorCode = keyof typeof ERROR_CODES;
export type Severity = 'info' | 'warning' | 'error' | 'critical';
export type Component = 'view' | 'settings' | 'source' | 'media' | 'plugin';
export interface Environment {
  pluginVersion: string;
  obsidianVersion: string;
  platform: 'desktop' | 'mobile';
  os: 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'unknown';
  locale: string;
  displayMode: 'reading' | 'transcript' | 'unknown';
  mediaProvider: 'youtube' | 'none';
}

// Copy only known fields and accept bounded, non-user-defined values.
export function sanitizeEnvironment(value: Partial<Environment>): Environment {
  const version = (input: unknown): string =>
    typeof input === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(input) ? input : 'unknown';
  return {
    pluginVersion: version(value.pluginVersion),
    obsidianVersion: version(value.obsidianVersion),
    platform: value.platform === 'mobile' ? 'mobile' : 'desktop',
    os:
      value.os === 'windows' ||
      value.os === 'macos' ||
      value.os === 'linux' ||
      value.os === 'ios' ||
      value.os === 'android'
        ? value.os
        : 'unknown',
    locale:
      value.locale && /^(en|ru|uk|de|fr|es|it|pt|ja|ko|zh)(-[A-Z]{2})?$/.test(value.locale)
        ? value.locale
        : 'other',
    displayMode:
      value.displayMode === 'reading' || value.displayMode === 'transcript'
        ? value.displayMode
        : 'unknown',
    mediaProvider: value.mediaProvider === 'youtube' ? 'youtube' : 'none',
  };
}

export interface DiagnosticEvent {
  timestamp: string;
  code: ErrorCode;
  severity: Severity;
  category: 'application' | 'markdown' | 'external';
  component: Component;
  count: number;
  environment: Environment;
  stack?: readonly string[];
}

/** Raw exceptions, messages and stacks are deliberately discarded at the boundary. */
export class Diagnostics {
  private events: DiagnosticEvent[] = [];
  private disposed = false;
  constructor(
    private readonly notify: (
      code: ErrorCode,
      retry?: () => void,
    ) => void | (() => void) = () => {},
    private readonly environment: () => Partial<Environment> = () => ({}),
    private readonly now: () => number = Date.now,
  ) {}
  private readonly notices = new Set<() => void>();

  report(
    error: unknown,
    component: Component,
    code: ErrorCode = 'TS-APP-001',
    retry?: () => void,
  ): void {
    if (this.disposed) return;
    const timestamp = this.now();
    const previous = this.events.find(
      (event) =>
        event.code === code &&
        event.component === component &&
        timestamp - Date.parse(event.timestamp) < 30_000,
    );
    if (previous) {
      previous.count = Math.min(Number.MAX_SAFE_INTEGER, previous.count + 1);
      previous.timestamp = new Date(timestamp).toISOString();
      return;
    }
    const definition = ERROR_CODES[code];
    this.events.push({
      timestamp: new Date(timestamp).toISOString(),
      code,
      component,
      ...definition,
      count: 1,
      environment: this.systemInformation(),
      stack: sanitizeStack(error),
    });
    if (this.events.length > 100) this.events.shift();
    if (definition.severity === 'error' || definition.severity === 'critical') {
      let cleanup: void | (() => void) = undefined;
      try {
        cleanup = this.notify(
          code,
          retry
            ? () => {
                if (!this.disposed) retry();
              }
            : undefined,
        );
      } catch {
        // The event is retained even when the host cannot display a notice.
      }
      if (cleanup) this.notices.add(cleanup);
      if (this.notices.size > 100) {
        const oldest = this.notices.values().next().value;
        oldest?.();
        if (oldest) this.notices.delete(oldest);
      }
    }
  }

  systemInformation(): Environment {
    try {
      return sanitizeEnvironment(this.environment());
    } catch {
      return sanitizeEnvironment({});
    }
  }

  clear(): void {
    this.events = [];
    for (const cleanup of this.notices) cleanup();
    this.notices.clear();
  }

  snapshot(): readonly DiagnosticEvent[] {
    return this.events.map((event) => ({
      ...event,
      environment: { ...event.environment },
      stack: [...(event.stack ?? [])],
    }));
  }

  async run<T>(operation: () => T | Promise<T>, component: Component): Promise<T | undefined> {
    if (this.disposed) return undefined;
    try {
      return await operation();
    } catch (error) {
      this.report(error, component);
      return undefined;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.clear();
  }
}
