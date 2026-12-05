import { expect, test } from '@playwright/test';

test('MEMORY.IO mantém a arena estável ao traçar, usar o pulso e reiniciar', async ({ page }) => {
  test.setTimeout(60_000);
  const browserErrors: string[] = [];
  const failedAssets: string[] = [];

  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().includes('/assets/')) {
      failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.route('http://localhost:8080/api/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'e2e-memory-session' }),
    });
  });

  await page.goto('/');
  await page.getByTestId('player-name-input').fill('Teste Memory');
  await page.getByTestId('start-freemode-checkbox').check();
  await page.getByTestId('start-journey-btn').click();
  await expect(page.getByTestId('museum-hud')).toBeVisible();

  const launchMemoryIo = async () => {
    await page.getByTestId('hud-machine-pill-2').click();
    await expect(page.getByTestId('prototype-option-m2-memory-io')).toBeVisible();
    await page.getByTestId('launch-arena-btn').click();
    await expect(page.getByTestId('arena-pause-btn')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
  };

  await launchMemoryIo();
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/memory-io-balanced.png' });
  await expect(page.getByTestId('arena-pause-btn')).toBeVisible();

  await page.getByTestId('arena-pause-btn').click();
  await page.getByTestId('pause-request-exit-btn').click();
  await page.getByTestId('pause-confirm-exit-btn').click();
  await expect(page.getByTestId('museum-hud')).toBeVisible();
  await launchMemoryIo();

  expect(browserErrors).toEqual([]);
  expect(failedAssets).toEqual([]);
});
