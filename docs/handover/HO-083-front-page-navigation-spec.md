---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-083 — Front-page navigation fix specification (URL hash sync, active link, hash landing, mailto teardown)
date: 2026-12-17
from: Claude Code (coordinator)
to: Claude Code (implementer, HO-084) / Malachy (OPEN items §7)
status: SPECIFICATION — approved for implementation by Malachy 2026-12-17 ("Write the spec and then go ahead and edit AnimationManager.js and navigation.js")
priority: HIGH
---

Labels: **CONFIRMED** (reproduced on production with raw output), **DECISION** (chosen, reversible),
**OPEN** (needs Malachy), **OUT OF SCOPE** (recorded, not touched).

## 1. Problem as reported (Malachy, 2026-12-16)

> "When i scroll back to the top section, the path e.g #work, #experience or #contact remains the same and
> sometimes even the section i scroll to from the page i landed from clicking the menu link misses some of its content."

## 2. Evidence (production `imadconsulting.co.uk`, theme 1.3.23, Playwright 1.62.1 / Chromium)

Scripts and screenshots: `/tmp/claude-1000/s/329901104157/scratchpad/nav-inspect/` (session scratchpad, not durable).

### B1 — a `mailto:` click destroys every ScrollTrigger and leaves content invisible — CONFIRMED

`AnimationManager.js:30` → `window.addEventListener('beforeunload', () => this.destroy())`. Clicking a `mailto:` link
fires `beforeunload` but the page stays. `destroy()` kills all ScrollTriggers; every `gsap.from(… opacity:0 …, scrollTrigger:{once:true})`
tween that had not fired yet stays at opacity 0 forever, and the Testimonials pin spacer is removed.

```
before mailto click: [ 15, 'pin-spacer present', 12145 ]     <- [ScrollTriggers, pin, contact offsetTop]
after  mailto click: [ 0, 'no pin-spacer', 8545 ]
stuck invisible after mailto click: [ 'about:section-label', 'about:intro-content', 'offers:featured-service',
  'offers:service-item', 'skills:section-label', 'skills:stack-heading', 'skills:stack-group',
  'experience:experience-item', 'experience:experience-node', 'blog:section-label', 'blog:journal-heading',
  'blog:journal-feature', 'blog:journal-note', 'contact:section-label', 'contact:contact-heading', 'contact:contact-form' ]
```

The contact form itself disappears. A back/forward-cache restore after `beforeunload` is the same mechanism
in browsers that keep the page (not reproducible in headless Chromium — unverified).

### B2 — landing on `/#work|#experience|#contact` from another page stops short or at the top — CONFIRMED

`navigation.js:103-116` starts a smooth `scrollTo` on a fixed 300 ms timer after `DOMContentLoaded`, i.e. before
`load`/`fonts.ready`. `AnimationManager` and ScrollTrigger call `ScrollTrigger.refresh()` on those events; refresh
calls `window.scrollTo` internally, which cancels the in-flight smooth scroll. The target was also measured before
late images/fonts changed the layout. Stack-traced log (cold cache, 1.6 Mbps / 150 ms):

```
2248ms scroll y=3361                                     <- native fragment jump lands on #work
2261ms scrollTo(0,3361) ScrollTrigger Te.refresh         <- ScrollTrigger restores it correctly
2535ms scrollTo({"top":3260.5,"behavior":"smooth"}) navigation.js:112
2552ms scroll y=0                                        <- page thrown to the top
3698ms ST.refresh start y=0  ...  FINAL [ 0, 3322 ]      <- visitor sees the hero, URL says #work
```

Throttled cold loads, section top after 9 s (target ≈ 100 px):

```
orig  contact  609 / 459 / 609   WRONG PLACE x3        v2 (instant re-align after load)  contact 100 x3
orig  work     99 x3 (earlier runs: y=0, y=227)         v2  work 100 x3, experience 100 x3
v1 (JS block removed, native jump only): work 3322, contact 12145 -> both WRONG (refresh resets native jump)
```

### B3 — URL hash and active nav link never follow the scroll — CONFIRMED

The hash is written only on click (`navigation.js:98`, `pushState`). Active-link triggers (`navigation.js:63-69`)
handle `onEnter`/`onEnterBack` only, never leave. After click → Contact → scroll back to top:

```
B-back-at-top  url=/#contact  scrollY=0  active=["Work"]
up-journey: active=[Blog] from y=10565 down to y=7365 (Testimonials on screen)
```

Same result with the mobile (no-GSAP, `IntersectionObserver`) branch.

## 3. Callers in scope (shared-caller rule, AGENTS.md)

| Code | Callers / consumers |
|---|---|
| `navigation.js` click handler `a[data-section-link]` | header nav (`work`, `experience`, `contact`; `/blog` + `/business-checkup/` have empty value → skipped), header CTA (empty → skipped), hero `section-hero.php:31,33,35,41` (`work`, `offers`, `offers`, `work`) |
| `navigation.js` loads on **every** page | front page, `/blog/`, posts, `/business-checkup/`, thank-you, lead magnet — on non-front pages none of the section ids exist |
| `location.search` | `contact.js:112` (`?service=` pre-fill, read once at load); `business-checkup.js:959` (attribution, own page). The query string must survive any URL rewrite. |
| Other in-page anchors (no `data-section-link`) | wordmark `/#top`, footer `/#top`, `#top` — native jumps |
| `AnimationManager` | `window.MalachyAnim`; `register()`/`pinAbove()` have no callers; constructor adds `load` + `fonts.ready` refresh and the `beforeunload` teardown |

