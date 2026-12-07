# Billit

A tip calculator and bill splitter for iPhone. It's free on the App Store.

![Billit on the App Store](.github/images/appstore-listing.png)

## What it does

- Work out the tip and split a bill evenly
- Split unevenly when people ordered different things
- Keeps a history of past bills
- Remembers the names you split with most
- Everything stays on your phone: no account, no ads, nothing sent anywhere

## How it works

- All the money math is done in whole cents, so splits always add back up to the exact total
- History is saved on the device with SQLite
- Built with Expo and shipped to the App Store with EAS cloud builds

## Run it

```sh
npm install
npm start      # then press i for the iOS simulator, or scan the QR code with Expo Go
npm test
```

## Built with

React Native, Expo, TypeScript, SQLite
