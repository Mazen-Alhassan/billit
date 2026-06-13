import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../theme';

export interface NumberInputCurrency {
  symbol: string;
  symbolBefore: boolean;
  decimalSeparator: string;
}

const USD_DISPLAY: NumberInputCurrency = { symbol: '$', symbolBefore: true, decimalSeparator: '.' };

interface NumberInputProps {
  label: string;
  /** Canonical keypad text, e.g. "84.50" — '.' is always the decimal in state */
  value: string;
  placeholder?: string;
  /** Focused inputs show the accent ring and a blinking caret */
  focused?: boolean;
  /** '$' renders as money in the given currency; '%' renders "12.5%" */
  unit?: '$' | '%';
  /** Symbol/separator presentation for money values */
  currency?: NumberInputCurrency;
  onPress?: () => void;
}

function displayValue(value: string, unit: '$' | '%', currency: NumberInputCurrency): string {
  if (unit === '%') return `${value}%`;
  const localized = value.replace('.', currency.decimalSeparator);
  return currency.symbolBefore
    ? `${currency.symbol}${localized}`
    : `${localized} ${currency.symbol}`;
}

/**
 * Display-only money field. There is no OS keyboard anywhere in Billit —
 * tapping this focuses it and input arrives from the in-app Keypad.
 */
export function NumberInput({
  label,
  value,
  placeholder = '0',
  focused,
  unit = '$',
  currency = USD_DISPLAY,
  onPress,
}: NumberInputProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const empty = value.length === 0;
  const shown = empty ? placeholder : displayValue(value, unit, currency);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'none'}
      accessibilityLabel={label}
      accessibilityValue={{ text: shown }}
    >
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceAlt,
            borderRadius: radii.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderWidth: 1.5,
            borderColor: focused ? colors.accent : 'transparent',
          },
        ]}
      >
        <Text style={[typography.label, { color: colors.textTertiary }]}>{label}</Text>
        <View style={styles.valueRow}>
          <Text
            style={[
              typography.moneyMedium,
              { color: empty ? colors.textTertiary : colors.textPrimary },
            ]}
            maxFontSizeMultiplier={1.4}
          >
            {shown}
          </Text>
          {focused ? <Caret color={colors.accent} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

function Caret({ color }: { color: string }) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 450, reduceMotion: ReduceMotion.System }),
        withTiming(1, { duration: 450, reduceMotion: ReduceMotion.System }),
      ),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[styles.caret, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  field: {
    borderCurve: 'continuous',
    gap: 2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caret: {
    width: 2.5,
    height: 28,
    borderRadius: 2,
    marginLeft: 3,
  },
});
