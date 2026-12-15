import { allowScreenshotRequest } from './network.mjs';
import { screenshotReadme } from './report.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { prepareVault } from './prepare.mjs';
import { validateImage } from './validate.mjs';
import { blocked, command, profiles, scenarios } from './scenarios.mjs';

const { values } = parseArgs({
  options: {
    profile: { type: 'string' },
    scenario: { type: 'string' },
    theme: { type: 'string' },
  },
});
function select(value, choices) {
  if (value && !choices.includes(value))
    throw new Error(`Unknown option: ${value}. Choose ${choices.join(', ')}`);
  return value ? [value] : choices;
}
const selectedProfiles = select(values.profile, Object.keys(profiles));
const selectedScenarios = select(values.scenario, [
  ...Object.keys(scenarios),
  ...Object.keys(blocked),
]).filter((name) => values.scenario || name !== 'meaning-of-life');
const themes = select(values.theme, ['light', 'dark']);
const executable =
  process.env.OBSIDIAN_EXECUTABLE ||
  (process.platform === 'darwin'
    ? '/Applications/Obsidian.app/Contents/MacOS/Obsidian'
    : 'obsidian');
const output = resolve('_exports/screenshots');
await mkdir(output, { recursive: true });
const runId = new Date().toISOString().replaceAll(':', '-');
const runRoot = join(output, `run-${runId}`);
await mkdir(runRoot);
const report = { captures: [], blocked: [], failures: [] };

async function capture(profile, theme, scenario) {
  const name = `${scenario}-${theme}`;
  const directory = join(runRoot, profile);
  await mkdir(directory, { recursive: true });
  let vault;
  let userData;
  let child;
  let browser;
  let page;
  let logs = '';
  try {
    vault = await prepareVault(theme);
    userData = await mkdtemp(join(tmpdir(), 'transcript-screenshot-profile-'));
    await writeFile(
      join(userData, 'obsidian.json'),
      JSON.stringify({
        vaults: { '0123456789abcdef': { path: vault, ts: 1, open: true } },
        updateDisabled: true,
      }),
    );
    child = spawn(
      executable,
      [
        `--user-data-dir=${userData}`,
        '--remote-debugging-address=127.0.0.1',
        '--remote-debugging-port=0',
        '--force-device-scale-factor=1',
        '--no-first-run',
        '--disable-gpu',
        ...(process.env.CI ? ['--no-sandbox'] : []),
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let launchError;
    child.on('error', (error) => {
      launchError = error;
    });
    child.stdout.on('data', (data) => {
      logs += data.toString();
    });
    child.stderr.on('data', (data) => {
      logs += data.toString();
    });
    let port;
    for (let attempt = 0; attempt < 150; attempt++) {
      if (launchError) throw launchError;
      if (child.exitCode !== null) throw new Error(`Obsidian exited: ${child.exitCode}`);
      try {
        port = (await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
        break;
      } catch {
        await delay(200);
      }
    }
    if (!port) throw new Error('Timed out waiting for Obsidian debugging endpoint');
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
    const context = browser.contexts()[0];
    await context.route(/^https?:\/\//, (route) =>
      allowScreenshotRequest(scenario, route.request().url()) ? route.continue() : route.abort(),
    );
    for (let attempt = 0; attempt < 150; attempt++) {
      page = context.pages().find((candidate) => candidate.url().startsWith('app://obsidian.md'));
      if (page) break;
      await delay(200);
    }
    if (!page) throw new Error('Obsidian vault window unavailable');
    page.setDefaultTimeout(10000);
    page.on('pageerror', (error) => {
      logs += `\nPAGE ERROR: ${error.stack}`;
    });
    await page.setViewportSize(profiles[profile]);
    await page.locator('[data-path="Reading.md"]').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+,' : 'Control+,');
    await page
      .locator('.vertical-tab-nav-item')
      .filter({ hasText: /^Community plugins$/ })
      .click();
    const enable = page.getByRole('button', { name: 'Turn on community plugins', exact: true });
    if (await enable.isVisible()) await enable.click();
    const toggle = page
      .locator('.setting-item')
      .filter({ hasText: 'Transcript Studio' })
      .locator('.checkbox-container');
    await toggle.waitFor({ state: 'visible' });
    if (!(await toggle.evaluate((element) => element.classList.contains('is-enabled'))))
      await toggle.click();
    await page.keyboard.press('Escape');
    const note = scenario === 'meaning-of-life' ? 'Meaning.md' : 'Reading.md';
    await page.locator(`[data-path="${note}"]`).dblclick();
    await command(page, 'Open transcript view');
    await page.locator('.transcript-studio-segment').first().waitFor({ state: 'visible' });
    assert(await page.locator(`body.theme-${theme}`).count(), `Expected ${theme} theme`);
    await page.addStyleTag({
      content:
        '* { animation: none !important; transition: none !important; caret-color: transparent !important; }',
    });
    await scenarios[scenario](page);
    await page.mouse.move(0, 0);
    await page.locator('.notice').waitFor({ state: 'hidden', timeout: 15000 });
    await page.locator('.tooltip').waitFor({ state: 'hidden' });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const png = await page.screenshot({ animations: 'disabled', scale: 'css' });
    const webp = await sharp(png).webp({ quality: 92 }).toBuffer();
    await validateImage(webp, profiles[profile]);
    await writeFile(join(directory, `${name}.webp`), webp);
    report.captures.push({ profile, theme, scenario, bytes: webp.length, ...profiles[profile] });
    console.log(`Captured ${profile}/${name}.webp`);
  } catch (error) {
    if (page) {
      await page.screenshot({ path: join(directory, `${name}-failure.png`) }).catch(() => {});
      await writeFile(join(directory, `${name}-failure.html`), await page.content()).catch(
        () => {},
      );
    }
    report.failures.push({ profile, theme, scenario, error: String(error) });
    console.error(`${profile}/${name}: ${error}`);
  } finally {
    await writeFile(join(directory, `${name}.log`), logs).catch(console.error);
    await browser?.close().catch(console.error);
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGTERM');
      await Promise.race([exited, delay(3000)]);
      if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGKILL');
        await exited;
      }
    }
    if (userData) await rm(userData, { recursive: true, force: true });
    if (vault) await rm(resolve(vault, '..'), { recursive: true, force: true });
  }
}

for (const profile of selectedProfiles)
  for (const theme of themes)
    for (const scenario of selectedScenarios) {
      if (blocked[scenario]) {
        report.blocked.push({ profile, theme, scenario, reason: blocked[scenario] });
        console.log(`BLOCKED ${scenario}: ${blocked[scenario]}`);
      } else await capture(profile, theme, scenario);
    }
await writeFile(join(runRoot, 'report.json'), JSON.stringify(report, null, 2));
await writeFile(join(runRoot, 'README.md'), screenshotReadme(report));
console.log(`Screenshots and diagnostics: ${runRoot}`);
if (report.failures.length || !report.captures.length) process.exitCode = 1;
