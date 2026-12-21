---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-089 — Transcription offer on the website (offers carousel, checkup route, lead tagging, service page) specification
date: 2026-12-21
from: Claude Code (coordinator)
to: Claude Code (implementer, HO-091) / Malachy (OPEN §9)
status: SPECIFICATION — awaiting Malachy's go-ahead; no code written
priority: HIGH
---

Labels: **CONFIRMED**, **RULING** (Malachy, 2026-12-21), **DECISION** (mine, reversible), **OPEN**, **OUT OF SCOPE**.
Source: `HO_transcription_wordpress_whatsapp_idea.md`. Where that document and this repo disagree, the repo wins (RULING).

## 1. Rulings (D1–D8)

| ID | Ruling |
|---|---|
| D1 | `#offers` becomes a carousel in its **current positions**: large card on the left, list on the right. The highlight in the list steps down as the card changes. One offer per group + Transcription. Same movement rule as Work. The Business Checkup routes to Transcription: a new answer in the last question **and** a small link on every result. |
| D2 | Lead tagging is part of the Transcription workflow (§4). |
| D3 | Malachy logs WhatsApp enquiries through the site form, `source_campaign=wa-direct`. |
| D4 | Direct links with UTMs. `/r/{source}` unchanged. |
| D5 | CPU/memory cap and run overnight only. |
| D6 | "Recording to Document" and "Story to Book Foundation" on one card, one slug: `transcription`. |
| D7 | Time each stage on the next 2–3 jobs. Card says "Price on quote". |
| D8 | 3–5 working days (changed from 5–10 by Malachy, 2026-12-21); client audio deleted 30 days after delivery. |

## 2. Baseline — CONFIRMED (repo + production, 2026-12-21)

- `section-offers.php` holds 9 offers in 3 groups in a PHP array and renders 4 (first highlighted + next 3). Each
  group has exactly one `highlight => true`: `fix-spam`, `m365-setup`, `wp-rebuild`.
- `contact.js` ignores any `?service=` slug outside `serviceMap` (9 slugs). A known slug reaches only the WordPress
  email. The payload to `/api/leads` has no service, so `leads` and Telegram never show it.
- `contact.js` also handles the Discovery form, which posts to WordPress only, not to `/api/leads`.
- `source_campaign` is filled only when **both** `utm_source` and `utm_campaign` are in the URL.
- The idempotency key is created once per page load: a second enquiry sent without a reload is dropped as a duplicate.
- Checkup Q8 (`priority`) is optional and unscored; its option `slug` drives `recommendedSlug` and the CTA. Unit tests
  pin `SERVICE_SLUGS.length` to 9.
- `/transcription/` returns 404 (free).
- **Existing bug:** the seeded offer pages' "Get started" links use the page slug
  (`/?service=fix-business-emails-going-to-spam#contact`), which is not in `serviceMap`, so the service is lost.
- **`/privacy-policy/` returns 404 on production** (draft on staging).

## 3. Offers carousel

- **Cards, in order:** `fix-spam`, `m365-setup`, `wp-rebuild`, `transcription`. The other six offers keep their pages
  but leave the homepage list: of today's four, `email-audit`, `domain-security` and `email-monitoring` drop off.
- **Desktop (≥1200 px):** left card and right list as today. The list shows all four; the current one is highlighted
  (`aria-current="true"`). Each step moves the highlight down one row and changes the card; after the last, back to first.
- **Movement:** HO-085/HO-087 rule. Still on arrival; arms on downward scroll input while in view; stops off screen;
  pauses on hover/focus; no auto-movement with reduced motion. 5 s per card (DECISION).
- **Click:** a list row shows that card. The card carries the CTA and a "Read more" link to the offer page.
- **Below 1200 px (DECISION):** no auto-movement. Tablet: same layout, tap a row. Phone: swipeable row of cards.
- **Card height is constant** across the four cards, so the sections below never shift (protects HO-083 hash landing).
- **No JavaScript:** first card visible, list rows are plain links to the offer pages.
- **CTAs:** unchanged for existing offers (`wp-rebuild` keeps the booking link). Transcription: "Get a quote" to
  `/?service=transcription#contact`, price line "Price on quote".
- **Script (DECISION):** new vanilla `assets/js/animations/offers-carousel.js`, loaded on all devices like `projects.js`.
  The gate logic is copied, not extracted, so the verified Work carousel is not touched. `offers.js` (scroll reveal)
  must still find its elements.

## 4. Lead tagging (`contact.js`, main contact form only)

