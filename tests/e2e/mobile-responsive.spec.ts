import { expect, test } from '@playwright/test';

interface DebugSnapshot {
  playerX: number;
  anim: string;
  facing: string;
  nearbyExhibitId: string | null;
}

test.describe('Mobile Responsiveness & Touch Controls', () => {
  test.describe('Mobile Portrait (390x844)', () => {
    test.use({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });

    test('Start screen, orientation hint, mobile HUD menu and Skill Lab render without horizontal overflow', async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          const url = msg.location()?.url ?? '';
          if (!text.includes(':8080/api') && !url.includes(':8080/api') && !text.includes('ERR_CONNECTION_REFUSED')) {
            consoleErrors.push(text);
          }
        }
      });

      await page.goto('/');
      await expect(page.getByTestId('start-screen')).toBeVisible();
      await expect(page.getByTestId('start-journey-btn')).toContainText('Entrar no Lobby', {
        timeout: 15_000,
      });

      // Verify audio volume control is visible and functional on Start Screen
      await expect(page.getByTestId('audio-control')).toBeVisible();
      await page.getByTestId('audio-volume-slider').fill('20');
      await expect(page.getByTestId('audio-volume-value')).toContainText('20%');

      // Verify zero horizontal overflow on Start Screen
      const startOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(startOverflow).toBe(false);

      await page.screenshot({ path: 'tests/e2e/screenshots/mobile-01-start-portrait.png' });

      // Fill name and enter Lobby
      await page.getByTestId('player-name-input').fill('MobileTester');
      await page.getByTestId('start-journey-btn').click();

      // Portrait gameplay should suggest rotating to landscape
      await expect(page.getByTestId('orientation-overlay')).toBeVisible();
      await page.screenshot({ path: 'tests/e2e/screenshots/mobile-02-orientation-prompt.png' });

      // Dismiss portrait warning and verify mobile HUD menu works
      await page.getByTestId('orientation-dismiss-btn').click();
      await expect(page.getByTestId('orientation-overlay')).toBeHidden();
      await expect(page.getByTestId('hud-mobile-menu-btn')).toBeVisible();

      await page.getByTestId('hud-mobile-menu-btn').click();
      await expect(page.getByTestId('hud-skills-btn')).toBeVisible();
      await page.getByTestId('hud-skills-btn').click();
      await expect(page.getByTestId('skill-lab-modal')).toBeVisible();

      const skillOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(skillOverflow).toBe(false);

      await page.getByTestId('skill-lab-close-btn').click();
      await expect(page.getByTestId('skill-lab-modal')).toBeHidden();
      expect(consoleErrors).toEqual([]);
    });
  });

  test.describe('Mobile Landscape (844x390)', () => {
    test.use({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });

    test('Lobby touch controls move player and Arena touch controls work in landscape', async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          const url = msg.location()?.url ?? '';
          if (!text.includes(':8080/api') && !url.includes(':8080/api') && !text.includes('ERR_CONNECTION_REFUSED')) {
            consoleErrors.push(text);
          }
        }
      });

      await page.goto('/');
      await expect(page.getByTestId('start-journey-btn')).toContainText('Entrar no Lobby', {
        timeout: 15_000,
      });

      await page.getByTestId('player-name-input').fill('TouchPlayer');
      await page.getByTestId('start-freemode-checkbox').check();
      await page.getByTestId('start-journey-btn').click();

      // In landscape, orientation prompt must NOT appear and touch controls MUST appear
      await expect(page.getByTestId('orientation-overlay')).toBeHidden();
      await expect(page.getByTestId('touch-controls')).toBeVisible();
      await expect(page.getByTestId('touch-btn-right')).toBeVisible();
      await expect(page.getByTestId('touch-btn-jump')).toBeVisible();
      await expect(page.getByTestId('touch-btn-dash')).toBeVisible();

      await page.screenshot({ path: 'tests/e2e/screenshots/mobile-03-lobby-landscape.png' });

      // Hold virtual right button via PointerEvent and confirm player moves in Phaser
      const before = await page.evaluate(
        () => (window as unknown as { __CYBER_ERA_DEBUG__?: () => DebugSnapshot }).__CYBER_ERA_DEBUG__?.()
      );
      expect(before).toBeTruthy();

      const rightBtn = page.getByTestId('touch-btn-right');
      await rightBtn.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', isPrimary: true });
      await page.waitForFunction(
        (startX) => {
          const snap = (
            window as unknown as { __CYBER_ERA_DEBUG__?: () => DebugSnapshot }
          ).__CYBER_ERA_DEBUG__?.();
          return Boolean(snap && snap.playerX > startX + 35);
        },
        before!.playerX,
        { timeout: 5_000 }
      );
      await rightBtn.dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch', isPrimary: true });

      const after = await page.evaluate(
        () => (window as unknown as { __CYBER_ERA_DEBUG__?: () => DebugSnapshot }).__CYBER_ERA_DEBUG__?.()
      );
      expect(after!.playerX).toBeGreaterThan(before!.playerX + 35);

      // Jump to Machine 1 via mobile HUD menu (in Free Mode, opens Terminal Modal directly)
      await page.getByTestId('hud-mobile-menu-btn').click();
      await page.getByTestId('hud-machine-pill-1').click();

      await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
      await page.screenshot({ path: 'tests/e2e/screenshots/mobile-04-terminal-landscape.png' });

      // Launch Arena 1 and verify Arena touch controls appear cleanly
      await page.getByTestId('launch-arena-btn').click();
      await expect(page.getByTestId('arena-pause-btn')).toBeVisible();
      await expect(page.getByTestId('touch-controls')).toBeVisible();
      await expect(page.getByTestId('touch-btn-action')).toContainText('TRAVAR');
      await expect(page.getByTestId('touch-btn-dash')).toBeVisible();

      await page.screenshot({ path: 'tests/e2e/screenshots/mobile-05-arena-landscape.png' });

      const arenaOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(arenaOverflow).toBe(false);
      expect(consoleErrors).toEqual([]);
    });
  });
});
