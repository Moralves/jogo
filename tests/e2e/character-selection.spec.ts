import { expect, Page, test } from '@playwright/test';

interface DebugSnapshot {
  eraId: string;
  characterId: 'male' | 'female';
  playerTextureKey: string;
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
  maxHoldMs = 10_000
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

test.describe('CYBER ERA — Seleção Inclusiva de Personagem (Masculino / Feminino)', () => {
  test('exibe retratos, alterna personagem feminino/masculino com designação de nome e atualiza HUD, Phaser e Auditoria', async ({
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
      // Ignore optional localhost:8080 analytics API when offline; strictly fail on any local asset/page error
      if (
        res.status() >= 400 &&
        !res.url().includes('favicon.ico') &&
        !res.url().includes('localhost:8080')
      ) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Stub optional external Java Analytics API so static offline E2E runs produce zero network errors
    await page.route('http://localhost:8080/api/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'e2e-static-session' }),
      });
    });

    await page.goto('/');

    // 1. Verify start screen & both character cards with loaded portraits
    await expect(page.getByTestId('start-screen')).toBeVisible();
    const maleCard = page.getByTestId('character-option-male');
    const femaleCard = page.getByTestId('character-option-female');
    await expect(maleCard).toBeVisible();
    await expect(femaleCard).toBeVisible();
    await expect(maleCard).not.toContainText('Roberto');
    await expect(femaleCard).not.toContainText('Carla');
    await expect(maleCard).not.toContainText('Masculino');
    await expect(femaleCard).not.toContainText('Feminino');
    await expect(maleCard).toHaveAttribute('aria-checked', 'true');
    await expect(femaleCard).toHaveAttribute('aria-checked', 'false');

    const portraitsLoaded = await page.evaluate(() => {
      const maleImg = document.querySelector<HTMLImageElement>(
        '[data-testid="character-portrait-male"]'
      );
      const femaleImg = document.querySelector<HTMLImageElement>(
        '[data-testid="character-portrait-female"]'
      );
      return {
        maleComplete: Boolean(maleImg?.complete && maleImg.naturalWidth > 0),
        femaleComplete: Boolean(femaleImg?.complete && femaleImg.naturalWidth > 0),
      };
    });
    expect(portraitsLoaded.maleComplete).toBe(true);
    expect(portraitsLoaded.femaleComplete).toBe(true);

    // Wait for Phaser BootScene -> GalleryScene readiness
    const startBtn = page.getByTestId('start-journey-btn');
    await expect(startBtn).toBeDisabled();

    // 2. Select Female character + assign name
    await femaleCard.click();
    await expect(femaleCard).toHaveAttribute('aria-checked', 'true');
    await expect(maleCard).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByTestId('start-screen')).toContainText('convocada');

    await page.getByTestId('player-name-input').fill('Ana Clara');
    await expect(startBtn).toBeEnabled({ timeout: 15_000 });

    const beforeStartSnap = await getDebugState(page);
    expect(beforeStartSnap.characterId).toBe('female');
    expect(beforeStartSnap.playerTextureKey).toBe('player-visitor-female');

    await page.screenshot({
      path: 'tests/e2e/screenshots/07-start-screen-character-select.png',
    });

    // 3. Enter Sala das 5 Máquinas as Female character
    await startBtn.click();
    await expect(page.getByTestId('start-screen')).toBeHidden();
    await expect(page.getByTestId('museum-hud')).toBeVisible();
    await expect(page.getByTestId('hud-analyst-name')).toHaveText('Ana Clara');
    await expect(page.getByTestId('hud-character-role')).toHaveText('Analista SOC');
    await expect(page.getByTestId('museum-hud')).not.toContainText('Carla');
    await expect(page.getByTestId('hud-character-avatar')).toHaveAttribute(
      'src',
      'assets/characters/portrait-female.png'
    );

    // 4. Walk right toward Machine 1 and verify walk/idle & facing direction
    const nearM1 = await walkUntil(page, 'KeyD', (s) => s.nearbyExhibitId === 'machine-1', 10_000);
    expect(nearM1.characterId).toBe('female');
    expect(nearM1.playerTextureKey).toBe('player-visitor-female');
    expect(nearM1.facing).toBe('right');
    await page.waitForTimeout(150);
    expect((await getDebugState(page)).anim).toBe('idle');

    await page.screenshot({ path: 'tests/e2e/screenshots/08-hub-female-character.png' });

    // Walk left briefly to confirm horizontal flip works cleanly on female sprite
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(260);
    const walkingLeft = await getDebugState(page);
    await page.keyboard.up('KeyA');
    expect(walkingLeft.facing).toBe('left');
    expect(walkingLeft.anim).toBe('walk');

    // Verify Lobby Jump (Space) + Shift Dash movement feel
    const beforeDashX = (await getDebugState(page)).playerX;
    await page.keyboard.down('KeyD');
    await page.keyboard.press('Space');
    await page.waitForTimeout(120);
    const midJumpSnap = await getDebugState(page);
    expect(midJumpSnap.anim).toBe('jump');
    await page.keyboard.press('ShiftLeft');
    await page.waitForTimeout(80);
    await page.screenshot({ path: 'tests/e2e/screenshots/24-lobby-jump-dash.png' });
    await page.waitForTimeout(180);
    await page.keyboard.up('KeyD');
    const afterDashSnap = await getDebugState(page);
    expect(afterDashSnap.playerX).toBeGreaterThan(beforeDashX + 110);

    // 5. Verify Final Audit Report displays Ana Clara + Female portrait
    await page.getByTestId('hud-report-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeVisible();
    await expect(page.getByTestId('audit-character-avatar')).toHaveAttribute(
      'src',
      'assets/characters/portrait-female.png'
    );
    await expect(page.getByTestId('audit-character-role')).toHaveText('Analista SOC');
    await expect(page.getByTestId('era-complete-screen')).not.toContainText('Carla');
    await expect(page.getByTestId('era-complete-screen')).toContainText('Ana Clara');
    await page.screenshot({ path: 'tests/e2e/screenshots/09-audit-female-character.png' });
    await page.getByTestId('audit-back-hub-btn').click();
    await expect(page.getByTestId('era-complete-screen')).toBeHidden();

    // 6. Click HUD profile button to switch back to Male character + new name
    await page.getByTestId('hud-profile-btn').click();
    await expect(page.getByTestId('start-screen')).toBeVisible();
    await expect(femaleCard).toHaveAttribute('aria-checked', 'true');

    await maleCard.click();
    await expect(maleCard).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('player-name-input').fill('Luiz Gustavo');
    await startBtn.click();

    await expect(page.getByTestId('start-screen')).toBeHidden();
    await expect(page.getByTestId('hud-analyst-name')).toHaveText('Luiz Gustavo');
    await expect(page.getByTestId('hud-character-role')).toHaveText('Analista SOC');
    await expect(page.getByTestId('museum-hud')).not.toContainText('Roberto');
    await expect(page.getByTestId('hud-character-avatar')).toHaveAttribute(
      'src',
      'assets/characters/portrait-male.png'
    );

    const switchedBackSnap = await getDebugState(page);
    expect(switchedBackSnap.characterId).toBe('male');
    expect(switchedBackSnap.playerTextureKey).toBe('player-visitor');
    await expect(page.locator('canvas')).toHaveCount(1);

    // 7. Zero console/page errors & zero broken assets
    expect(consoleErrors, 'No console/page errors expected').toEqual([]);
    expect(failedResponses, 'No failed HTTP asset requests expected').toEqual([]);
  });
});
