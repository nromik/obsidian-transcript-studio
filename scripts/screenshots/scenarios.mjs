export const blocked = {
  playback: 'Offline local media playback is not implemented in the plugin.',
  'active-highlighting':
    'Requires real local media playback; synthetic highlighting is not a product screenshot.',
};
export const profiles = {
  readme: { width: 1280, height: 720 },
  community: { width: 1200, height: 800 },
};

export async function command(page, name) {
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+p' : 'Control+p');
  for (let attempt = 0; attempt < 30; attempt++) {
    await page.locator('.prompt-input').fill(`Transcript Studio: ${name}`);
    if (await page.locator('.suggestion-item').filter({ hasText: name }).count()) break;
    await page.waitForTimeout(200);
    await page.locator('.prompt-input').fill('');
  }
  await page
    .locator('.suggestion-item')
    .filter({ hasText: name })
    .first()
    .waitFor({ state: 'visible' });
  await page.keyboard.press('Enter');
  await page.locator('.prompt-input').waitFor({ state: 'hidden' });
}

export const scenarios = {
  'meaning-of-life': async (page) => {
    for (const side of ['left', 'right']) {
      const split = page.locator(`.workspace-split.mod-${side}-split`);
      const box = await split.boundingBox();
      if (box && box.width > 50) await page.locator(`.sidebar-toggle-button.mod-${side}`).click();
    }
    await page.locator('[aria-label="Display settings"]').first().click();
    const height = page
      .locator('.setting-item')
      .filter({ hasText: /^Video height/ })
      .locator('input[type="range"]');
    await height.fill('200');
    await height.dispatchEvent('input');
    await page.keyboard.press('Escape');
    await page
      .locator('.transcript-studio-segment')
      .filter({ hasText: "What's the meaning of life?" })
      .click();
    const iframe = page.locator('.transcript-studio-media iframe');
    await iframe.waitFor({ state: 'visible', timeout: 60000 });
    const frame = await (await iframe.elementHandle()).contentFrame();
    if (!frame) throw new Error('YouTube frame unavailable');
    await page.waitForFunction(
      () => document.querySelector('.transcript-studio-media [role="status"]')?.textContent === '',
      undefined,
      { timeout: 60000 },
    );
    await frame.waitForFunction(
      () => {
        const video = document.querySelector('video');
        return (
          video &&
          video.readyState >= 2 &&
          video.videoWidth > 0 &&
          video.currentTime >= 5 &&
          !video.paused &&
          !document.querySelector('.ad-showing')
        );
      },
      undefined,
      { timeout: 60000 },
    );
    await page.locator('[aria-label="Pause video"]').click();
    await frame.waitForFunction(() => document.querySelector('video')?.paused === true);
    await frame.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.paused && video.readyState >= 2;
    });
    await frame.locator('.ytp-spinner').waitFor({ state: 'hidden', timeout: 15000 });
    await page
      .locator('.transcript-studio-segment.is-active')
      .filter({ hasText: "What's the meaning of life?" })
      .waitFor({ state: 'visible' });
    await frame.waitForFunction(
      () =>
        [...document.images]
          .filter((img) => {
            const box = img.getBoundingClientRect();
            return (
              img.currentSrc &&
              img.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
              box.width > 0 &&
              box.height > 0 &&
              box.x < innerWidth &&
              box.y < innerHeight &&
              box.right > 0 &&
              box.bottom > 0
            );
          })
          .every((img) => img.complete && img.naturalWidth > 0),
      undefined,
      { timeout: 15000 },
    );
    for (const text of [
      'Opening question: what gives life meaning?',
      'Connect the opening question with the idea of creativity.',
    ]) {
      const comment = page.getByText(text, { exact: true });
      await comment.waitFor({ state: 'visible' });
      const box = await comment.boundingBox();
      if (!box || box.y < 0 || box.y + box.height > page.viewportSize().height)
        throw new Error('Demo comment is outside the screenshot viewport');
    }
  },
  reading: async (page) => {
    await page.locator('.transcript-studio-segment').first().waitFor({ state: 'visible' });
    if (
      await page
        .locator('.transcript-studio iframe, .transcript-studio audio, .transcript-studio video')
        .count()
    )
      throw new Error('Reading must have no player');
  },
  chapters: async (page) => {
    await page.locator('.transcript-studio-contents > summary').click();
    await page
      .locator('.transcript-studio-contents nav a')
      .filter({ hasText: 'From ideas to action' })
      .click();
    await page
      .locator('.transcript-studio-body > details > summary')
      .filter({ hasText: 'From ideas to action' })
      .waitFor({ state: 'visible' });
    await page
      .locator('.ts-speaker-name')
      .filter({ hasText: 'Morgan' })
      .first()
      .waitFor({ state: 'visible' });
  },
  annotations: async (page) => {
    await command(page, 'Browse annotations');
    await page
      .locator('.ts-annotation-browser-body')
      .filter({ hasText: 'A useful guiding principle.' })
      .waitFor({ state: 'visible' });
    await page
      .locator('.ts-annotation-browser-body')
      .filter({ hasText: 'Bring the site sketch' })
      .waitFor({ state: 'visible' });
  },
  'annotation-editor': async (page) => {
    await scenarios.annotations(page);
    await page
      .locator('.ts-annotation-browser-actions')
      .getByRole('button', { name: 'Edit annotation', exact: true })
      .first()
      .click();
    await page
      .getByRole('textbox', { name: 'Annotation Markdown', exact: true })
      .waitFor({ state: 'visible' });
    await page
      .getByRole('button', { name: 'Save changes', exact: true })
      .waitFor({ state: 'visible' });
  },
  'inline-editing': async (page) => {
    await page.locator('.transcript-studio-segment').first().dblclick();
    await page.locator('.transcript-studio-inline-editor textarea').waitFor({ state: 'visible' });
    await page
      .locator('.transcript-studio-inline-editor')
      .getByRole('button', { name: 'Save', exact: true })
      .waitFor({ state: 'visible' });
  },
  'display-settings': async (page) => {
    await page.locator('[aria-label="Display settings"]').first().click();
    await page.locator('.transcript-studio-display-settings').waitFor({ state: 'visible' });
    await page.getByText('Only this tab', { exact: true }).waitFor({ state: 'visible' });
  },
};
