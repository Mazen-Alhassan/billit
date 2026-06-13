# Phase 4 QA Report

Self-run QA pass across the device matrix. Last run: 2026-06-13.

## Scope

Rendered every primary screen via the Expo web target in headless Chromium across
four device profiles × light/dark × multiple currencies (`scripts/qa-screenshots.mjs`,
54 shots in `/tmp/billit-qa/`):

| Profile | Logical px | Notes |
|---|---|---|
| iPhone SE | 375 × 667 @2x | Smallest supported — tightest vertical budget |
| iPhone 15/16 Pro | 393 × 852 @3x | Baseline |
| iPhone Pro Max | 430 × 932 @3x | Largest phone |
| iPad (portrait) | 768 × 1024 @2x | Tablet |

Screens: calculator, options sheet, custom-tip sheet, uneven (items + shares),
history, plus a JPY (zero-decimal) pass.

## Findings & fixes

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | iPad: content stretched full-width with a large void above the keypad | Medium (looked unfinished) | Centered max-width (480pt) column on calculator/uneven/history; keypad grid centered in the full-width bed. Engages only > 480px, so all phones are unchanged. |
| 2 | Tall sheets (options/custom-tip with keypad) could exceed a short screen | Medium | BottomSheet is now height-capped (`screenHeight − insets`) and scrolls internally. |
| 3 | JPY/zero-decimal: needed to suppress cents and the decimal key | Correctness | `.` key hidden when `currency.digits === 0`; `¥` formats with no minor units; verified end-to-end. |

## Verified clean (no issues)

- **Keypad overflow** — docked keypad fits SE → Pro Max → iPad; no clipping.
- **Dark mode** — every screen checked; surfaces step up, accent brightens, contrast holds.
- **Reconciliation** — even split (32.81 + 32.80 + 32.80 = 98.41) and uneven (items +
  shares) sum to the penny on every device; backed by 119 passing Jest tests incl.
  exhaustive drift sweeps.
- **Error handling** — app-root `ErrorBoundary` shows a calm on-brand recovery screen
  with "Try again" instead of a white crash; nothing is reported off-device.
- **Lint / typecheck** — clean.

## Known minor (intentional, not a bug)

- **iPhone SE**: the per-person tiles sit just below the docked-keypad fold and are
  reached by a short scroll. Acceptable for a calculator with a permanent keypad; the
  hero total and bill stay above the fold.

## Genuinely can't be auto-fixed here — needs a device or your action

This machine has **no Xcode/iOS Simulator**, so visual QA used Expo web as a faithful
proxy (same SF + Space Grotesk fonts, real light/dark). The following must be confirmed
on a simulator or physical device, typically after the first EAS build:

1. **Haptics** — no web/simulator equivalent; verify the keypad/selection taps on a
   physical iPhone.
2. **On-device OCR (receipt scan)** — ML Kit is a native module; it does **not** run in
   Expo Go or on web. Parsing logic + graceful low-confidence fallback are unit-tested;
   live camera→OCR must be tried in an EAS dev/prod build on a real device.
3. **iOS share sheet (text + image receipt)** — native; web no-ops by design. Confirm on
   device/simulator.
4. **VoiceOver & Dynamic Type** — labels, roles, and `maxFontSizeMultiplier` caps are in
   place and Reduce Motion is wired (`ReduceMotion.System`); a full screen-reader sweep
   and largest-text-size pass should be done with VoiceOver on hardware.
5. **Continuous corner curvature, splash screen, home-screen icon** — iOS-only / only
   appear in a native build; re-verify pixels on the simulator once Xcode is available.
