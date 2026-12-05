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
  maxHoldMs = 12_000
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

test.describe('CYBER ERA — Fluxo Principal do Museu SOC & Reinício Limpo', () => {
  test('valida Start, Hub 2D, Terminal da Máquina 01 (Mundial + Brasil), bloqueio sequencial, API Report, Auditoria e Reinício sem vazamento', async ({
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
      if (
        res.status() >= 400 &&
        !res.url().includes('favicon.ico') &&
        !res.url().includes('localhost:8080')
      ) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.route('http://localhost:8080/api/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'e2e-static-session',
          filterPhaseCode: 'ALL',
          totalSessions: 1,
          totalActivities: 0,
          totalDurationMs: 0,
          averageDurationMs: 0,
          passedCount: 0,
          phaseSummaries: [],
          activities: [],
        }),
      });
    });

    await page.goto('/');

    // 1. Start screen with official brand/slogan, player name validation and single canvas
    await expect(page.getByTestId('start-screen')).toBeVisible();
    await expect(page.getByTestId('brand-title')).toHaveText('OPERAÇÃO SENTINELA');
    await expect(page.getByTestId('brand-slogan')).toHaveText(
      'Protegendo sistemas do passado ao presente'
    );
    await expect(page).toHaveTitle(
      'Operação Sentinela — Protegendo sistemas do passado ao presente'
    );
    const startBtn = page.getByTestId('start-journey-btn');
    await expect(startBtn).toBeDisabled();
    await page.getByTestId('player-name-input').fill('Luiz Gustavo');
    await expect(startBtn).toBeEnabled({ timeout: 15_000 });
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
    const nearM1 = await walkUntil(page, 'KeyD', (s) => s.nearbyExhibitId === 'machine-1', 12_000);
    expect(nearM1.nearbyExhibitId).toBe('machine-1');
    await expect(page.getByTestId('hud-interact-btn')).toBeVisible();

    await page.screenshot({ path: 'tests/e2e/screenshots/02-hub-machine-1.png' });

    // 4. Open Machine 1 Terminal & verify movement locked + World & Brazil mission study cards
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
    await expect(page.getByTestId('stage-briefing-view')).toBeVisible();
    await expect(page.getByTestId('terminal-status-badge')).toHaveText('CRÍTICO');
    await expect(page.getByTestId('prototype-option-m1-rotors')).toBeVisible();

    const posBeforeLocked = (await getDebugState(page)).playerX;
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(220);
    await page.keyboard.up('KeyD');
    expect((await getDebugState(page)).playerX).toBe(posBeforeLocked);

    await page.getByTestId('stage-tab-brazil').click();
    await expect(page.getByTestId('brazil-arena-badge')).toBeVisible();
    await expect(page.getByTestId('launch-arena-btn')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();

    // 5. Verify sequential lock on Machine 2 before Machine 1 is stabilized
    const nearM2 = await walkUntil(page, 'KeyD', (s) => s.nearbyExhibitId === 'machine-2', 12_000);
    expect(nearM2.nearbyExhibitId).toBe('machine-2');
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();

    // 6. Open API Report Menu with Phase filter
    await page.getByTestId('hud-api-report-btn').click();
    await expect(page.getByTestId('api-report-modal')).toBeVisible();
    await page.getByTestId('api-report-phase-filter').selectOption('machine-1');
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'tests/e2e/screenshots/06-api-report-modal.png' });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('api-report-modal')).toBeHidden();

    // 7. Open Final Audit Report
    await page.getByTestId('hud-report-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeVisible();
    await expect(page.getByTestId('audit-stabilized')).toHaveText('0 / 5');
    await expect(page.getByTestId('audit-brazil')).toHaveText('0 / 5');
    await page.screenshot({ path: 'tests/e2e/screenshots/05-audit-report.png' });

    // 8. Clean Restart with single canvas and zero event-bus listener accumulation
    const listenersBeforeRestart = (await getDebugState(page)).busListeners;
    await page.getByTestId('complete-restart-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeHidden();
    await expect(page.getByTestId('progress-count')).toHaveText('0 / 5');
    await expect(page.locator('canvas')).toHaveCount(1);

    const afterRestart = await getDebugState(page);
    expect(afterRestart.inputLocked).toBe(false);
    expect(afterRestart.busListeners).toBe(listenersBeforeRestart);

    // 9. Zero console errors & zero failed local HTTP requests
    expect(consoleErrors, 'No console/page errors expected').toEqual([]);
    expect(failedResponses, 'No failed HTTP requests expected').toEqual([]);
  });
});
