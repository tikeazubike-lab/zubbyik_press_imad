import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Work showcase autoplay gate — acceptance tests for HO-085 §5 (AC1–AC6) and HO-087 §5 (AC7–AC9, downward scroll only).
 * Desktop only: the HO-051 deck autoplays at >=1200 px; tablet/mobile have no autoplay.
 *
 *   VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
 *     npx playwright test --config=tests/visual/config/visual.config.ts work-showcase-autoplay.spec.ts --project=desktop
 */

const counter = (page: Page) => page.evaluate(() => (document.querySelector('[data-jc-counter]')?.textContent || '').trim());
const blurInRan = (page: Page) => page.evaluate(() => document.querySelectorAll('#work .jc-char').length > 0);

async function clickNavAndArrive(page: Page, id: string) {
  await page.click(`.site-nav a[data-section-link="${id}"]`);
  for (let i = 0; i < 80; i++) {
    await page.waitForTimeout(50);
    const top = await page.evaluate((sid) => document.getElementById(sid)!.getBoundingClientRect().top, id);
    if (Math.abs(top - 100) < 3) break;
  }
  await page.waitForTimeout(200);
}

test.describe('HO-085 work showcase autoplay gate', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'autoplay exists only at >=1200 px');
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(500);
  });

  test('AC1 no autoplay while the deck is off screen', async ({ page }) => {
    await page.waitForTimeout(7000);
    expect(await counter(page)).toMatch(/^01 \//);
    expect(await blurInRan(page)).toBe(false);
  });

  test('AC2 arriving via the Work link is static', async ({ page }) => {
    await clickNavAndArrive(page, 'work');
    const atArrival = await counter(page);
    await page.waitForTimeout(7000);
    expect(await counter(page)).toBe(atArrival);
    expect(await blurInRan(page)).toBe(false);
  });

  test('AC3 a further scroll starts autoplay', async ({ page }) => {
    test.setTimeout(45_000);
    await clickNavAndArrive(page, 'work');
    const atArrival = await counter(page);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(6500);
    expect(await counter(page)).not.toBe(atArrival);
  });

  test('AC4 the Experience link does not show the Work blur-in', async ({ page }) => {
    await clickNavAndArrive(page, 'experience');
    await page.waitForTimeout(7000);
    expect(await counter(page)).toMatch(/^01 \//);
    expect(await blurInRan(page)).toBe(false);
  });

  test('AC5 autoplay stops when the deck leaves the screen', async ({ page }) => {
    test.setTimeout(60_000);
    await clickNavAndArrive(page, 'work');
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(6500); // running (AC3)
    await page.evaluate(() => window.scrollTo(0, document.getElementById('contact')!.offsetTop));
    await page.waitForTimeout(1200);
    const offScreen = await counter(page);
    await page.waitForTimeout(7000);
    expect(await counter(page)).toBe(offScreen);
  });

  test('AC6 dots still work after arrival', async ({ page }) => {
    await clickNavAndArrive(page, 'work');
    await page.click('[data-jc-dot="2"]');
    await page.waitForTimeout(400);
    expect(await counter(page)).toMatch(/^03 \//);
  });

  test('AC7 an upward wheel tick does not start autoplay', async ({ page }) => {
    test.setTimeout(45_000);
    await clickNavAndArrive(page, 'work');
    const atArrival = await counter(page);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(6500);
    expect(await counter(page)).toBe(atArrival);
  });

  test('AC8 ArrowUp does not start autoplay', async ({ page }) => {
    test.setTimeout(45_000);
    await clickNavAndArrive(page, 'work');
    const atArrival = await counter(page);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(6500);
    expect(await counter(page)).toBe(atArrival);
  });

  test('AC9 ArrowDown starts autoplay', async ({ page }) => {
    test.setTimeout(45_000);
    await clickNavAndArrive(page, 'work');
    const atArrival = await counter(page);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(6500);
    expect(await counter(page)).not.toBe(atArrival);
  });
});
