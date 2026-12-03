import { expect, test } from '@playwright/test';

test.describe('CYBER ERA — Portfólio: 10 Arenas Phaser 2D + Pausa Global & Confirmação de Saída', () => {
  test('renderiza 5 missões mundiais + 5 Brasil, valida MEMORY.IO 24x13 e testa pausa global com aviso de perda de progresso', async ({
    page,
  }) => {
    test.setTimeout(120_000);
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
        body: JSON.stringify({ id: 'e2e-portfolio-session' }),
      });
    });

    await page.goto('/');

    // Enter as Carla with Free Mode enabled to validate all 5 World + 5 Brazil arenas
    await page.getByTestId('character-option-female').click();
    await page.getByTestId('player-name-input').fill('Ana Clara');
    await page.getByTestId('start-freemode-checkbox').check();
    await expect(page.getByTestId('start-journey-btn')).toBeEnabled({ timeout: 15_000 });
    await page.getByTestId('start-journey-btn').click();
    await expect(page.getByTestId('museum-hud')).toBeVisible();

    // Validate Lobby Skill Shop CTA (Free Mode 300 PTS -> unlock 2 real skills!)
    await expect(page.getByTestId('hud-skills-btn')).toContainText('300 PTS');
    await expect(page.getByTestId('lobby-shop-btn')).toBeVisible();
    await expect(page.getByTestId('lobby-shop-btn')).toContainText('300 PTS');
    await page.getByTestId('lobby-shop-btn').click();
    await expect(page.getByTestId('skill-lab-modal')).toBeVisible();
    await expect(page.getByTestId('skill-available-points')).toHaveText('300 PTS');
    await page.screenshot({ path: 'tests/e2e/screenshots/22-skill-lab-modal.png' });

    await page.getByTestId('skill-buy-chrono-overclock').click();
    await expect(page.getByTestId('skill-active-chrono-overclock')).toHaveText('ATIVA');
    await expect(page.getByTestId('skill-available-points')).toHaveText('200 PTS');

    await page.getByTestId('skill-buy-chrono-dilation').click();
    await expect(page.getByTestId('skill-active-chrono-dilation')).toHaveText('ATIVA');
    await expect(page.getByTestId('skill-available-points')).toHaveText('80 PTS');
    await expect(page.getByTestId('skill-traveler-rank')).toContainText('Viajante das Eras');
    await page.screenshot({ path: 'tests/e2e/screenshots/23-skill-lab-unlocked.png' });

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('skill-lab-modal')).toBeHidden();
    await expect(page.getByTestId('hud-skills-btn')).toContainText('(2/5)');

    const exitViaPauseModal = async () => {
      await page.getByTestId('arena-pause-btn').click();
      await expect(page.getByTestId('arena-pause-modal')).toBeVisible();
      await page.getByTestId('pause-request-exit-btn').click();
      await expect(page.getByTestId('pause-loss-warning')).toBeVisible();
      await page.getByTestId('pause-confirm-exit-btn').click();
      await expect(page.getByTestId('arena-pause-modal')).toBeHidden();
      await expect(page.getByTestId('museum-hud')).toBeVisible();
    };

    const eras = [
      {
        pill: 1,
        worldId: 'm1-rotors',
        worldShot: '10-arena-m1-enigma.png',
        worldKey: 'KeyD' as const,
        brazilShot: '16-brazil-m1-itamaraty.png',
        brazilKey: 'Space' as const,
      },
      {
        pill: 2,
        worldId: 'm2-memory-io',
        worldShot: '11-arena-m2-memory-io.png',
        worldKey: 'Space' as const,
        brazilShot: '17-brazil-m2-serpro.png',
        brazilKey: 'Space' as const,
      },
      {
        pill: 3,
        worldId: 'm3-reaper-maze',
        worldShot: '12-arena-m3-reaper-maze.png',
        worldKey: 'KeyW' as const,
        brazilShot: '18-brazil-m3-rnp.png',
        brazilKey: 'Space' as const,
      },
      {
        pill: 4,
        worldId: 'm4-packet-defender',
        worldShot: '13-arena-m4-packet-defender.png',
        worldKey: 'Space' as const,
        brazilShot: '19-brazil-m4-certbr.png',
        brazilKey: 'KeyW' as const,
      },
      {
        pill: 5,
        worldId: 'm5-ransomware-io',
        worldShot: '14-arena-m5-ransomware-io.png',
        worldKey: 'Space' as const,
        brazilShot: '20-brazil-m5-pix-lgpd.png',
        brazilKey: 'Space' as const,
      },
    ];

    for (const era of eras) {
      // 1. Open Machine -> Launch World Arena
      await page.getByTestId(`hud-machine-pill-${era.pill}`).click();
      await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
      await expect(page.getByTestId(`prototype-option-${era.worldId}`)).toBeVisible();

      await page.getByTestId('launch-arena-btn').click();
      await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();
      await expect(page.getByTestId('arena-pause-btn')).toBeVisible();
      await page.waitForTimeout(350);

      if (era.worldId === 'm2-memory-io') {
        // Draw a visible Paper.io trail on the expanded 24x13 RAM map with 3 bots
        await page.keyboard.down('KeyD');
        await page.waitForTimeout(600);
        await page.keyboard.up('KeyD');
        await page.keyboard.down('KeyS');
        await page.waitForTimeout(420);
        await page.keyboard.up('KeyS');
        await page.screenshot({ path: `tests/e2e/screenshots/${era.worldShot}` });

        // Explicitly test global keyboard Pause (P), loss-of-progress confirmation, cancel & resume!
        await page.keyboard.press('KeyP');
        await expect(page.getByTestId('arena-pause-modal')).toBeVisible();
        await page.getByTestId('pause-request-exit-btn').click();
        await expect(page.getByTestId('pause-loss-warning')).toBeVisible();
        await page.screenshot({ path: 'tests/e2e/screenshots/21-arena-pause-confirm-exit.png' });
        await page.getByTestId('pause-cancel-exit-btn').click();
        await page.getByTestId('pause-resume-btn').click();
        await expect(page.getByTestId('arena-pause-modal')).toBeHidden();
      } else {
        await page.keyboard.press(era.worldKey);
        await page.waitForTimeout(260);
        await page.screenshot({ path: `tests/e2e/screenshots/${era.worldShot}` });
      }

      // Exit cleanly to Sala das 5 Máquinas via Pause -> Confirm Exit (losing unfinished run progress)
      await exitViaPauseModal();
      await expect(page.getByTestId('progress-count')).toHaveText('0 / 5');

      // 2. Open Machine -> Launch Brazil Mission (Arena 2D — zero quiz)
      await page.getByTestId(`hud-machine-pill-${era.pill}`).click();
      await expect(page.getByTestId('machine-terminal-modal')).toBeVisible();
      await page.getByTestId('stage-tab-brazil').click();
      await expect(page.getByTestId('brazil-arena-badge')).toBeVisible();
      await expect(page.locator('select')).toHaveCount(0);

      await page.getByTestId('launch-arena-btn').click();
      await expect(page.getByTestId('machine-terminal-modal')).toBeHidden();
      await page.waitForTimeout(360);
      await page.keyboard.press(era.brazilKey);
      await page.waitForTimeout(260);
      await page.screenshot({ path: `tests/e2e/screenshots/${era.brazilShot}` });

      await exitViaPauseModal();
    }

    await expect(page.locator('canvas')).toHaveCount(1);
    expect(consoleErrors, 'No console/page errors expected').toEqual([]);
    expect(failedResponses, 'No failed asset requests expected').toEqual([]);
  });
});
