import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../theme';

interface NumberInputProps {
  label: string;
  /** Display string, e.g. "84.50" — formatting is the caller's job */
  value: string;
  placeholder?: string;
  /** Focused inputs show the accent ring and a blinking caret */
  focused?: boolean;
  /** '$' renders "$12.34"; '%' renders "12.5%" */
  unit?: '$' | '%';
  onPress?: () => void;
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
  onPress,
}: NumberInputProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const empty = value.length === 0;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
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
          >
            {empty ? placeholder : unit === '$' ? `$${value}` : `${value}%`}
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
      withSequence(withTiming(0, { duration: 450 }), withTiming(1, { duration: 450 })),
      -1,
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
