import { expect, Page, test } from '@playwright/test';

interface GallerySnapshot {
  readonly playerX: number;
  readonly speedMultiplier: number;
  readonly inputLocked: boolean;
  readonly elapsedSec: number;
}

interface ArenaSnapshot {
  readonly playerX: number;
  readonly speedMultiplier: number;
  readonly timeRemainingSec: number;
  readonly baseDurationSec: number;
}

async function getGallerySnapshot(page: Page): Promise<GallerySnapshot> {
  const snapshot = await page.evaluate(() =>
    (window as unknown as { __CYBER_ERA_DEBUG__?: () => GallerySnapshot }).__CYBER_ERA_DEBUG__?.()
  );
  expect(snapshot).toBeDefined();
  return snapshot!;
}

async function getArenaSnapshot(page: Page): Promise<ArenaSnapshot> {
  const snapshot = await page.evaluate(() =>
    (window as unknown as { __CYBER_ERA_ARENA_DEBUG__?: () => ArenaSnapshot })
      .__CYBER_ERA_ARENA_DEBUG__?.()
  );
  expect(snapshot).toBeDefined();
  return snapshot!;
}

async function walkFor(page: Page, key: 'KeyA' | 'KeyD', durationMs: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(durationMs);
  await page.keyboard.up(key);
}

async function captureWhileRunning(page: Page, path: string): Promise<void> {
  await page.keyboard.down('KeyD');
  try {
    await page.waitForTimeout(300);
    await page.screenshot({ path });
  } finally {
    await page.keyboard.up('KeyD');
  }
}

test('Overclock acelera o personagem e Sincronia NTP aumenta o tempo na arena', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().includes('/assets/')) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.route('http://localhost:8080/api/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"id":"skill-e2e"}' });
  });

  await page.goto('/');
  await page.getByTestId('player-name-input').fill('Teste Habilidades');
  await page.getByTestId('start-freemode-checkbox').check();
  await page.getByTestId('start-journey-btn').click();
  await expect(page.getByTestId('museum-hud')).toBeVisible();
  await expect.poll(async () => (await getGallerySnapshot(page)).inputLocked).toBe(false);

  const galleryBefore = await getGallerySnapshot(page);
  expect(galleryBefore.speedMultiplier).toBe(1);
  await walkFor(page, 'KeyD', 700);
  const galleryAfter = await getGallerySnapshot(page);
  const baseGalleryElapsed = galleryAfter.elapsedSec - galleryBefore.elapsedSec;
  expect(baseGalleryElapsed).toBeGreaterThan(0.15);
  const baseGallerySpeed = (galleryAfter.playerX - galleryBefore.playerX) / baseGalleryElapsed;
  expect(baseGallerySpeed).toBeGreaterThan(230);

  const launchMemoryIo = async () => {
    await page.getByTestId('hud-machine-pill-2').click();
    await expect(page.getByTestId('prototype-option-m2-memory-io')).toBeVisible();
    await page.getByTestId('launch-arena-btn').click();
    await expect(page.getByTestId('arena-pause-btn')).toBeVisible();
    await expect.poll(async () =>
      page.evaluate(() => Boolean((window as unknown as { __CYBER_ERA_ARENA_DEBUG__?: unknown }).__CYBER_ERA_ARENA_DEBUG__))
    ).toBe(true);
  };

  await launchMemoryIo();
  const arenaBefore = await getArenaSnapshot(page);
  expect(arenaBefore.baseDurationSec).toBe(60);
  expect(arenaBefore.speedMultiplier).toBe(1);
  expect(arenaBefore.timeRemainingSec).toBeGreaterThan(58);
  await walkFor(page, 'KeyD', 600);
  const arenaAfter = await getArenaSnapshot(page);
  const baseArenaElapsed = arenaBefore.timeRemainingSec - arenaAfter.timeRemainingSec;
  expect(baseArenaElapsed).toBeGreaterThan(0.15);
  const baseArenaSpeed = (arenaAfter.playerX - arenaBefore.playerX) / baseArenaElapsed;
  expect(baseArenaSpeed).toBeGreaterThan(250);

  await page.getByTestId('arena-pause-btn').click();
  await page.getByTestId('pause-request-exit-btn').click();
  await page.getByTestId('pause-confirm-exit-btn').click();
  await expect(page.getByTestId('museum-hud')).toBeVisible();

  await page.getByTestId('lobby-shop-btn').click();
  await page.getByTestId('skill-buy-chrono-overclock').click();
  await page.getByTestId('skill-buy-chrono-dilation').click();
  await expect(page.getByTestId('skill-active-chrono-overclock')).toBeVisible();
  await expect(page.getByTestId('skill-active-chrono-dilation')).toBeVisible();
  await page.getByTestId('skill-lab-close-btn').click();

  const galleryBoosted = await getGallerySnapshot(page);
  expect(galleryBoosted.speedMultiplier).toBe(1.16);
  await walkFor(page, 'KeyA', 700);
  const galleryBoostedAfter = await getGallerySnapshot(page);
  const boostedGalleryElapsed = galleryBoostedAfter.elapsedSec - galleryBoosted.elapsedSec;
  expect(boostedGalleryElapsed).toBeGreaterThan(0.15);
  const boostedGallerySpeed = (galleryBoosted.playerX - galleryBoostedAfter.playerX) / boostedGalleryElapsed;
  expect(boostedGallerySpeed).toBeGreaterThan(baseGallerySpeed * 1.08);
  await captureWhileRunning(page, 'test-results/skill-effects-lobby.png');

  await launchMemoryIo();
  await expect(page.getByTestId('arena-skill-overclock')).toContainText('+16% VEL');
  await expect(page.getByTestId('arena-skill-dilation')).toContainText('+8s');
  const arenaBoosted = await getArenaSnapshot(page);
  expect(arenaBoosted.speedMultiplier).toBe(1.16);
  expect(arenaBoosted.timeRemainingSec).toBeGreaterThan(66);
  await walkFor(page, 'KeyD', 600);
  const arenaBoostedAfter = await getArenaSnapshot(page);
  const boostedArenaElapsed = arenaBoosted.timeRemainingSec - arenaBoostedAfter.timeRemainingSec;
  expect(boostedArenaElapsed).toBeGreaterThan(0.15);
  const boostedArenaSpeed = (arenaBoostedAfter.playerX - arenaBoosted.playerX) / boostedArenaElapsed;
  expect(boostedArenaSpeed).toBeGreaterThan(baseArenaSpeed * 1.08);
  await captureWhileRunning(page, 'test-results/skill-effects.png');

  await page.getByTestId('arena-restart-btn').click();
  await expect(page.locator('canvas')).toHaveCount(1);
  expect((await getArenaSnapshot(page)).timeRemainingSec).toBeGreaterThan(66);
  await expect(page.getByTestId('arena-skill-overclock')).toBeVisible();
  await expect(page.getByTestId('arena-skill-dilation')).toBeVisible();
  expect(errors).toEqual([]);
});
