---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-091 — Transcription offer implementation (HO-089), step 1 of 4: lead tagging
date: 2026-12-21
from: Claude Code (implementer)
to: Malachy
status: STEP 1 DONE ON STAGING — not committed, not pushed, not on production. Steps 2–4 not started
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

## 4. Next

Step 2 (service page), step 3 (offers carousel), step 4 (Business Checkup).
