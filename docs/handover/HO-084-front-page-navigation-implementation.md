---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-084 — Front-page navigation fix implemented to HO-083 (staging GREEN, theme 1.3.24)
date: 2026-12-17
from: Claude Code (implementer)
to: Malachy (commit/push/production go-ahead; HO-083 §7 OPEN items) / Claude[Sonnet] Web (review)
status: DONE ON STAGING — not committed, not pushed, not on production
priority: HIGH
---

## 1. What changed (spec: HO-083)

| File | Change | Spec |
|---|---|---|
| `malachy-portfolio/assets/js/animations/AnimationManager.js` | Removed `window.addEventListener('beforeunload', () => this.destroy())`; header comment corrected. `destroy()` kept (now manual only). | R1 / B1 |
| `malachy-portfolio/assets/js/animations/navigation.js` | Menu toggle untouched. Replaced the GSAP/IntersectionObserver active-link split with one rAF-throttled scroll listener (centre-line rule) that sets the active link and syncs the hash with `replaceState`; click handler keeps smooth scroll + `pushState` but preserves `pathname + search` and suspends URL sync until `scrollend` (3 s fallback); the 300 ms smooth hash-on-load replaced by one instant re-align two frames after `window.load`, then URL sync starts. Scope guard: runs only where a URL section exists; rewrites only empty/`#top`/front-page-section hashes. `hasGsap` removed (no longer used). | R2–R6 / B2, B3 |
| `malachy-portfolio/functions.php`, `style.css` | 1.3.23 → 1.3.24 | cache bust |
| `tests/visual/front-page-nav.spec.ts` | New — AC1–AC7 of HO-083 §5 | §5 |
| `CLAUDE.md` | Unit-test command fixed (`node --test tests/unit/` fails on Node 22: "Cannot find module …/tests/unit"); new spec listed | — |

Deviation from HO-083: none in behaviour. Implementation detail not named in the spec: the landing re-align
temporarily sets `documentElement.style.scrollBehavior = 'auto'` instead of `behavior: 'instant'`, because
`html { scroll-behavior: smooth }` (main.css:82) would otherwise animate it and older Safari treats unknown
behaviours as `auto`.

Shared callers re-checked (HO-083 §3): hero `data-section-link` links (`work`, `offers`) follow the same click path and
`offers` is a URL section; empty `data-section-link` (Blog, Business Checkup, header CTA) still skip; `contact.js`
`?service=` pre-fill covered by AC5; Business Checkup page regression suite GREEN (below); non-front pages covered by AC6.

## 2. Verification (staging `imadconsult.zubbystudio.site`)

Staging serves the new build:

```
$ curl -s https://imadconsult.zubbystudio.site/ | grep -oE "(navigation|AnimationManager)\.js\?ver=[0-9.]+"
AnimationManager.js?ver=1.3.24
navigation.js?ver=1.3.24
$ node --check navigation.js && node --check AnimationManager.js && echo SYNTAX OK
SYNTAX OK
$ php -l malachy-portfolio/functions.php
No syntax errors detected in malachy-portfolio/functions.php
$ node --test tests/unit/*.test.js
# tests 34  # pass 34  # fail 0
```

RED — same spec against staging **before** the edit (theme 1.3.23):

```
✘ [desktop] AC1 mailto click does not tear down animations   Expected: > 0  Received: 0
✓ [desktop] AC2 /#work      ✓ [desktop] AC2 /#experience
✘ [desktop] AC2 /#contact   Expected: <= 20  Received: 2730.21875
✘ [desktop] AC3 back at the top   Expected: "/"  Received: "/#contact"
✘ [desktop] AC4 follows the scroll  Expected: "/#work"  Received: "/"
✘ [desktop] AC5 query string        Expected: "/?service=fix-spam"  Received: "/?service=fix-spam#contact"
✓ AC6, ✓ AC7 (regression guards)    — mobile: ✘ AC3, AC4, AC5; ✓ AC6, AC7
```

GREEN — after the edit (theme 1.3.24):

```
$ VISUAL_BASE_URL=https://imadconsult.zubbystudio.site npx playwright test --config=tests/visual/config/visual.config.ts \
    front-page-nav.spec.ts --project=desktop --project=mobile
  ✓ [desktop] AC1 (21.9s)  ✓ AC2 /#work  ✓ AC2 /#experience  ✓ AC2 /#contact  ✓ AC3  ✓ AC4  ✓ AC5  ✓ AC6  ✓ AC7
  ✓ [mobile]  AC3  ✓ AC4  ✓ AC5  ✓ AC6  ✓ AC7
  4 skipped
  14 passed (2.7m)
$ … -g AC2 --repeat-each=3 --project=desktop      9 passed (1.5m)     <- previously 3/3 wrong for #contact
$ … front-page-nav.spec.ts --project=tablet       4 skipped  5 passed (52.8s)
$ … business-checkup.spec.ts --project=desktop    1 skipped  20 passed (32.7s)
```

Scroll journey top → Contact → top by wheel, staging desktop, no console/page errors:

```
02 y=1600  url=/#offers      active=[]            09 y=7200  url=/  active=[]  (testimonials)
04 y=3200  url=/#work        active=[Work]        14 y=11200 url=/  active=[Blog]
05 y=4000  url=/#experience  active=[Experience]  16 y=12165 url=/#contact active=[Contact]
27 y=3365  url=/#work        active=[Work]        32 y=0     url=/  active=[]
errors: none
```

Before (production 1.3.23) the same journey ended `y=0 url=/#contact active=[Work]`.
Screenshots: `/tmp/claude-1000/s/329901104157/scratchpad/nav-inspect/staging-sheet.png` (after),
`sheet-down.png` / `sheet-up.png` (before) — session scratchpad, not durable.

## 3. Not done / next

1. **Commit + push** — awaiting Malachy's go-ahead. Proposed commit: the five modified files above + HO-083, HO-084,
   `tests/visual/front-page-nav.spec.ts`. (`INFRASTRUCTURE_CONTRACT.md`, `ram_audit.sh` stay out.)
2. **Production** — Malachy: `git pull` on InMotion + Cloudflare purge; then run
   `npx playwright test --config=tests/visual/config/visual.config.ts front-page-nav.spec.ts --project=desktop --project=mobile`
   (default baseURL is production) and confirm `navigation.js?ver=1.3.24`.
3. **HO-083 §7 OPEN** questions 1–5 unchanged (URL option (b) adopted on recommendation; sticky header; testimonials
   blank screens; Blog highlight; `.jc-desc-back` ghost title).
4. Back/forward-cache restore (HO-083 B1, second half) remains unverified in a real Safari/iOS browser; the cause is
   removed regardless.
