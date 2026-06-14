# Billit — App Store Connect Submission Packet

Everything needed to create the App Store listing. Copy/paste fields directly into App
Store Connect. Pitch throughout: **instant, ad-free, splits fairly.**

---

## 1. App identity

| Field | Value |
|---|---|
| App name (≤30) | **Billit** |
| Bundle ID | `com.mazenalhassan.billit` |
| Version / Build | 1.0.0 (1) |
| Primary category | **Finance** |
| Secondary category | Utilities |
| Age rating | **4+** (no objectionable content) |
| Price | Free (no IAP, no subscriptions) |

### Subtitle options (≤30 chars — pick one)

1. `Fair bill splitter, zero ads` (28) ← recommended
2. `Instant tip & bill splitter` (27)
3. `Split bills, fair & ad-free` (27)
4. `Tip, split, settle — no ads` (27)

---

## 2. Keywords (≤100 chars, comma-separated, no spaces)

```
tip,calculator,bill,splitter,split,gratuity,restaurant,dinner,receipt,IOU,expenses,group,check,share
```

(99 chars.) Rationale: covers the two top intents ("tip calculator", "bill splitter")
plus dining/receipt/group-expense long-tail. The app name "Billit" is already indexed,
so it's not repeated here.

---

## 3. Promotional text (≤170 chars, updatable without review)

```
The calm way to split any bill. Instant, totally ad-free, and fair to the cent —
even when everyone ordered something different. Nothing ever leaves your phone.
```

---

## 4. Description (≤4000 chars)

```
Splitting the bill should take five seconds and zero stress. Billit is the calm,
ad-free way to handle the check — no sign-up, no loading, no banner ads shoving in
while your friends wait.

INSTANT
Tap the bill, type the total, tap a tip — done. Billit's own keypad is one tap away
(no clunky system keyboard), and every number updates live as you type. There's no
"calculate" button because you never need one.

AD-FREE, FOREVER
No ads. No trackers. No analytics. No account. Billit makes zero network requests —
your bills never leave your phone. That's not a setting you turn on; it's how the app
is built.

SPLITS FAIRLY
Most nights aren't an even split. Billit handles real life:
• Even split across any number of people
• Assign items — tag who had what; shared plates divide automatically
• Adjust shares — bump someone up or down and everyone else rebalances
• Tip and tax distribute proportionally (or split the tip evenly — your call)
Every split reconciles to the exact cent. Nobody quietly overpays.

THE LITTLE THINGS
• A signature in-app keypad with satisfying haptics — never the tiny system keyboard
• "Round to a nice number" — add a few cents to make the total a clean $50
• Reverse mode — enter what each person should pay and Billit solves the tip
• Multi-currency with proper local formatting, defaulting to your region
• Saved tax-rate presets for your usual spots
• Scan a receipt — on-device OCR pre-fills the line items (the photo never leaves
  your phone)
• Name people with auto-generated color avatars; frequent names are remembered
• History of past splits, saved on-device, with a clean shareable "who owes what"
  card you can send to Messages or WhatsApp
• Full light and dark themes, VoiceOver, and Dynamic Type

No ads. No accounts. No tracking. Just the math, done right.
```

---

## 5. What's New (release notes, v1.0.0)

```
The first Billit. Instant, ad-free bill splitting that's fair to the cent:
even, by item, or by share — with tip and tax handled for you. Welcome.
```

---

## 6. App Privacy — "nutrition label"

**Answer to "Do you or your third-party partners collect data from this app?" → No.**
Select **Data Not Collected** for every category. This is accurate and defensible:

| App Store data category | Collected? | Why |
|---|---|---|
| Contact Info | No | No account, no email, no network. |
| Health & Fitness | No | N/A. |
| Financial Info | No | Bill amounts stay in on-device SQLite/AsyncStorage; never transmitted. |
| Location | No | Not requested. |
| Sensitive Info | No | N/A. |
| Contacts | No | Names are typed in and stored locally; the Contacts API is never used. |
| User Content | No | Receipt photos are processed **on-device** (ML Kit/Vision) and never uploaded or stored after parsing. |
| Browsing History | No | N/A. |
| Search History | No | N/A. |
| Identifiers | No | No device/user IDs, no IDFA, no ad SDKs. |
| Purchases | No | App is free; no IAP. |
| Usage Data | No | No analytics SDK of any kind. |
| Diagnostics | No | No crash/telemetry SDK; errors are caught locally only. |
| Other Data | No | — |

**Why this is true (for the reviewer / your own confidence):** Billit ships zero
ad/tracking/analytics SDKs and makes no outbound network calls. See
`docs/privacy-audit.md` for the dependency scan and verification commands. Because
nothing is transmitted off the device, by Apple's definition nothing is "collected."

**Permission strings already in the app** (Info.plist via app.json):
- Photo Library: "Billit uses your photo library so you can pick a receipt photo to split."
- Camera: "Billit uses the camera so you can scan a receipt to split."

