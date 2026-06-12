# Billit

Tip calculator and bill splitter for iOS, built with React Native + Expo (managed workflow) and shipped via EAS cloud builds.

## Stack

- Expo SDK 56 (managed workflow), React Native, TypeScript (strict)
- ESLint (`eslint-config-expo`) + Prettier
- EAS Build / Submit for App Store delivery

## Project structure

```
src/
  components/   Reusable UI pieces (TipSelector, SplitStepper)
  screens/      Screen-level components (HomeScreen)
  hooks/        Stateful logic (useTipCalculator)
  utils/        Pure functions (tip math, currency formatting)
  constants/    App-wide constants (tip presets, split limits)
  theme/        Design tokens (colors, spacing, typography, radii)
```

## Development

```sh
npm start            # Expo dev server (scan QR with Expo Go, or press i for iOS simulator)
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
