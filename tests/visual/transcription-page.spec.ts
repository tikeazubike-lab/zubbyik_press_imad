import { test, expect } from '@playwright/test';

/**
 * /transcription/ service page — acceptance tests for HO-089 §6 (AC8).
 *
 *   VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
 *     npx playwright test --config=tests/visual/config/visual.config.ts transcription-page.spec.ts
 */

test.describe('HO-089 transcription page', () => {
  test('AC8a loads cleanly with both offers and no sideways scroll', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const res = await page.goto('/transcription/', { waitUntil: 'load' });
    expect(res!.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('#transcription')).toContainText('Recording to Document');
    await expect(page.locator('#transcription')).toContainText('Story to Book Foundation');
    await expect(page.locator('#transcription')).toContainText('Price on quote');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('AC8b the quote link reaches a labelled contact form, with and without UTMs', async ({ page }) => {
    await page.goto('/transcription/', { waitUntil: 'load' });
    await expect(page.locator('[data-transcribe-quote]').first()).toHaveAttribute('href', /\/\?service=transcription#contact$/);

    await page.goto('/transcription/?utm_source=status&utm_campaign=tr001', { waitUntil: 'load' });
    const links = page.locator('[data-transcribe-quote]');
    for (let i = 0; i < (await links.count()); i++) {
      await expect(links.nth(i)).toHaveAttribute('href', /\/\?service=transcription&utm_source=status&utm_campaign=tr001#contact$/);
    }
    await links.first().click();
    await expect(page.locator('#contact-service-context')).toContainText('Enquiry about: Turn Your Recordings');
    await expect(page.locator('#source_campaign')).toHaveValue('tr001');
  });

  test('AC8c hostile UTM values never reach the markup', async ({ page }) => {
    await page.goto('/transcription/?utm_source=%22%3E%3Cscript%3Ex&utm_campaign[]=a', { waitUntil: 'load' });
    await expect(page.locator('[data-transcribe-quote]').first()).toHaveAttribute('href', /\/\?service=transcription&utm_source=scriptx#contact$/);
  });

  test('AC8d WhatsApp link is prefilled with TRANSCRIBE', async ({ page }) => {
    await page.goto('/transcription/', { waitUntil: 'load' });
    await expect(page.locator('[data-transcribe-whatsapp]').first()).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+\?text=TRANSCRIBE/);
  });

  test('AC8e the copy makes no claim we cannot support', async ({ page }) => {
    await page.goto('/transcription/', { waitUntil: 'load' });
    const text = await page.locator('#transcription').innerText();
    expect(text).not.toMatch(/100\s?%|flawless|certified transcript|no (outside|third-party) AI|Cecilia|\bPDF\b/i);
    expect(text).toMatch(/30 days/);
    expect(text).toMatch(/3.5 working days/);
  });
});