---

## 7. Required URLs (you must host these)

App Store Connect requires a **Support URL** and a **Privacy Policy URL**. A one-page
site (or even a GitHub Pages / Notion page) is fine. Suggested privacy policy text:

```
Billit Privacy Policy

Billit does not collect, store, or transmit any personal data. The app makes no
network connections. Everything you enter — bills, names, history — is stored only on
your device. Receipt photos are processed on your device and are never uploaded.
We use no analytics, no advertising, and no third-party trackers. Because we never
receive your data, we cannot share or sell it. Contact: <your email>.
```

- Support URL: a simple page with a contact email (e.g. mazenalhassan@cmail.carleton.ca).
- Marketing URL: optional.

---

## 8. Screenshots (captured automatically — App Store-exact sizes)

Generated by `scripts/appstore-screenshots.mjs` into `design/appstore/`. Pixel sizes
are exact; upload the set that matches each required display:

| Folder | Pixels | Required for |
|---|---|---|
| `6.7-inch/` | 1290 × 2796 | iPhone 6.7" (required) |
| `6.5-inch/` | 1242 × 2688 | iPhone 6.5" |
| `5.5-inch/` | 1242 × 2208 | iPhone 5.5" |
| `ipad-12.9/` | 2048 × 2732 | iPad 12.9" (required — app supports iPad) |

Each folder has 5 ordered shots: calculator · uneven (assign items) · share card ·
history · onboarding.

> Note: these were rendered from the Expo web target (no Xcode on the build machine).
> They are pixel-accurate and on-brand; if you want the literal iOS status bar, re-run
> the same script against an iOS Simulator once Xcode is installed, or capture in the
> Simulator with ⌘S. Apple accepts the current dimensions as-is.

---

## 9. App Review notes (paste into "Notes")

```
Billit needs no account or login — open it and it works. There is no network
connectivity in the app at all; all data stays on the device. Optional receipt
scanning uses on-device text recognition (no server). Camera/Photos permissions are
only used for that optional scan. There is no ad or tracking SDK in the build.
```

---

## 10. Pre-submit checklist

- [ ] Apple Developer Program membership active ($99/yr)
- [ ] App record created in App Store Connect with bundle `com.mazenalhassan.billit`
- [ ] Support URL + Privacy Policy URL hosted and entered
- [ ] Screenshots uploaded (6.7" + iPad 12.9" at minimum)
- [ ] Name, subtitle, keywords, description, promo text, what's-new pasted
- [ ] App Privacy set to "Data Not Collected" across the board
- [ ] Build uploaded via `eas submit` (see §11) and attached
- [ ] Export compliance: **No** — app uses no non-exempt encryption
```

---

## 11. EAS build & submit (the commands)

Everything that doesn't need your Apple/Expo identity is already done and verified:
`eas.json` has a production iOS profile with EAS-managed signing, the bundle ID is set
(`com.mazenalhassan.billit`), and **`expo-doctor` passes all 21 checks**. The build
command runs correctly right up to the login gate:

```
$ npx eas-cli build --platform ios --profile production
→ "An Expo user account is required to proceed."   ← this needs you
```

Run these yourself (each `[YOU]` line is where Apple/Expo demands your identity):

```sh
# 1. Log into Expo (free account)
npx eas-cli login
#    [YOU] enter Expo email/username + password (+ Expo 2FA if you enabled it)

# 2. Production cloud build (no Mac needed)
npx eas-cli build --platform ios --profile production
```

During step 2, first-time prompts and how to answer:

| Prompt | Answer |
|---|---|
| "Generate a new Apple Distribution Certificate?" | **Yes** — let EAS manage signing |
| "Log in to your Apple Developer account" | **[YOU]** Apple ID + password |
| Two-factor code | **[YOU]** the 6-digit code from your device |
| "Set up Push Notifications?" | **No** — Billit doesn't use them |
| Register bundle ID `com.mazenalhassan.billit`? | **Yes** |

EAS then builds in the cloud (~10–20 min) and gives you an `.ipa`.

```sh
# 3. Submit the finished build to App Store Connect
npx eas-cli submit --platform ios --profile production --latest
```

Before step 3, fill the two placeholders in `eas.json` → `submit.production.ios`:
- `ascAppId` — your app's Apple ID number from App Store Connect (create the app record
  first, or let `eas submit` create it and print the ID).
- `appleTeamId` — your 10-char Apple Developer Team ID (membership → Membership details).

`eas submit` will ask for an **App Store Connect API key** (recommended) or your Apple
ID login — **[YOU]** provide whichever you prefer.

### Prerequisites only you can satisfy
- **Apple Developer Program** membership ($99/yr) — enrollment can take a day; start early.
- An **Expo** account (free) for `eas login`.
- Apple ID **2FA** device on hand for the certificate + submit steps.
```
