/**
 * First-run flag. The 3-second onboarding shows once, then never again;
 * stored locally like everything else in Billit (nothing leaves the device).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'billit.onboarded.v1';

export async function hasOnboarded(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    // If storage is unreadable, don't trap the user on onboarding forever
    return true;
  }
}

export async function markOnboarded(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    // Non-fatal: worst case the intro shows again next launch
  }
}
