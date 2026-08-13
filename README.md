# Billit

![Billit on the App Store](.github/images/appstore-listing.png)

Tip calculator and bill splitter for iOS, built with React Native + Expo (managed workflow) and shipped via EAS cloud builds.

## Stack

- Expo SDK 56 (managed workflow), React Native, TypeScript (strict)
- ESLint (`eslint-config-expo`) + Prettier
- EAS Build / Submit for App Store delivery

## Project structure

```
src/
  components/   Themed primitives (Keypad, AnimatedNumber, BottomSheet, Avatar, …)
  screens/      Calculator, UnevenSplit, History + bottom sheets in screens/sheets/
  state/        CalculatorContext (reducer + derived results), nav, snapshot types
  storage/      SQLite history (localStorage on web), frequent-names memory
  hooks/        Shared interaction hooks (usePressScale)
  utils/        Pure engine: integer-cents money math, uneven splits, share text
  constants/    App-wide constants
  theme/        Design tokens — the single source of truth (see design/DESIGN.md)
```

## Development

```sh
npm start            # Expo dev server (scan QR with Expo Go, or press i for iOS simulator)
npm test             # Jest — engine + split reconciliation suites
npm run lint         # ESLint
npm run format       # Prettier (write)
npm run typecheck    # tsc --noEmit
```

## Building & submitting (EAS)

One-time setup:

```sh
npm install -g eas-cli
eas login            # free Expo account
eas init             # links project to your Expo account (sets projectId)
```

Then:

```sh
eas build --platform ios --profile production   # cloud build (no Mac required)
eas submit --platform ios                       # upload to App Store Connect
```

Requires an Apple Developer Program membership ($99/yr). EAS can generate and manage signing credentials for you on first build.
