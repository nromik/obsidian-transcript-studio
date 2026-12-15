import { describe, expect, it, vi } from 'vitest';
import { Diagnostics } from '../src/diagnostics/diagnostics';

describe('local diagnostics', () => {
  it('discards private exception data and deduplicates notices', () => {
    const notify = vi.fn();
    const diagnostics = new Diagnostics(notify);
    diagnostics.report(new Error('/private/name.md token=secret transcript'), 'view');
    diagnostics.report({ stack: 'https://private/media', speaker: 'Alice' }, 'view');
    expect(diagnostics.snapshot()).toHaveLength(1);
    expect(diagnostics.snapshot()[0]?.count).toBe(2);
    expect(JSON.stringify(diagnostics.snapshot())).not.toMatch(/private|secret|Alice|transcript/);
    expect(notify).toHaveBeenCalledTimes(1);
  });
  it('contains synchronous and asynchronous failures and permits recovery', async () => {
    const diagnostics = new Diagnostics();
    expect(
      await diagnostics.run(() => {
        throw new Error('private');
      }, 'view'),
    ).toBeUndefined();
    const fail = vi.fn().mockRejectedValue('secret');
    expect(await diagnostics.run(fail, 'view')).toBeUndefined();
    expect(await diagnostics.run(() => 42, 'view')).toBe(42);
    diagnostics.dispose();
    diagnostics.report('late', 'view');
    expect(await diagnostics.run(() => 42, 'view')).toBeUndefined();
    expect(diagnostics.snapshot()).toEqual([]);
  });
});

it('keeps the last 100 event groups and allows a later occurrence', () => {
  let time = 0;
  const notify = vi.fn();
  const diagnostics = new Diagnostics(
    notify,
    () => ({}),
    () => time,
  );
  for (let index = 0; index < 125; index++) {
    diagnostics.report('private', 'view');
    time += 30_001;
  }
  expect(diagnostics.snapshot()).toHaveLength(100);
  expect(diagnostics.snapshot()[0]?.timestamp).toBe(new Date(25 * 30_001).toISOString());
  expect(notify).toHaveBeenCalledTimes(125);
});

it('whitelists environment and protects stored snapshots from mutation', () => {
  const diagnostics = new Diagnostics(undefined, () => ({
    pluginVersion: '0.1.0',
    obsidianVersion: '/private/note.md',
    locale: 'Alice',
    platform: 'mobile',
    os: 'android',
    displayMode: 'transcript',
    mediaProvider: 'youtube',
    secret: 'token',
  }));
  diagnostics.report(new Error('secret'), 'source');
  const snapshot = diagnostics.snapshot();
  expect(snapshot[0]?.environment).toEqual({
    pluginVersion: '0.1.0',
    obsidianVersion: 'unknown',
    locale: 'other',
    platform: 'mobile',
    os: 'android',
    displayMode: 'transcript',
    mediaProvider: 'youtube',
  });
  const event = snapshot[0];
  if (event) event.environment.locale = 'private';
  expect(JSON.stringify(diagnostics.snapshot())).not.toMatch(/private|Alice|secret|token/);
});

it('releases notices, suppresses late failures and invalidates Retry on unload', async () => {
  let retry: (() => void) | undefined;
  const cleanup = vi.fn();
  const operation = vi.fn();
  const diagnostics = new Diagnostics((_code, action) => {
    retry = action;
    return cleanup;
  });
  diagnostics.report(null, 'view', 'TS-APP-001', operation);
  retry?.();
  expect(operation).toHaveBeenCalledTimes(1);
  let reject: (reason: unknown) => void = () => {};
  const pending = diagnostics.run(
    () =>
      new Promise((_resolve, fail) => {
        reject = fail;
      }),
    'view',
  );
  diagnostics.dispose();
  retry?.();
  reject('private');
  await pending;
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(operation).toHaveBeenCalledTimes(1);
  expect(diagnostics.snapshot()).toEqual([]);
});

it('retains diagnostics when environment or notification adapters fail', () => {
  const diagnostics = new Diagnostics(
    () => {
      throw new Error('host');
    },
    () => {
      throw new Error('host');
    },
  );
  expect(() => diagnostics.report('private', 'plugin')).not.toThrow();
  expect(diagnostics.snapshot()).toHaveLength(1);
});
