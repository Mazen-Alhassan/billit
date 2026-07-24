# billit — Group Features Initiative (handoff brief)

> **Purpose of this file.** This is a context handoff written by the model that
> built the current app, for whoever implements the next initiative (the "6
> things to steal" from Splitwise/Tricount). Read this **first**, before
> planning, so you don't have to reconstruct the project's constraints and
> conventions from the chat transcript. Everything here is the distilled,
> load-bearing context.

---

## 0. How to work on this codebase (working agreement)

- **Plan before building.** Use plan mode. Produce a per-feature technical plan
  (data model + files touched + tests) and get Mazen's approval before writing
  code. He is hands-on and detail-oriented; align on ambiguities first (see
  §8 open decisions).
- **One feature = one branch of work = one commit.** Mazen commits directly to
  `main` (solo repo). Commit messages end with the Co-Authored-By trailer.
- **The gates (must all pass before you say a feature is done — no exceptions):**
  - `npx tsc --noEmit` → clean
  - `npx eslint src App.tsx --ext .ts,.tsx` → 0 errors (auto-fix formatting with `--fix`)
  - `npx jest` → all pass (currently **126** tests)
  - `npx expo-doctor` → **17/17**
  - Do **NOT** run `npm audit fix --force` (it desyncs the SDK 54 dep tree). The
    audit warnings are Expo build-tooling only, not shipped. expo-doctor 17/17 is
    the real health gate.
- **Verify native/RN API shapes against `node_modules` types**, not memory. This
  is how the reminders feature confirmed the expo-notifications trigger API.

---

## 1. What billit is (snapshot)

- iOS tip calculator + **bill splitter**, "calm money" jade design. **Live on the
  App Store**, v1.0.0, **iPhone-only** (`supportsTablet: false`), bundle
  `com.mazenalhassan.billit`, owner `mazenalhassan`.
- Stack: **Expo SDK 54** (`expo ^54`), React Native 0.81.5, React 19, TypeScript
  strict, EAS Build/Submit. `appVersionSource: remote` + `autoIncrement` (EAS
  manages build numbers).
- Persistence: **AsyncStorage** (settings, the IOU ledger) + **expo-sqlite**
  (saved history). No backend. No accounts.
- Mazen is Canadian (Carleton). Relevant for payment hand-off: **Interac
  e-Transfer** is the local norm, not just Venmo (US).
- Machine constraint: no Xcode/Simulator. On-device testing is via Expo Go over
  LAN or a Cloudflare tunnel (see §6); real notification/native testing needs a
  dev build.

> ⚠️ `AGENTS.md` currently points at Expo **v56** docs, but the installed SDK is
> **54** and expo-doctor passes on 54. Build against what's installed (54) and
> confirm with Mazen before assuming a 56 upgrade is intended.

---

## 2. Non-negotiable invariants (do not break these)

1. **Privacy is the whole brand. 100% on-device. No accounts, no analytics, no
   tracking, no backend.** The App Store privacy answer is **"Data Not
   Collected"** and it must stay true. The only device-boundary crossing so far
   is local notifications (which don't leave the phone). **Any** new network call
   (e.g. currency FX rates) must be explicitly flagged to Mazen, isolated, and
   must not send user data out. **Never** add a sync server, an account system,
   or a cloud group — that would invalidate the privacy label and the entire
   positioning. Multiplayer/sharing must be **local** (QR/link/peer-to-peer), not
   server-backed.
2. **Splits reconcile to the penny.** The engine works in integer cents. Every
   total must add up exactly. There are tests guarding this (`utils/__tests__`).
3. **Design system: "calm money."** Jade accent (#0F8A62 light / #34D39B dark),
   green-cast neutrals, Space Grotesk for money/headings (SF Pro for UI copy),
   custom in-app keypad with haptics (never the OS keyboard), intentional
   light + dark modes. New UI must match `src/theme/tokens.ts` and the existing
   component library (`src/components`).
4. **Copy tone.** Natural, grounded, human. **No em dashes.** Not hip/giddy, not
   corporate, not "AI-sounding." (Mazen explicitly dislikes phrasing like "the
   calm way.") Keep it plain.

---

## 3. Architecture map

```
App.tsx                      Providers: SafeArea > Theme > NotificationSettings > ErrorBoundary.
                             Router (calc/uneven/history) + design/QA deep links (?screen=&demo=1&…).
src/state/
  CalculatorContext.tsx      Reducer + derived results (the live calc engine surface). `useCalculator()`.
  NavContext.tsx             Tiny route stack.
  types.ts                   CalculatorSnapshot, SplitMode, defaultSnapshot().
  demo.ts                    Demo seed data for screenshots.
src/storage/
  ledger.ts                  IOU ledger (AsyncStorage). Iou{ id,name,amountCents,currencyCode,
                             placeName,createdAt,batchId }. addIous() on save, settlePerson() on
                             settle, groupDebts() aggregates per person. **This is the seam the
                             group/multi-payer feature extends.**
  history.ts                 Saved splits (expo-sqlite).
  frequentNames.ts, onboarding.ts
src/reminders/               ← REFERENCE PATTERN for adding a feature cleanly (shipped this cycle):
  schedule.ts                Pure logic + constants + types. NO native imports → unit-testable.
  settings.ts                AsyncStorage wrapper, re-exports pure config from schedule.ts.
  notifications.ts           expo-notifications wrapper (the only native surface).
  NotificationSettingsContext.tsx  React context + launch/foreground sync.
  __tests__/schedule.test.ts 15 tests on the pure logic.
src/screens/                 CalculatorScreen (main), UnevenSplitScreen (items/shares), HistoryScreen.
  sheets/                    OptionsSheet ("Bill Options" + "App options"), SaveSheet, ShareSheet,
                             PersonSheet, ItemSheet, CustomTipSheet. BottomSheet component pattern.
src/components/              Button, Card, Chip, Toggle, Avatar, Keypad, SegmentedControl,
                             OutstandingDebts (the "still owed to you" panel + settle flow),
                             ReminderCard, LivingGlow, etc.
src/utils/                   engine.ts, unevenSplit.ts (item + share splitting), currency.ts
                             (SUPPORTED_CURRENCIES, formatMinorUnits), money.ts, fairness.ts.
                             All pure, all tested.
src/theme/                   tokens.ts (design tokens), ThemeProvider (persisted dark-mode).
```

**Copy the reminders module shape for every new feature:** pure logic in its own
file (with `__tests__`), a thin storage wrapper, a context if it needs UI state,
and a native wrapper only if it touches a native API. Keep pure logic free of
`AsyncStorage`/native imports so it stays testable under jest-expo.

---

## 4. Current IOU ledger model (the thing group features extend)

Today billit is **single-payer**: it assumes *you* paid, and everyone else's
share becomes a one-directional IOU to you (`src/storage/ledger.ts`). The
"Still owed to you" panel (`OutstandingDebts.tsx`) reads this. Saving a split
(`SaveSheet.tsx`) calls `addIous()`; settling calls `settlePerson()`; both then
call `syncReminders()`.

The group features below require generalizing this into a **multi-payer** model
(anyone in a group can pay anything, balances net out). That is the foundational
change — do it first, everything else sits on top.

---

## 5. The initiative — the 6 features to build

Tags: 🟢 fully on-device/no-account · 🟡 one network/permission caveat · 🔴 would break the privacy invariant (never do this).

1. **Persistent multi-payer group ledger 🟢 — foundational.**
   A "group" (trip / apartment / friend crew) that holds many expenses over time,
   each with its own payer(s) and split, netting to per-person balances. Extends
   `ledger.ts`. This is what both Splitwise and Tricount are actually built on and
   what billit lacks. All on-device.

2. **Debt simplification 🟢 — highest impact-to-effort.**
   Given a group's net balances, compute the **minimum set of payments** to settle
   everyone ("settle up in 2 payments, not 6"). Pure graph/greedy algorithm →
   perfect for a tested pure module (`src/group/settle.ts` or similar). This is
   Splitwise's signature "wow" and it's just math — zero privacy cost.

3. **Itemized split, positioned as the free headline feature 🟢.**
   billit already has item-level splitting (`UnevenSplitScreen` + `unevenSplit.ts`)
   — the thing Splitwise paywalls behind Pro. Mostly *integrate* it into the group
   context and *market* it; little new engine work.

4. **Payment hand-off 🟡 (network = just opening a URL).**
   One tap → a prefilled request in the user's payment app, then mark the IOU/
   balance settled. Deep links only, no account, no data sent to us. **Support
   Interac e-Transfer (Canada) and Venmo/PayPal/Apple Cash**, ideally
   region-aware. Independent of the group work → good quick win.

5. **Multi-currency with conversion 🟡 — first real network dependency.**
   For trips: log expenses in different currencies, convert to a base. Needs an FX
   rate source (a network fetch) — **isolate it, cache aggressively, send no user
   data, and flag to Mazen before adding**. Splitwise gates this behind Pro;
   billit can give it away. `currency.ts` already has the formatting primitives.

6. **Frictionless "get everyone in" without accounts 🟡 — hardest, do last.**
   Share a group so others can view/add on their own phone — via QR/link
   export-import, or local peer-to-peer (Multipeer/local network). This is where
   billit can beat *both* competitors (Tricount's no-account, one step further).
   **Must stay local — no server (that's the 🔴 trap).** Local P2P needs native
   modules → a dev build, not Expo Go.

---

## 6. Build / test / release mechanics

- **Run for on-device testing:** `npx expo start` (LAN, same Wi-Fi) → QR. If LAN
  fails, use a Cloudflare tunnel: run `cloudflared tunnel --url http://localhost:8081`,
  then start Expo with `EXPO_PACKAGER_PROXY_URL=<https tunnel url> npx expo start`,
  and make the QR from `exp://<tunnel-host>` via `npx qrcode-terminal`. Launch
  both detached (`nohup … & disown`) if they must outlive the session. (ngrok/
  `expo start --tunnel` was flaky; Cloudflare worked.)
- **Expo Go can't fully test native features** (SDK 54 limits notifications, and
  any new native module won't be in Expo Go at all) → use an EAS **dev build**.
- **Release:** the app is LIVE.
  - JS-only changes *may* ship as an **EAS Update (OTA)** onto the current build.
  - Anything that adds/updates a **native module** (local P2P, some FX libs, etc.)
    needs a fresh `eas build --platform ios --profile production` + `eas submit`.
  - Reminders (expo-notifications) already added a native dep, so the *next* store
    submission is a full build regardless.

---

## 7. Recommended build sequence (dependency order)

1. **Group / multi-payer ledger** (foundation — everything needs it).
2. **Debt simplification** (operates on #1; pure + tested; big perceived value).
3. **Payment hand-off** (independent quick win; closes the loop to real money).
4. **Multi-currency** (first network call; isolate the FX fetch).
5. **Itemized-in-group / positioning** (largely existing engine; integrate).
6. **Group sharing without accounts** (hardest; privacy-critical; native → dev build).

---

## 8. Open decisions to confirm with Mazen BEFORE building

- **Group vs. the current single-bill flow:** is a "group" a new top-level entity
  that lives alongside the existing quick-calc, or does the quick-calc feed into
  groups? (Affects the whole data model.)
- **How multi-payer coexists with today's one-directional "still owed to you"
  IOU ledger** — migrate it, or keep both models?
- **Payment providers** to support first and whether to auto-pick by region
  (Interac for CA, Venmo for US…).
- **FX rate source** for multi-currency and the offline/cache behavior.
- **Sharing mechanism:** QR/link export-import (simpler, works in Expo Go) vs.
  live local peer-to-peer (needs native + dev build). Pick the smallest lovable
  version first.
- **Monetization** (Mazen cares): the natural fit given no-ads/no-accounts is a
  **one-time "Pro" unlock** (~$4.99 once), not a subscription — competitors'
  subscription fatigue is a marketing advantage for billit. Decide what (if
  anything) sits behind it (e.g. group ledgers / multi-currency / unlimited
  history) before building paywall seams.

---

## 9. Known gotchas (learned the hard way)

- SDK is **54**, not 56 (AGENTS.md is stale — see §1 warning).
- Keep pure logic modules free of `AsyncStorage`/native imports or jest-expo
  tests fail to load them (that's why `reminders/schedule.ts` holds the constants
  and `settings.ts` re-exports them).
- eslint emits prettier formatting warnings; `--fix` clears them. 0 *errors* is
  the bar.
- `expo-doctor` 17/17 is the health gate; ignore npm audit noise.
- Copy: no em dashes, plain and human (§2.4).
```
