---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-088 — Work showcase autoplay arms on downward scroll only (implementation of HO-087)
date: 2026-12-20
from: Claude Code (implementer)
to: Malachy
status: DONE ON STAGING — not committed, not pushed, not on production
priority: LOW
---

## 1. What changed (spec: HO-087)

| File | Change |
|---|---|
| `malachy-portfolio/assets/js/animations/projects.js` | `onUserScrollInput()` now requires `isDownwardInput(e)`: `wheel` `deltaY > 0`; `touchmove` with the finger above its `touchstart` Y (new passive `touchstart` listener records it); keys `ArrowDown`, `PageDown`, `End`, `Space` (not with Shift). `ArrowUp`/`PageUp`/`Home`/`Shift+Space`/upward wheel/upward page touch no longer arm. Typing in form fields still ignored. Header comment updated. |
| `malachy-portfolio/functions.php`, `style.css` | 1.3.25 → 1.3.26 |
| `tests/visual/work-showcase-autoplay.spec.ts` | AC7 (wheel up), AC8 (ArrowUp), AC9 (ArrowDown) |

Shared-caller check (HO-087 §3): `onUserScrollInput`/`engaged` are private to `projects.js`; deck dots, deck keyboard
navigation, hover and focus pause are untouched.

Not covered by an automated test: touch direction (desktop Playwright project has no touch input). Reviewed by code
reading only. Scroll-bar drag still does not arm autoplay (Malachy's ruling, HO-087 §1.2).

## 2. Verification (staging `imadconsult.zubbystudio.site`)

RED, before the fix (staging 1.3.25):

```
  ✘  1 [desktop] › work-showcase-autoplay.spec.ts:83:7 › AC7 an upward wheel tick does not start autoplay (10.2s)
  ✘  2 [desktop] › work-showcase-autoplay.spec.ts:93:7 › AC8 ArrowUp does not start autoplay (9.9s)
  ✓  3 [desktop] › work-showcase-autoplay.spec.ts:102:7 › AC9 ArrowDown starts autoplay (10.1s)
    Expected: "01 / 06"
    Received: "02 / 06"
    Expected: "01 / 06"
    Received: "02 / 06"
  2 failed
  1 passed (34.8s)
```

GREEN, after the fix (staging serves `projects.js?ver=1.3.26`), all projects, both specs:

```
$ VISUAL_BASE_URL=https://imadconsult.zubbystudio.site npx playwright test \
    --config=tests/visual/config/visual.config.ts work-showcase-autoplay.spec.ts front-page-nav.spec.ts
  26 skipped
  28 passed (5.2m)

$ node --test tests/unit/*.test.js
# pass 34
# fail 0
```

Skips are by design (HO-085/087 ACs desktop-only; HO-083 AC1/AC2 desktop-only).

## 3. Next

Malachy: go-ahead to commit + push; then InMotion `git pull` + Cloudflare purge; then re-run both specs against
production and record it here.
