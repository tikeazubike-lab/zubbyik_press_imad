---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-086 — Work showcase autoplay gate implemented to HO-085 (staging GREEN, theme 1.3.25)
date: 2026-12-19
from: Claude Code (implementer)
to: Malachy (commit/push/production go-ahead; HO-085 §6 OPEN) / Claude[Sonnet] Web (review)
status: DONE — committed 8499858, pushed, live on production 1.3.25 (verified 2026-12-19)
priority: MEDIUM
---

## 1. What changed (spec: HO-085)

| File | Change |
|---|---|
| `malachy-portfolio/assets/js/animations/projects.js` | Desktop autoplay gated by three flags: `inView` (IntersectionObserver on `[data-jc]`, ≥35 % of the deck or ≥35 % of the viewport height visible), `engaged` (set by a `wheel` / `touchmove` / scroll-key input while in view, or by a dot/key/focus interaction), `hovering`. `startAutoplay()` returns unless all allow it. Leaving the viewport clears `engaged` and stops the timer. Hover pause rewritten on the `hovering` flag (`data-paused` attribute kept; no CSS uses it). No IntersectionObserver → pre-HO-085 behaviour. Tablet/mobile/reduced-motion code paths untouched. |
| `malachy-portfolio/functions.php`, `style.css` | 1.3.24 → 1.3.25 |
| `tests/visual/work-showcase-autoplay.spec.ts` | New — HO-085 AC1–AC6 |

Deviations from HO-085: none. Behaviour note: a visitor who wheels with the pointer over the deck arms autoplay but
the existing hover pause holds it until the pointer leaves (unchanged HO-051 behaviour).

## 2. Verification (staging `imadconsult.zubbystudio.site`)

```
$ node --check projects.js && echo OK
OK
$ curl -s https://imadconsult.zubbystudio.site/ | grep -oE "projects\.js\?ver=[0-9.]+"
projects.js?ver=1.3.25
```

RED before the edit (1.3.24):

```
✘ AC1 no autoplay while the deck is off screen        Expected pattern: /^01 \//  Received: "02 / 06"
✘ AC2 arriving via the Work link is static            Expected: "01 / 06"  Received: "02 / 06"
✓ AC3 a further scroll starts autoplay                 (passes trivially: autoplay always on)
✘ AC4 the Experience link does not show the blur-in   Expected pattern: /^01 \//  Received: "02 / 06"
✘ AC5 autoplay stops when the deck leaves the screen  Expected: "03 / 06"  Received: "04 / 06"
✓ AC6 dots still work after arrival
  4 failed  2 passed (1.2m)
```

GREEN after (1.3.25):

```
$ npx playwright test --config=tests/visual/config/visual.config.ts work-showcase-autoplay.spec.ts front-page-nav.spec.ts \
    --project=desktop --project=tablet --project=mobile
  20 skipped
  25 passed (4.6m)                       <- HO-085 AC1–AC6 + HO-083 AC1–AC7 (regression)
$ … work-showcase-autoplay.spec.ts --project=desktop --repeat-each=2
  12 passed (2.1m)
$ node --test tests/unit/*.test.js
# pass 34  # fail 0
natural wheel scroll to Work: 01 / 06 -> 02 / 06 AUTOPLAY RUNNING (ok) | errors: none
```

## 3. Next

1. Commit + push — awaiting Malachy: `projects.js`, `functions.php`, `style.css`, HO-085, HO-086,
   `tests/visual/work-showcase-autoplay.spec.ts`.
2. Production: Malachy `git pull` on InMotion + Cloudflare purge; then run both specs with the default (production)
   baseURL and confirm `projects.js?ver=1.3.25`.
3. HO-085 §6 OPEN: any-direction scroll arms autoplay (vs down only); scrollbar drag does not arm it.

## 4. Production verification (2026-12-19, after Malachy's InMotion pull + Cloudflare purge)

```
$ curl -s https://imadconsulting.co.uk/ | grep -o 'projects\.js?ver=[0-9.]*\|main\.css?ver=[0-9.]*' | sort -u
main.css?ver=1.3.25
projects.js?ver=1.3.25

$ npx playwright test --config=tests/visual/config/visual.config.ts \
    work-showcase-autoplay.spec.ts front-page-nav.spec.ts --project=desktop --project=mobile
  10 skipped
  20 passed (4.0m)
```

Skips are by design: HO-085 AC1–AC6 are desktop-only; HO-083 AC1/AC2 are desktop-only (no GSAP on mobile UAs).
