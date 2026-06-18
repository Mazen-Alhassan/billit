// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite ships a web build (wa-sqlite) that references a `.wasm` asset.
// Metro must treat `.wasm` as a resolvable asset or the web bundle fails to
// compile — even though Billit's web target uses the localStorage history
// store and never instantiates the SQLite worker (see src/storage/history.ts).
config.resolver.assetExts.push('wasm');

// Bundle the onboarding video + ambient audio as assets.
for (const ext of ['mp4', 'm4a']) {
  if (!config.resolver.assetExts.includes(ext)) config.resolver.assetExts.push(ext);
}

module.exports = config;
