/**
 * On-device OCR adapter. Uses ML Kit's text recognizer, which runs entirely
 * on the phone (Apple Vision/Neural Engine under the hood on iOS) — no image
 * ever leaves the device. The native module only exists in real builds (EAS
 * dev/prod), so everything is wrapped: in Expo Go or on web this resolves to
 * null and the UI falls back to manual entry.
 */
import { Platform } from 'react-native';

export function ocrSupportedPlatform(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/** Returns recognized text lines, or null when OCR is unavailable/failed. */
export async function recognizeReceiptText(imageUri: string): Promise<string[] | null> {
  if (!ocrSupportedPlatform()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const TextRecognition = require('@react-native-ml-kit/text-recognition')
      .default as typeof import('@react-native-ml-kit/text-recognition').default;
    const result = await TextRecognition.recognize(imageUri);
    const lines = result.blocks.flatMap((block) => block.lines.map((line) => line.text));
    return lines.length > 0 ? lines : null;
  } catch {
    // Native module missing (Expo Go) or recognition failed
    return null;
  }
}
