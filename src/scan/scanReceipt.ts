/**
 * Receipt-scan orchestration: pick/take a photo, run on-device OCR, parse it.
 * Pure glue with no UI — the screen decides what to do with each outcome.
 * Everything degrades gracefully: denied permissions, web/Expo Go (no native
 * OCR module), and unreadable photos all resolve to a status the UI can show
 * instead of throwing.
 */
import * as ImagePicker from 'expo-image-picker';

import { recognizeReceiptText } from './ocr';
import { parseReceipt, type ParsedReceipt } from './receiptParser';

export type ScanSource = 'camera' | 'library';

export type ScanOutcome =
  | { status: 'ok'; receipt: ParsedReceipt }
  | { status: 'cancelled' }
  | { status: 'denied' }
  /** OCR isn't available here (web / Expo Go) — fall back to manual entry */
  | { status: 'unavailable' }
  | { status: 'error' };

export async function scanReceipt(source: ScanSource): Promise<ScanOutcome> {
  try {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 1 });
    if (result.canceled || !result.assets?.[0]) return { status: 'cancelled' };

    const lines = await recognizeReceiptText(result.assets[0].uri);
    if (lines === null) return { status: 'unavailable' };

    return { status: 'ok', receipt: parseReceipt(lines) };
  } catch {
    return { status: 'error' };
  }
}
