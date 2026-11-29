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

test.describe('CYBER ERA — Sala das 5 Máquinas & Máquina 01', () => {
  test('full SOC Analyst flow: ID, Hub 2D, Machine 1 (Attack, Defense, Brazil Bonus), Unlock M2, Audit Report & Clean Restart', async ({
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

    // 1. Start screen with Player Name only (no registration) + Mission Briefing
    await expect(page.getByTestId('start-screen')).toBeVisible();
    const startBtn = page.getByTestId('start-journey-btn');
    await expect(startBtn).toBeDisabled();
    await page.getByTestId('player-name-input').fill('Luiz Gustavo');
    await expect(startBtn).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('canvas')).toHaveCount(1);

    await page.screenshot({ path: 'tests/e2e/screenshots/01-start-screen.png' });

    // 2. Enter Sala das 5 Máquinas
    await startBtn.click();
    await expect(page.getByTestId('start-screen')).toBeHidden();
    await expect(page.getByTestId('museum-hud')).toBeVisible();
    await expect(page.getByTestId('progress-count')).toHaveText('0 / 5');

    const initial = await getDebugState(page);
    expect(initial.inputLocked).toBe(false);
    expect(initial.anim).toBe('idle');

    // 3. Walk to Machine 1 (Antes de 1950)
    const nearM1 = await walkUntil(page, 'KeyD', (s) => s.nearbyExhibitId === 'machine-1', 12000);
    expect(nearM1.nearbyExhibitId).toBe('machine-1');
    await expect(page.getByTestId('hud-interact-btn')).toBeVisible();

    await page.screenshot({ path: 'tests/e2e/screenshots/02-hub-machine-1.png' });

    // 4. Open Machine 1 Terminal & verify movement locked
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
    await expect(page.getByTestId('stage-briefing-view')).toBeVisible();
    await expect(page.getByTestId('terminal-status-badge')).toHaveText('CRÍTICO');

    const posBeforeLocked = (await getDebugState(page)).playerX;
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(220);
    await page.keyboard.up('KeyD');
    expect((await getDebugState(page)).playerX).toBe(posBeforeLocked);

    // 5. Stage 2 — Minijogo 1 (Ataque Enigma): test error feedback first, then solve (3, 5, 2)
    await page.getByTestId('start-attack-btn').click();
    await expect(page.getByTestId('stage-attack-view')).toBeVisible();

    await page.getByTestId('submit-attack-btn').click();
    await expect(page.getByTestId('feedback-card-modal')).toBeVisible();
    await expect(page.getByTestId('feedback-verdict')).toContainText('FALHA DE CONTENÇÃO');
    await page.getByTestId('feedback-continue-btn').click();
    await expect(page.getByTestId('feedback-card-modal')).toBeHidden();

    for (let i = 0; i < 3; i += 1) {
      await page.getByTestId('rotor-1-inc').click();
    }
    for (let i = 0; i < 5; i += 1) {
      await page.getByTestId('rotor-2-inc').click();
    }
    for (let i = 0; i < 2; i += 1) {
      await page.getByTestId('rotor-3-inc').click();
    }
    await expect(page.getByTestId('enigma-decoded')).toHaveText('REDE SEGURA ENIGMA');
    await page.screenshot({ path: 'tests/e2e/screenshots/03-machine1-attack.png' });

    await page.getByTestId('submit-attack-btn').click();
    await expect(page.getByTestId('feedback-verdict')).toHaveText('AMEAÇA CONTIDA');
    await page.screenshot({ path: 'tests/e2e/screenshots/04-feedback-modal.png' });
    await page.getByTestId('feedback-continue-btn').click();

    // 6. Stage 3 — Minijogo 2 (Defesa One-Time Pad): error on reuse, pass on random OTP
    await expect(page.getByTestId('stage-defense-view')).toBeVisible();
    await expect(page.getByTestId('terminal-status-badge')).toHaveText('PARCIAL');

    await page.getByTestId('submit-defense-btn').click();
    await expect(page.getByTestId('feedback-verdict')).toContainText('FALHA DE CONTENÇÃO');
    await page.getByTestId('feedback-continue-btn').click();

    await page.getByTestId('otp-strategy-random').click();
    await page.getByTestId('submit-defense-btn').click();
    await expect(page.getByTestId('feedback-verdict')).toHaveText('DEFESA APLICADA');
    await page.getByTestId('feedback-continue-btn').click();

    // 7. Stage 4 — Bônus Brasil (Telégrafo & Itamaraty)
    await expect(page.getByTestId('stage-brazil-view')).toBeVisible();
    await page.getByTestId('brazil-select-itamaraty').selectOption('codebooks');
    await page.getByTestId('brazil-select-feb').selectOption('radio-cipher');
    await page.getByTestId('brazil-select-telegrafo').selectOption('national-infra');

    await page.getByTestId('submit-brazil-btn').click();
    await expect(page.getByTestId('feedback-verdict')).toHaveText('MARCO BRASIL DESBLOQUEADO');
    await page.getByTestId('feedback-continue-btn').click();

    // Back in Hub: Machine 1 is stabilized (1 / 5) and Machine 2 is now unlocked!
    await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();
    await expect(page.getByTestId('progress-count')).toHaveText('1 / 5');

    // 8. Walk right to Machine 2 (now unlocked!) and verify Briefing preview
    const nearM2 = await walkUntil(page, 'KeyD', (s) => s.nearbyExhibitId === 'machine-2', 12000);
    expect(nearM2.nearbyExhibitId).toBe('machine-2');
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
    await expect(page.getByTestId('machine-preview-banner')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();

    // 9. Open API Report Menu (with Phase filter) and capture screenshot
    await page.getByTestId('hud-api-report-btn').click();
    await expect(page.getByTestId('api-report-modal')).toBeVisible();
    await page.getByTestId('api-report-phase-filter').selectOption('machine-1');
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'tests/e2e/screenshots/06-api-report-modal.png' });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('api-report-modal')).toBeHidden();

    // 10. Open Final Audit Report and verify score & Brazilian milestone
    await page.getByTestId('hud-report-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeVisible();
    await expect(page.getByTestId('audit-stabilized')).toHaveText('1 / 5');
    await expect(page.getByTestId('audit-brazil')).toHaveText('1 / 5');
    await page.screenshot({ path: 'tests/e2e/screenshots/05-audit-report.png' });

    // 10. Clean Restart with single canvas and no listener accumulation
    const listenersBeforeRestart = (await getDebugState(page)).busListeners;
    await page.getByTestId('complete-restart-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeHidden();
    await expect(page.getByTestId('progress-count')).toHaveText('0 / 5');
    await expect(page.locator('canvas')).toHaveCount(1);

    const afterRestart = await getDebugState(page);
    expect(afterRestart.inputLocked).toBe(false);
    expect(afterRestart.busListeners).toBe(listenersBeforeRestart);

    // 11. Zero console errors & zero failed asset requests
    expect(consoleErrors, 'No console/page errors expected').toEqual([]);
    expect(failedResponses, 'No failed HTTP requests expected').toEqual([]);
  });
});