- Add `'transcription': 'Turn Your Recordings Into Written Documents'` to `serviceMap`.
- When a known service is set, prefix the API payload: `problem_text = "[Service: <slug>]\n" + message`. This applies to
  **all** service slugs, so existing offers also become visible in `leads` and Telegram. The slug is used, not the
  title, because `notify.py` sends Telegram HTML unescaped and titles contain `&`.
- Cut the message so the total stays within the API's 4000-character limit. The WordPress email is unchanged.
- No change to `LeadIn`, the schema, `/r` or the Discovery form.
- Offer pages' "Get started" links: `contact.js` also accepts the nine long page slugs and maps each to its short slug.
  AMENDED 2026-12-21 (was: rewrite the links in the database). No production database write, saved page content is
  untouched, and links already shared start working. The seeder writes the short slug for newly created pages.

## 5. Business Checkup

- New Q8 option: value `recordings`, label "I have recordings I need turned into written documents", 0 points, slug
  `transcription`. Add matching `SERVICE_SLUGS`, `SERVICE_OFFERS` and `NEXT_ACTIONS` entries.
- Every result page gets a small link: "Have recordings you need in writing? See the transcription service", to
  `/transcription/`, carrying any `utm_source`/`utm_campaign`. Hidden when Transcription is already the recommendation.
- Amends HO-063 §5 and §8 (9 slugs → 10). Scores, bands and the computed priority must not change.

## 6. Service page `/transcription/`

- `template-transcription.php` + a seeder entry (idempotent, same pattern as Business Checkup). No new menu item.
- Sections: hero, the two offers, how it works (4 steps), why us, FAQ, CTAs (contact form, WhatsApp prefilled "TRANSCRIBE").
- Copy limits: "human-checked", never "100% accurate" or "certified"; English only; "West African English (tested)";
  3–5 working days; audio deleted 30 days after delivery; price on quote; the client must own the recording or have
  permission. Formats listed: Word, TXT, SRT. No mention of the first client.
- CTAs carry UTMs through to the contact form.

## 7. Acceptance tests

| ID | Check |
|---|---|
| AC1 | Four cards in the §3 order; card on the left, list on the right at 1440 px |
| AC2 | Arrive by link, wait 7 s: card unchanged. Wheel up: unchanged. Wheel down, 6.5 s: next card, and its row is the only one highlighted |
| AC3 | Off screen: no change. Reduced motion: never moves by itself. Row click shows that card |
| AC4 | Section height is the same for all four cards; HO-083 and HO-085/087 specs still pass |
| AC5 | `?service=transcription` shows "Enquiry about"; the intercepted API payload starts `[Service: transcription]`; no service means no prefix; a 4000-character message still fits |
| AC6 | Discovery form request is unchanged (shared-caller rule) |
| AC7 | Checkup: `recordings` gives a CTA with `service=transcription`; scores identical with and without it; the small link shows on other results |
| AC8 | `/transcription/` returns 200, no console errors, no sideways scroll at 390 px; UTMs reach the contact link |
| AC9 | Following "Get started" on each of the nine offer pages shows "Enquiry about" on the contact form |

Form tests intercept requests, so no test leads are created.

## 8. Delivery order

Each step: RED, fix, GREEN on staging, theme version bump.

1. Lead tagging and offer page links (§4).
2. Service page (§6).
3. Offers carousel (§3).
4. Checkup (§5).

Production needs Malachy's go-ahead, the InMotion pull, the Cloudflare purge, and a production run of the seeder for the
new page. Record: HO-091.

## 9. Malachy's answers (2026-12-21) and what is still OPEN

1. **Privacy page (blocks production launch of §6).** RULING: draft it. Draft: HO-090. OPEN: Malachy's approval and the
   items in HO-090 §3. The §6 copy may say the **audio** is transcribed on our own server; it must not say "no outside AI",
   because Claude may be used on the transcript text.
2. **WhatsApp leads without an email address.** RULING (for now): Malachy enters his own email and puts the client's number
   on the first line of the message.
   Logging link: `/?service=transcription&utm_source=whatsapp&utm_campaign=wa-direct#contact`. Reload between leads.

## 10. Out of scope

`imad-automation`, the schema, `/r`, n8n, WhatsApp automation, an upload endpoint, the transcription kit caps (D5, separate
repo), blog posts, Status posts. Noted, not fixed: `notify.py` sends unescaped HTML, so a `<` in a message can make the
Telegram alert fail.
