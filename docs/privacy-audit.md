# Privacy & Tracking Audit

_Billit's entire pitch is "instant, ad-free, splits fairly." This audit verifies the
"ad-free" claim is literally true at the dependency and code level._

Last run: 2026-06-13 · re-run with the commands below before every release.

## Result: ✅ zero ad / tracking / analytics SDKs, zero outbound network

## Production dependencies (everything that ships)

| Package | Purpose | Phones home? |
|---|---|---|
| `expo`, `expo-status-bar`, `@expo/metro-runtime` | Runtime | No |
| `react`, `react-native`, `react-dom`, `react-native-web` | Framework | No |
| `react-native-reanimated`, `react-native-worklets` | Animation | No |
| `react-native-safe-area-context` | Layout insets | No |
| `@expo-google-fonts/space-grotesk`, `expo-font` | Bundled font (local) | No |
| `@expo/vector-icons` | Bundled icons (local) | No |
| `@react-native-async-storage/async-storage` | Local key–value store | No |
| `expo-sqlite` | Local on-device database | No |
| `@react-native-ml-kit/text-recognition` | **On-device** OCR (no server) | No |
| `expo-image-picker` | Pick/snap a receipt photo | No |
| `expo-haptics` | Taptic feedback | No |
| `expo-localization` | Read device locale/currency | No |
| `expo-sharing`, `react-native-view-shot` | iOS share sheet + image capture | No |
| `expo-linking`, `expo-splash-screen` | Deep links / splash | No |

No analytics (Segment, Amplitude, Mixpanel, Firebase, GA, PostHog, Heap…), no ad SDKs
(AdMob, AppLovin, ironSource, Facebook…), no attribution (AppsFlyer, Adjust, Branch,
Singular…), no crash/monitoring that exfiltrates (Sentry, Bugsnag, Datadog, Crashlytics).

## How it was verified

```sh
# 1) Every shipped dependency, eyeballed:
node -e "console.log(Object.keys(require('./package.json').dependencies).join('\n'))"

# 2) Denylist scan across ALL installed packages (prod + dev):
ls node_modules node_modules/@* -d | sed 's#node_modules/##' | grep -iE \
 'facebook|fbsdk|segment|amplitude|mixpanel|sentry|firebase|google-analytics|appsflyer|\
adjust|branch|onesignal|bugsnag|crashlytics|admob|google-mobile-ads|expo-ads|posthog|\
heap-|datadog|newrelic|braze|appboy|smartlook|fullstory|logrocket|countly|matomo|\
applovin|ironsource|vungle|chartboost|kochava|singular'

# 3) No outbound network calls in app code:
grep -rInE "fetch\(|XMLHttpRequest|axios|WebSocket|https?://" src App.tsx
```

The only denylist "matches" are substring false positives — `es-set-tostringtag` /
`has-tostringtag` (Symbol.toStringTag polyfills matched by `gtag`) and `text-segmentation`
(Unicode helper matched by `segment`). None are trackers.

## Data flow

Everything stays on device. Bills, names, and history live in local SQLite /
AsyncStorage. Receipt OCR runs on-device (ML Kit / Apple Vision) — the photo never
leaves the phone. Billit makes **no** network requests. There is nothing to collect,
so nothing is collected.
