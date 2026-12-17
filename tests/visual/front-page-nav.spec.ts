import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Front-page navigation — acceptance tests for HO-083 §5 (AC1–AC7).
 *
 * Run against staging after a change, production after a deploy:
 *   VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
 *     npx playwright test --config=tests/visual/config/visual.config.ts front-page-nav.spec.ts --project=desktop
 *
 * The `mobile` project uses an iPhone UA, so wp_is_mobile() is true and GSAP is not enqueued:
 * that run exercises the no-GSAP path. AC1/AC2 need GSAP + CDP and run on desktop only.
 */

async function urlNow(page: Page) {
  return page.evaluate(() => location.pathname + location.search + location.hash);
}

async function activeLinks(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.site-nav a.active')].map((a) => (a.textContent || '').trim()),
  );
}

/** Scroll like a user (wheel on desktop, scrollBy on touch UA) and let scroll-driven code settle. */
async function userScroll(page: Page, dy: number) {
  const isMobile = await page.evaluate(() => typeof (window as any).gsap === 'undefined');
  if (isMobile) await page.evaluate((d) => window.scrollBy(0, d), dy);
  else await page.mouse.wheel(0, dy);
  await page.waitForTimeout(350);
}

async function scrollToTopByUser(page: Page) {
  for (let i = 0; i < 80 && (await page.evaluate(() => scrollY)) > 0; i++) await userScroll(page, -700);
  await page.waitForTimeout(600);
}

/** Scroll by user input until the section contains the viewport centre. */
async function scrollUntilCentred(page: Page, id: string) {
  for (let i = 0; i < 80; i++) {
    const inCentre = await page.evaluate((sid) => {
      const r = document.getElementById(sid)!.getBoundingClientRect();
      const c = innerHeight / 2;
      return r.top <= c && r.bottom > c;
    }, id);
    if (inCentre) break;
    await userScroll(page, 300);
  }
  await page.waitForTimeout(600);
}

async function openMenu(page: Page) {
  const toggle = page.locator('#mobile-menu-toggle');
  if (await toggle.isVisible()) await toggle.click();
}

test.describe('HO-083 front-page navigation', () => {
  test('AC1 mailto click does not tear down animations or hide content', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'GSAP is only enqueued for desktop UAs');
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.evaluate(() => (document.querySelector('a[href^="mailto:"]') as HTMLAnchorElement).click());
    await page.waitForTimeout(800);

    const state = await page.evaluate(() => ({
      triggers: (window as any).ScrollTrigger.getAll().length,
      pin: !!document.querySelector('.pin-spacer'),
    }));
    expect(state.triggers).toBeGreaterThan(0);
    expect(state.pin).toBe(true);

    const stuck: string[] = [];
    const max = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < max; y += 700) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(450);
      const hidden = await page.evaluate(() =>
        [...document.querySelectorAll('.reveal, .experience-item, .experience-node, .service-item, .featured-service')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            // only elements well inside the viewport: the reveal starts at 88 %
            return r.top < innerHeight * 0.6 && r.bottom > 0 && parseFloat(getComputedStyle(e).opacity) < 0.1;
          })
          .map((e) => (e.closest('section')?.id || '?') + ':' + (e as HTMLElement).className.split(' ')[0]),
      );
      hidden.forEach((h) => stuck.includes(h) || stuck.push(h));
    }
    expect(stuck).toEqual([]);
  });

  for (const id of ['work', 'experience', 'contact']) {
    test(`AC2 cold slow landing on /#${id} ends at the section`, async ({ page, context }, info) => {
      test.skip(info.project.name !== 'desktop', 'CDP throttling + GSAP path');
      test.setTimeout(60_000);
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8,
      });
      await page.goto('/#' + id, { waitUntil: 'commit' });
      await page.waitForTimeout(9000);
      const top = await page.evaluate((sid) => document.getElementById(sid)!.getBoundingClientRect().top, id);
      expect(Math.abs(top - 100)).toBeLessThanOrEqual(20);
    });
  }

  test('AC3 back at the top: no hash, no active link', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    await openMenu(page);
    await page.click('.site-nav a[data-section-link="contact"]');
    await page.waitForTimeout(3500);
    expect(await urlNow(page)).toBe('/#contact');
    await scrollToTopByUser(page);
    expect(await urlNow(page)).toBe('/');
    expect(await activeLinks(page)).toEqual([]);
  });

  test('AC4 hash and active link follow the scroll', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    for (const [id, label] of [['work', 'Work'], ['experience', 'Experience']] as const) {
      await scrollUntilCentred(page, id);
      expect(await urlNow(page), `at ${id}`).toBe('/#' + id);
      expect(await activeLinks(page), `active at ${id}`).toEqual([label]);
    }
    await scrollUntilCentred(page, 'testimonials');
    expect(await urlNow(page), 'in testimonials').toBe('/');
    expect(await activeLinks(page), 'active in testimonials').toEqual([]);
    await scrollUntilCentred(page, 'contact');
    expect(await urlNow(page), 'at contact').toBe('/#contact');
    expect(await activeLinks(page), 'active at contact').toEqual(['Contact']);
  });

  test('AC5 query string survives and the service pre-fill still works', async ({ page }) => {
    await page.goto('/?service=fix-spam#contact', { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await expect(page.locator('#contact-service-context')).toBeVisible();
    await scrollToTopByUser(page);
    expect(await urlNow(page)).toBe('/?service=fix-spam');
  });

  test('AC6 a non-front page keeps its own hash', async ({ page }) => {
    await page.goto('/blog/#keep-this-hash', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await userScroll(page, 600);
    await userScroll(page, -600);
    expect(await page.evaluate(() => location.hash)).toBe('#keep-this-hash');
  });

  test('AC7 a nav click adds exactly one history entry', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    const before = await page.evaluate(() => history.length);
    await openMenu(page);
    await page.click('.site-nav a[data-section-link="work"]');
    await page.waitForTimeout(3500);
    expect(await page.evaluate(() => history.length)).toBe(before + 1);
    await page.goBack();
    await page.waitForTimeout(800);
    expect(await urlNow(page)).toBe('/');
  });
});
