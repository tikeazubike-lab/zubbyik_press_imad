---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-085 — Work showcase autoplay gate specification (no card change on arrival; autoplay only after further scroll)
date: 2026-12-19
from: Claude Code (coordinator)
to: Claude Code (implementer, HO-086) / Malachy (OPEN §6)
status: SPECIFICATION — requested by Malachy 2026-12-19
priority: MEDIUM
---

Labels: **CONFIRMED**, **DECISION** (reversible), **OPEN**, **OUT OF SCOPE**.

## 1. Request (Malachy, after the 1.3.24 deploy)

> "Clicking the Experience button takes me to a scrub like experience of the typing animation which is a bit janky.
> Would prefer the experience link to take me to the beginning of the section without the initial animation, the
> animation can only be triggered by further scroll down. The Work link also takes user to that same experience
> animation, which is not our desire."

Clarified (2026-12-19): the animation is the **Work title blur-in** (the HO-051 showcase changing card); seen on
**desktop, clicking from the top of the home page**.

## 2. Evidence — CONFIRMED (production 1.3.24, 1440×900)

- Navigation is not the cause: Work/Experience clicks land with the section top at 100 px at 1440×900, 1366×768,
  1280×720, 1920×1080, and from `/blog/` and `/business-checkup/` (also throttled). No flight passes Testimonials.
- Cause: `assets/js/animations/projects.js` `applyMode()` → `startAutoplay()` runs `setInterval(next, 5000)` from page
  load on desktop (≥1200 px) **whether or not the deck is on screen**. Every 5 s `goTo()` runs `spotlight()` (per-char
  blur/scale reveal from the centre) and `parallaxIn()`. A visitor arriving by link lands at a random point in that
  cycle; frame `work-0900` of the landing capture shows the title mid blur-in 0.9 s after arrival.
- Experience landing itself is static (first card revealed during the flight, line scrub at rest); its "typing" is
  the Work deck seen on the way down.

## 3. Callers in scope (shared-caller rule)

`projects.js` runs on the front page only (`functions.php`, all devices). `startAutoplay()` is reached from
`applyMode()` (load + media-query change), `pauseForInteraction()` (dot click, keyboard, focusout → resumes after 3 s)
and `mouseleave`. Tablet (768–1199 px) and mobile (≤767 px) have no autoplay and are unchanged. Reduced-motion: no
autoplay, unchanged.

## 4. Required behaviour (desktop ≥1200 px only)

**R1 — off screen, no autoplay.** The deck (`[data-jc]`) does not auto-advance while less than ~35 % of it is in the
viewport. It stops when the deck leaves the viewport.

**R2 — arrival is static.** Arriving at the deck by any means other than the visitor's own scroll input (nav link,
hero "View My Projects", hash landing, page load) shows the current card still: no card change, no blur-in.

**R3 — further scroll starts it.** DECISION: autoplay arms on the first **user scroll input** (`wheel`, `touchmove`,
or a scroll key: arrows, PageUp/PageDown, Space, Home/End) received while the deck is in view. The first auto-advance
follows 5 s later (unchanged `STEP_MS`). Programmatic scrolling (nav-click smooth scroll) never arms it. Leaving the
viewport disarms it, so a later nav-link arrival is static again. A visitor scrolling down naturally arms it with
their next wheel tick once the deck is in view.

**R4 — existing controls unchanged.** Dots, keyboard arrows, hover pause and focus pause behave as today; the
3 s resume after a dot/key interaction resumes only if R1/R3 allow (an explicit dot or key interaction counts as
engagement, so it arms autoplay).

**R5 — no regressions.** Tablet swipe, mobile scroll-snap, reduced motion and HO-083 AC1–AC7 unchanged; no console
errors.

## 5. Acceptance tests — `tests/visual/work-showcase-autoplay.spec.ts` (desktop project)

| ID | Given | When | Then |
|---|---|---|---|
| AC1 | home page at the top | 7 s pass with no input | counter still `01 / 06`, no `.jc-char` spans (no blur-in ran) |
| AC2 | home page at the top | nav **Work** is clicked and 7 s pass after arrival with no input | counter unchanged since arrival, no `.jc-char` spans |
| AC3 | arrived via nav **Work** (AC2) | one wheel tick down (deck still in view), then 6.5 s | the counter has advanced |
| AC4 | home page at the top | nav **Experience** is clicked; 7 s after arrival | Work counter still `01 / 06` |
| AC5 | autoplay running (AC3) | the visitor scrolls to Contact and waits 7 s | the counter does not change while off screen |
| AC6 | arrived via nav **Work** | dot 3 is clicked | counter `03 / 06` (dots unchanged) |

## 6. OPEN — Malachy

1. R3 counts any scroll input in view (up or down). Say if only downward scrolling should start it.
2. Dragging the scrollbar fires no input event, so it does not arm autoplay (deck stays still, dots work). Acceptable?

## 7. Out of scope

Spotlight/parallax effect itself, `STEP_MS`/`RESUME_MS` values, tablet/mobile modes, HO-083 §7 OPEN items.

## 8. Delivery

`malachy-portfolio/assets/js/animations/projects.js` only; theme 1.3.24 → 1.3.25; new spec file. RED on staging
before, GREEN after; HO-083 spec re-run. Record: HO-086. Commit/push/production need Malachy's go-ahead.
