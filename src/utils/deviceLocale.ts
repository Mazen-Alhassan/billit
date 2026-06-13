/** Device-locale detection, kept out of currency.ts so pure tests stay pure. */
import { getLocales } from 'expo-localization';

import { SUPPORTED_CURRENCIES } from './currency';

/** The device's currency when we support it, USD otherwise. */
export function deviceCurrencyCode(): string {
  try {
    const code = getLocales()[0]?.currencyCode ?? 'USD';
    return SUPPORTED_CURRENCIES.some((c) => c.code === code) ? code : 'USD';
  } catch {
    return 'USD';
  }
}