## 4. Required behaviour

Section ids with a URL hash ("URL sections"): `offers`, `work`, `experience`, `contact` — every section an in-page link
targets. Nav-highlight sections: unchanged list `work`, `experience`, `contact`, `blog` (OPEN Q4).

**R1 (B1).** Nothing in the theme tears down animations on `beforeunload`. A `mailto:`/`tel:` click must leave all
ScrollTriggers, the Testimonials pin and every unrevealed element working.

**R2 (B2).** On page load with a hash naming an element on the page, the element ends ≈100 px below the viewport top
(the existing offset) after the page settles: one **instant** re-align after `window.load` (two animation frames, so
ScrollTrigger's own load refresh has run). No timer-based smooth scroll on load.

**R3 (B3, URL) — DECISION: option (b) from the 2026-12-16 review**, taken on the coordinator's recommendation because
no option was picked; reversible. While the visitor scrolls the front page, the URL hash follows the URL section that
contains the viewport's vertical centre, via `history.replaceState` (no new history entries). When no URL section
contains the centre (hero, about, skills, testimonials, blog), the hash is removed. `pathname` and `search` are always
preserved.

**R4 (B3, active link).** Exactly the nav link of the highlight section containing the viewport centre is `.active`;
none when no highlight section does (e.g. back at the hero). Same code path with and without GSAP.

**R5 (click).** A `data-section-link` click keeps today's smooth scroll and 100 px offset and adds **one** history
entry (`pushState`) for `#<id>`, preserving `pathname` + `search`. URL syncing (R3) is suspended until that scroll ends
(`scrollend`, fallback 3 s) so the URL does not flicker through intermediate sections; the active link (R4) may update
during the flight.

**R6 (scope guard).** R3/R4 run only when at least one URL section exists on the page, and R3 only rewrites a hash that
is empty, `#top` or a front-page section id. Any other hash (e.g. `#comment-12` on a post) is never touched. Syncing
starts only after the R2 alignment, so the landing hash is not cleared during load.

**R7 (no regressions).** Contact/Discovery form pre-fill from `?service=` still works; Business Checkup unaffected;
no console errors; `node --test tests/unit/` still passes.

## 5. Acceptance tests (Given / When / Then) — `tests/visual/front-page-nav.spec.ts`

| ID | Given | When | Then |
|---|---|---|---|
| AC1 | front page loaded at top (desktop, GSAP) | a `mailto:` link is clicked | ScrollTriggers > 0, pin spacer present, and after scrolling through the page no `.reveal`/experience/offer element in view has opacity < 0.1 |
| AC2 | cold cache, 1.6 Mbps / 150 ms | `/#work`, `/#experience`, `/#contact` are opened | after 9 s the section top is 100 ± 20 px |
| AC3 | front page, nav **Contact** clicked | the visitor scrolls back to the top | URL is `/` (no hash) and no nav link is `.active` |
| AC4 | front page at top | the visitor scrolls down by wheel | URL hash is `#work` at Work, `#experience` at Experience, none in Testimonials, `#contact` at Contact; the `.active` link matches |
| AC5 | `/?service=fix-spam#contact` | the visitor scrolls to the top | URL is `/?service=fix-spam`; the service context line is shown |
| AC6 | `/blog/#site-footer-test` (non-front page) | the visitor scrolls | the hash is unchanged |
| AC7 | front page at top | nav **Work** is clicked, then Back | exactly one history entry was added; after Back the URL is `/` |

AC2 runs on the desktop project only (CDP throttling; GSAP present). AC3–AC7 run on desktop and mobile.

## 6. Out of scope (recorded, not changed)

- The `.reveal` 88 % start that leaves an item at the bottom edge blank until scrolled.
- Dead code `AnimationManager.register()` / `pinAbove()`.
- Mobile Work dots overlapping the description (frame `07-down-work_experience.png`).

## 7. OPEN — Malachy

1. R3 adopted option (b). Say if you want (a) clear-at-top-only or (c) no hash at all.
2. Header is `position: absolute` — the menu scrolls away. Intended, or should it be sticky?
3. Roughly a blank screen before and after the pinned Testimonials (frames 08, 13, 23). Intended fade?
4. Should "Blog" highlight while the blog preview is on screen?
5. The faded duplicate title behind the Work description (`.jc-desc-back`) — intended?

## 8. Delivery

Files: `assets/js/animations/AnimationManager.js`, `assets/js/animations/navigation.js`, theme version 1.3.23 → 1.3.24
(`functions.php` + `style.css`), new `tests/visual/front-page-nav.spec.ts`. RED on staging before the edit, GREEN after.
Implementation record: HO-084. Commit, push and the production `git pull` each need Malachy's go-ahead.
