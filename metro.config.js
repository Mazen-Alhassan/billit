// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite ships a web build (wa-sqlite) that references a `.wasm` asset.
// Metro must treat `.wasm` as a resolvable asset or the web bundle fails to
// compile — even though Billit's web target uses the localStorage history
// store and never instantiates the SQLite worker (see src/storage/history.ts).
config.resolver.assetExts.push('wasm');

// Bundle the onboarding background video as an asset.
if (!config.resolver.assetExts.includes('mp4')) {
  config.resolver.assetExts.push('mp4');
}

module.exports = config;
