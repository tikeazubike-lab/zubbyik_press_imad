---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-091 — Transcription offer implementation (HO-089), steps 1 and 2 of 4: lead tagging, service page
date: 2026-12-21
from: Claude Code (implementer)
to: Malachy
status: STEP 1 pushed (bd9d77c), not on production. STEP 2 DONE ON STAGING, not committed. Steps 3–4 not started
priority: HIGH
---

## 1. Step 1: lead tagging (HO-089 §4), theme 1.3.27

| File | Change |
|---|---|
| `assets/js/contact.js` | `transcription` added to `serviceMap`; `serviceAliases` maps the nine long offer-page slugs to the short ones; `tagProblemText()` puts `[Service: <slug>]` in front of `problem_text` for `/api/leads`, capped at 4000 characters |
| `inc/data-seeder.php` | Newly created offer pages link with the short slug. Existing pages are not touched |
| `functions.php`, `style.css` | 1.3.26 → 1.3.27 |
| `tests/visual/lead-tagging.spec.ts` | New: AC5a–c, AC6, AC9. All submissions intercepted, so no leads are created |

**Deviation from the first version of HO-089 §4:** the offer page links are resolved in `contact.js` instead of being
rewritten in the database. Reason: no production database write, and links already shared also work.

**Shared-caller check:** `contact.js` also drives the Discovery form. AC6 confirms it still sends one request, to
WordPress only, untagged. The WordPress email text is unchanged.

**Known limit:** the tag adds up to 33 characters. A tagged message close to 4000 characters loses its last few in `leads` and
Telegram; the WordPress email has the full text.

## 2. Verification (staging)

RED (1.3.26): AC5a, AC5c and AC9 failed; AC5b and AC6 passed (`3 failed, 2 passed (24.2s)`).

GREEN (1.3.27), `lead-tagging`, `front-page-nav` and `business-checkup` specs, desktop + mobile:

```
  5 skipped
  65 passed (4.6m)
# pass 34     (unit tests)
# fail 0
```

Not tested: a real lead through to Telegram, because that would create a real record and alert.

## 3. Location wording (Malachy's request, 2026-12-21; same theme version)

| File | Before | After |
|---|---|---|
| `template-parts/section-hero.php` | "Based in Manchester / Working everywhere" | "Freelancer: / Takes jobs from Every Location" |
| `inc/ai-chat-bot.php` (3 places) | "based in the UK" | freelancer who takes jobs from every location |

The chatbot lines were not named in the request; they were changed because they made the same claim. Past UK employers
are left as they are. Checked on staging at 1440, 1024 and 390 px: visible, no sideways scroll; "Manchester" no longer on
the homepage; the chatbot's "Who are you?" answer uses the new wording.

## 4. Step 2: `/transcription/` service page (HO-089 §6), theme 1.3.28

| File | Change |
|---|---|
| `template-transcription.php` | New. Static page, no JavaScript. `utm_source`/`utm_campaign` carried to the contact link, limited to `[A-Za-z0-9._-]`, 64 characters |
| `assets/css/transcription.css` | New, loaded on this page only |
| `functions.php`, `style.css` | Style loading; 1.3.27 → 1.3.28 |
| `inc/data-seeder.php` | `seed_transcription_page()`, idempotent by slug (run twice on staging: created ID 258, then "already exists") |
| `tests/visual/transcription-page.spec.ts` | New: AC8a–e |

RED before the build: `/transcription/` returned 404 (AC8a, AC8d run and failed). The first GREEN run failed AC8a and AC8e:
`header.php` already opens `<main>`, so the template nested a second one. Fixed in the template. `template-business-checkup.php`
has the same nesting; noted, not changed here. Final run: 5 passed on each of desktop, tablet and mobile.

Checked by eye at 1440 and 390 px and in the alternate colour theme. Nothing on the site links to the page yet; the carousel
card and the checkup link arrive in steps 3 and 4.

**Production:** pulling the code does not create the page, so it stays 404 until the page is created there. Do not create it
until the privacy page (HO-090) is approved and live.

## 5. Next

Step 3 (offers carousel), step 4 (Business Checkup).
