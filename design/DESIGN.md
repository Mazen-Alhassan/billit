# Billit — Visual Identity & UI System

**Identity in one line:** _calm money._ When someone opens Billit the feeling is relief —
clean, quiet, immediate. One jade accent, warm green-cast neutrals, huge tabular money
numerals, and a signature in-app keypad that feels like a dedicated calculator.

Source of truth: [`src/theme/tokens.ts`](../src/theme/tokens.ts). Nothing in the app may
hardcode a color, size, or shadow — everything imports from the theme.

---

## Palette

One accent. Neutrals carry the app; jade is spent only on intent (selection, primary
action, money results).

### Light — "paper, air, jade"

| Token         | Hex       | Use                                            |
| ------------- | --------- | ---------------------------------------------- |
| accent        | `#0F8A62` | The one brand color: actions, selection, focus |
| accentPressed | `#0B6E4E` | Pressed accent                                 |
| accentSoft    | `#DDF2E9` | Secondary buttons, selected tints              |
| background    | `#F6F8F7` | App background (green-cast, never pure gray)   |
| surface       | `#FFFFFF` | Cards, keys                                    |
| surfaceAlt    | `#EEF2F0` | Chips, fields, steppers                        |
| surfaceSunken | `#E8EDEB` | The recessed keypad bed                        |
| textPrimary   | `#141A17` | Near-black with a green cast                   |
| textSecondary | `#5B6963` | Supporting copy                                |
| textTertiary  | `#93A09A` | Labels, hints                                  |
| separator     | `#E2E8E5` | Hairlines                                      |
| positive      | `#0F8A62` | Money you get back / per-person results        |
| negative      | `#D9483B` | Money owed                                     |
| warning       | `#B7791F` | Edge cases (e.g. rounding notices)             |

### Dark — "a quiet room"

Not inverted: the background drops to a green-cast near-black, surfaces step **up** in
lightness to signal elevation, the accent brightens to `#34D39B` to hold contrast, and —
a deliberate move — text **on** the accent flips to near-black `#04130D`. Shadows are
retired; depth comes from lighter surfaces plus hairline borders.

| Token         | Hex       |
| ------------- | --------- |
| accent        | `#34D39B` |
| accentPressed | `#28B583` |
| accentSoft    | `#11352A` |
| background    | `#0C100F` |
| surface       | `#161C1A` |
| surfaceAlt    | `#1F2724` |
| surfaceSunken | `#080B0A` |
| textPrimary   | `#EAF1ED` |
| textSecondary | `#9CA9A3` |
| textTertiary  | `#5F6B66` |
| separator     | `#242D29` |
| positive      | `#34D39B` |
| negative      | `#F2655B` |
| warning       | `#E8A33D` |

**Avatar identity colors** (stable hash of the person's name, same in both modes):
`#5B8DEF` `#8B6FE8` `#D45D9E` `#E2674A` `#D9912B` `#3FAE8C` `#54B0C9` `#7F8B94`

---

## Typography

SF Pro via the system font — unmistakably iOS. **Money is the hero**: every dollar
amount uses tabular numerals so digits align and the odometer animation tracks perfectly.

| Token       | Size/Line | Weight | Notes                                        |
| ----------- | --------- | ------ | -------------------------------------------- |
| display     | 56/62     | 700    | The hero total; letter-spacing −1.5, tabular |
| moneyMedium | 28/34     | 700    | Field values, results; tabular               |
| moneySmall  | 17/22     | 600    | Per-person amounts; tabular                  |
| title       | 28/34     | 700    | Screen titles                                |
| heading     | 22/28     | 600    | Card/sheet titles                            |
| headline    | 17/22     | 600    | Buttons, row headers                         |
| body        | 17/22     | 400    | Copy                                         |
| subhead     | 15/20     | 400    | Supporting copy                              |
| footnote    | 13/18     | 400    | Hints                                        |
| label       | 12/16     | 600    | UPPERCASE, +0.8 tracking — section labels    |
| key         | 26/32     | 500    | Keypad glyphs; tabular                       |

## Geometry & depth

- **Spacing:** 4pt grid — 2 / 4 / 8 / 12 / 16 / 24 / 32 / 48.
- **Radii:** 8 / 12 / 16 / 20 / 28 / pill, always with `borderCurve: 'continuous'` on
  iOS for Apple's squircle curvature. Friendly, but precise.
- **Shadows (light):** card `8% × 16pt blur`, key `7% × 4pt`, floating `18% × 32pt` —
  depth without weight. **Dark:** no shadows; elevation = lighter surface + hairline.

---

## Motion & interaction notes

Springs everywhere, no straight-line easing. Standard press spring: `damping 30,
stiffness 500` (fast, no wobble). Standard layout/roll spring: `damping 26,
stiffness 240` (a touch of life).

| Moment                           | Motion                                                                                                                                                                     | Haptic                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Any press (buttons, chips, keys) | Scale to 0.93–0.97 on press-in, spring back on release                                                                                                                     | —                                                                                   |
| Keypad key                       | Scale 0.94 + fill darkens to `keyPressed`                                                                                                                                  | **Light impact** on every key, **medium** on delete — the "tactile calculator" feel |
| Money value changes              | Each digit column rolls vertically (odometer) on the layout spring; appearing digits fade+slide in, vanishing ones fade out in 120ms; siblings glide via layout transition | —                                                                                   |
| Tip chip select                  | Fill snaps to solid jade, springy press scale                                                                                                                              | **Selection tick**                                                                  |
| Stepper ±                        | Round target springs to 0.9                                                                                                                                                | **Selection tick**                                                                  |
| Bottom sheet open                | Scrim fades 0→1 while sheet springs up from bottom (`damping 28, stiffness 280`), grabber visible                                                                          | Planned: **light impact** at settle                                                 |
| Bottom sheet close               | 200ms ease-out down + scrim fade, then unmount                                                                                                                             | —                                                                                   |
| Focused field                    | 1.5pt jade ring + caret blinking at 900ms cycle                                                                                                                            | —                                                                                   |
| Planned (feature pass)           | "Split settled" success roll-up: per-person cards stagger-in 40ms apart; **success notification haptic** when a split completes                                            |                                                                                     |

**The keypad is the signature.** No OS keyboard appears anywhere in Billit, ever. Input
is a dedicated, recessed calculator bed docked at the bottom — keys are real surfaces
with shadow, springy press states, and haptic ticks.

---

## Review screenshots

`design/screenshots/` — captured at iPhone dimensions (390×844 @3x), light + dark:

- `foundations-*` — palette w/ hex, type scale, spacing, radii, depth
- `components-*` — every primitive in every state (default/pressed/disabled/selected),
  keypad, avatars, bottom sheet
- `mockup-*` — high-fidelity static calculator screen (no logic)

> Capture note: this machine has no Xcode/iOS Simulator, so these were rendered from the
> identical component tree via Expo's web target in headless Chromium with SF system
> fonts and light/dark emulation. Re-run on the simulator with
> `node scripts/screenshots.mjs` once Xcode is installed; or view natively now via
> `npx expo start` + Expo Go. iOS-only niceties (continuous corner curvature, real
> haptics) only appear on device.
