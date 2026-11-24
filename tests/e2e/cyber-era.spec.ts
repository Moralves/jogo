import { expect, Page, test } from '@playwright/test';

interface DebugSnapshot {
  eraId: string;
  playerX: number;
  minWalkX: number;
  maxWalkX: number;
  anim: string;
  facing: string;
  inputLocked: boolean;
  nearbyExhibitId: string | null;
  cameraScrollX: number;
  busListeners: number;
}

async function getDebugState(page: Page): Promise<DebugSnapshot> {
  const snap = await page.evaluate(() => {
    const fn = (window as unknown as { __CYBER_ERA_DEBUG__?: () => DebugSnapshot | null })
      .__CYBER_ERA_DEBUG__;
    return fn ? fn() : null;
  });
  expect(snap, 'GalleryScene debug snapshot should be available').not.toBeNull();
  return snap!;
}

async function walkUntil(
  page: Page,
  key: 'KeyD' | 'KeyA' | 'ArrowRight' | 'ArrowLeft',
  predicate: (snap: DebugSnapshot) => boolean,
  maxHoldMs = 12000
): Promise<DebugSnapshot> {
  await page.keyboard.down(key);
  const start = Date.now();
  try {
    while (Date.now() - start < maxHoldMs) {
      const snap = await getDebugState(page);
      if (predicate(snap)) {
        return snap;
      }
      await page.waitForTimeout(80);
    }
  } finally {
    await page.keyboard.up(key);
  }
  return getDebugState(page);
}

test.describe('CYBER ERA — Milestone 01 Vertical Slice', () => {
  test('full Era 01 playable journey, controls, bounds, exhibits, completion, and clean restart', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/');

    // 1. Start screen renders and waits until Phaser assets are ready
    await expect(page.getByTestId('start-screen')).toBeVisible();
    const startBtn = page.getByTestId('start-journey-btn');
    await expect(startBtn).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('canvas')).toHaveCount(1);

    await page.screenshot({ path: 'tests/e2e/screenshots/01-start-screen.png' });

    // 2. Enter the museum gallery
    await startBtn.click();
    await expect(page.getByTestId('start-screen')).toBeHidden();
    await expect(page.getByTestId('museum-hud')).toBeVisible();
    await expect(page.getByTestId('progress-count')).toHaveText('0 / 3');

    const initial = await getDebugState(page);
    expect(initial.inputLocked).toBe(false);
    expect(initial.anim).toBe('idle');
    expect(initial.facing).toBe('right');

    // 3. Test left boundary and left facing + walk animation
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(220);
    const walkingLeft = await getDebugState(page);
    expect(walkingLeft.facing).toBe('left');
    expect(walkingLeft.anim).toBe('walk');
    await page.keyboard.up('KeyA');

    const atLeftBound = await walkUntil(page, 'ArrowLeft', (s) => s.playerX <= s.minWalkX + 2, 8000);
    expect(atLeftBound.playerX).toBeGreaterThanOrEqual(atLeftBound.minWalkX);
    await page.waitForTimeout(150);
    expect((await getDebugState(page)).anim).toBe('idle');

    // 4. Walk right to Exhibit 01 (ARPANET 1969) and verify walk animation & right facing
    const nearArpanet = await walkUntil(
      page,
      'KeyD',
      (s) => s.nearbyExhibitId === 'arpanet-1969',
      15000
    );
    expect(nearArpanet.facing).toBe('right');
    expect(nearArpanet.nearbyExhibitId).toBe('arpanet-1969');
    await expect(page.getByTestId('hud-interact-btn')).toBeVisible();

    await page.screenshot({ path: 'tests/e2e/screenshots/02-exploring-arpanet.png' });

    // Open Exhibit 01 with E, verify movement is locked while modal is open
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('exhibit-modal')).toBeVisible();
    await expect(page.getByTestId('exhibit-year')).toHaveText('1969');
    await expect(page.getByTestId('exhibit-origin')).toHaveText('MUNDO');
    await expect(page.getByTestId('progress-count')).toHaveText('1 / 3');

    await page.screenshot({ path: 'tests/e2e/screenshots/03-exhibit-modal-arpanet.png' });

    const posBeforeLockedMove = (await getDebugState(page)).playerX;
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyD');
    expect((await getDebugState(page)).playerX).toBe(posBeforeLockedMove);

    // Close modal with ESC
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('exhibit-modal')).toBeHidden();
    expect((await getDebugState(page)).inputLocked).toBe(false);

    // 5. Walk right to Exhibit 02 (Morris Worm 1988)
    const nearMorris = await walkUntil(
      page,
      'ArrowRight',
      (s) => s.nearbyExhibitId === 'morris-worm-1988',
      15000
    );
    expect(nearMorris.nearbyExhibitId).toBe('morris-worm-1988');
    expect(nearMorris.cameraScrollX).toBeGreaterThan(200);

    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('exhibit-modal')).toBeVisible();
    await expect(page.getByTestId('exhibit-year')).toHaveText('1988');
    await expect(page.getByTestId('progress-count')).toHaveText('2 / 3');
    await page.getByTestId('exhibit-continue-btn').click();
    await expect(page.getByTestId('exhibit-modal')).toBeHidden();

    // 6. Walk right to Exhibit 03 (RNP 1989 - Brasil) and test right world boundary too
    const nearRnp = await walkUntil(
      page,
      'KeyD',
      (s) => s.nearbyExhibitId === 'rnp-1989',
      15000
    );
    expect(nearRnp.nearbyExhibitId).toBe('rnp-1989');

    await page.screenshot({ path: 'tests/e2e/screenshots/04-exploring-rnp.png' });

    // Open Exhibit 03 (Brasil)
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('exhibit-modal')).toBeVisible();
    await expect(page.getByTestId('exhibit-year')).toHaveText('1989');
    await expect(page.getByTestId('exhibit-origin')).toHaveText('BRASIL');
    await expect(page.getByTestId('progress-count')).toHaveText('3 / 3');

    await page.screenshot({ path: 'tests/e2e/screenshots/05-exhibit-modal-rnp.png' });

    // Closing the 3rd exhibit transitions cleanly to Era 01 Completion Screen
    await page.getByTestId('exhibit-continue-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeVisible();

    await page.screenshot({ path: 'tests/e2e/screenshots/06-era-complete.png' });

    // 7. Restart experience and verify clean state, single canvas, and no listener accumulation
    const listenersBeforeRestart = (await getDebugState(page)).busListeners;
    await page.getByTestId('complete-restart-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeHidden();
    await expect(page.getByTestId('progress-count')).toHaveText('0 / 3');
    await expect(page.locator('canvas')).toHaveCount(1);

    const afterRestart = await getDebugState(page);
    expect(afterRestart.playerX).toBeLessThan(300);
    expect(afterRestart.inputLocked).toBe(false);
    expect(afterRestart.busListeners).toBe(listenersBeforeRestart);

    // 8. Verify right world bound clamping
    const atRightBound = await walkUntil(
      page,
      'KeyD',
      (s) => s.playerX >= s.maxWalkX - 2,
      25000
    );
    expect(atRightBound.playerX).toBeLessThanOrEqual(atRightBound.maxWalkX);

    // 9. Zero console errors & zero failed asset requests
    expect(consoleErrors, 'No console/page errors expected').toEqual([]);
    expect(failedResponses, 'No failed HTTP requests expected').toEqual([]);
  });
});
