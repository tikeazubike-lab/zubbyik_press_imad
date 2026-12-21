import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Lead tagging — acceptance tests for HO-089 §4 (AC5, AC6, AC9).
 * Every submission is intercepted: no lead, email or Telegram alert is ever created.
 *
 *   VISUAL_BASE_URL=https://imadconsult.zubbystudio.site \
 *     npx playwright test --config=tests/visual/config/visual.config.ts lead-tagging.spec.ts --project=desktop
 */

const OFFER_PAGES: Record<string, string> = {
  'fix-business-emails-going-to-spam': 'fix-spam',
  'audit-and-report-on-your-business-email-security-and-deliverability': 'email-audit',
  'lock-down-your-domain-and-dns-against-spoofing-hijacking-and-email-fraud': 'domain-security',
  'provide-ongoing-email-and-dns-health-monitoring-for-your-business': 'email-monitoring',
  'set-up-microsoft-365-business-email-with-your-custom-domain': 'm365-setup',
  'migrate-business-email-to-microsoft-365-google-workspace': 'migrate-email',
  'migrate-your-website-and-business-email-to-a-new-host': 'migrate-website-email',
  'migrate-and-rebuild-a-wordpress-site-onto-a-modern-stack-for-ai-chatbot-integration': 'wp-rebuild',
  'assess-your-wordpress-site-for-ai-chatbot-integration': 'wp-chatbot-assessment',
};

type Captured = { lead: any[]; ajax: URLSearchParams[] };

async function intercept(page: Page): Promise<Captured> {
  const got: Captured = { lead: [], ajax: [] };
  await page.route('**/api/leads', async (route) => {
    if (route.request().method() === 'POST') got.lead.push(route.request().postDataJSON());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      body: '{"ok":true}',
    });
  });
  await page.route('**/admin-ajax.php', async (route) => {
    got.ajax.push(new URLSearchParams(route.request().postData() || ''));
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true,"data":{"message":"ok"}}' });
  });
  return got;
}

async function submitContact(page: Page, message: string) {
  await page.fill('#malachy_name', 'Test Person');
  await page.fill('#malachy_email', 'test@example.com');
  await page.fill('#malachy_message', message);
  await page.locator('#contact-form').evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(page.locator('#contact-status')).toContainText('Thanks');
}

test.describe('HO-089 lead tagging', () => {
  test('AC5a transcription enquiry is labelled and tagged', async ({ page }) => {
    const got = await intercept(page);
    await page.goto('/?service=transcription&utm_source=whatsapp&utm_campaign=wa-direct#contact', { waitUntil: 'load' });
    await expect(page.locator('#contact-service-context')).toContainText('Enquiry about: Turn Your Recordings');
    await submitContact(page, 'I have a one hour sermon.');
    expect(got.lead).toHaveLength(1);
    expect(got.lead[0].problem_text).toBe('[Service: transcription]\nI have a one hour sermon.');
    expect(got.lead[0].source_campaign).toBe('wa-direct');
    expect(got.ajax[0].get('malachy_service')).toBe('transcription');
    expect(got.ajax[0].get('malachy_message')).toBe('I have a one hour sermon.');
  });

  test('AC5b no service or an unknown one: no tag', async ({ page }) => {
    const got = await intercept(page);
    await page.goto('/?service=<b>nope</b>#contact', { waitUntil: 'load' });
    await expect(page.locator('#contact-service-context')).toBeHidden();
    await submitContact(page, 'Just a question.');
    expect(got.lead[0].problem_text).toBe('Just a question.');
  });

  test('AC5c a 4000-character message still fits the API limit', async ({ page }) => {
    const got = await intercept(page);
    await page.goto('/?service=fix-spam#contact', { waitUntil: 'load' });
    await submitContact(page, 'x'.repeat(4000));
    expect(got.lead[0].problem_text.startsWith('[Service: fix-spam]\n')).toBe(true);
    expect(got.lead[0].problem_text.length).toBe(4000);
    expect(got.ajax[0].get('malachy_message')!.length).toBe(4000);
  });

  test('AC6 the Discovery form still posts to WordPress only, untagged', async ({ page }) => {
    const got = await intercept(page);
    await page.goto('/?service=transcription', { waitUntil: 'load' });
    test.skip((await page.locator('#discovery-form').count()) === 0, 'Discovery form is not on this page');
    await page.locator('#discovery-form').evaluate((f: HTMLFormElement) => {
      f.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]), textarea').forEach((i) => {
        if (i.required) i.value = i.type === 'email' ? 'test@example.com' : 'Test value';
      });
      f.requestSubmit();
    });
    await expect.poll(() => got.ajax.length).toBe(1);
    expect(got.lead).toHaveLength(0);
    expect(got.ajax[0].toString()).not.toContain('Service%3A');
  });

  test('AC9 every offer page link reaches a labelled form', async ({ page }) => {
    test.setTimeout(120_000);
    for (const [pageSlug, slug] of Object.entries(OFFER_PAGES)) {
      await page.goto(`/${pageSlug}/`, { waitUntil: 'domcontentloaded' });
      const href = await page.locator('a[href*="service="]').first().getAttribute('href');
      const url = new URL(href!);
      await page.goto(`${url.pathname}${url.search}`, { waitUntil: 'load' });
      await expect(page.locator('#contact-service-context'), pageSlug).toContainText('Enquiry about:');
      await expect(page.locator('#malachy_service'), pageSlug).toHaveValue(slug);
    }
  });
});
