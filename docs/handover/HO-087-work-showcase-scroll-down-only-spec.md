---
type: HANDOVER
project: IMAD Consulting — Lead Capture & Content Automation
title: HO-087 — Work showcase autoplay arms on downward scroll only (amends HO-085 R3)
date: 2026-12-20
from: Claude Code (coordinator)
to: Claude Code (implementer, HO-088)
status: SPECIFICATION — ruling by Malachy 2026-12-20
priority: LOW
---

Labels: **CONFIRMED**, **DECISION** (reversible), **OPEN**, **OUT OF SCOPE**.

## 1. Ruling (Malachy, answering HO-085 §6)

1. "Should only be scroll down." Only a downward scroll input arms the Work deck autoplay.
2. Scrollbar drag. Malachy asked what this means; it was explained (dragging the browser's own scroll bar fires no
   wheel/touch/key input). No change requested. DECISION: dragging the scroll bar does not arm autoplay, as in HO-085.

## 2. Baseline — CONFIRMED (production 1.3.25, commit 8499858)

`projects.js` `onUserScrollInput()` arms on any `wheel`, any `touchmove`, and the keys
`ArrowDown ArrowUp PageDown PageUp Space Home End`, regardless of direction.

## 3. Callers in scope (shared-caller rule)

`onUserScrollInput` is private to `projects.js` and only used by the three window listeners added in HO-085.
Nothing else reads `engaged`. Dots, keyboard deck navigation (`root` keydown), hover and focus pause are separate
paths and stay unchanged.

## 4. Required behaviour (desktop ≥1200 px only) — replaces HO-085 R3

**R3′ — downward scroll starts it.** Autoplay arms on the first user scroll input **toward the bottom of the page**
received while the deck is in view:

- `wheel` with `deltaY > 0`;
- `touchmove` where the finger has moved **up** since `touchstart` (content scrolls down);
- keys `ArrowDown`, `PageDown`, `End`, and `Space` without Shift.

Upward input (`wheel` `deltaY < 0` or horizontal-only, finger moving down, `ArrowUp`, `PageUp`, `Home`,
`Shift+Space`) does not arm it. Everything else in HO-085 R1–R5 stands (leaving the viewport disarms; dots/keys on the
deck still count as engagement; programmatic scroll never arms).

## 5. Acceptance tests — added to `tests/visual/work-showcase-autoplay.spec.ts` (desktop)

| ID | Given | When | Then |
|---|---|---|---|
| AC1–AC6 | as HO-085 | unchanged | unchanged (AC3/AC5 already use a downward wheel tick) |
| AC7 | arrived via nav **Work** | one wheel tick **up** (deck still in view), then 6.5 s | counter unchanged |
| AC8 | arrived via nav **Work** | `ArrowUp` pressed, then 6.5 s | counter unchanged |
| AC9 | arrived via nav **Work** | `ArrowDown` pressed, then 6.5 s | counter has advanced |

Touch direction is not covered by Playwright on the desktop project (no touch device emulation there); it is
reviewed by code reading and noted in HO-088.

## 6. Out of scope

Scroll bar drag (see §1.2), `STEP_MS`, tablet/mobile modes, HO-083 §7 OPEN items.

## 7. Delivery

`projects.js` only; theme 1.3.25 → 1.3.26. RED on staging before (AC7, AC8 fail), GREEN after; HO-083 spec re-run.
Record: HO-088. Commit/push/production need Malachy's go-ahead.
