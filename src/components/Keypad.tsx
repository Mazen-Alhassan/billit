import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../hooks/usePressScale';
import { useTheme } from '../theme';

// A soft top-highlight → bottom-shade sheen baked over every key. Theme-agnostic
// (works on white and dark surfaces), it gives the keys a tactile, physical
// feel instead of a flat fill.
const SHEEN = ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.06)'] as const;

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'del';

const LAYOUT: KeypadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'del'],
];

interface KeypadProps {
  onKey: (key: KeypadKey) => void;
  /** False for zero-decimal currencies (JPY/KRW) — hides the '.' key */
  decimalEnabled?: boolean;
}

/**
 * Billit's signature in-app keypad. Replaces the OS keyboard everywhere a
 * number is entered: dedicated calculator keys, springy press states, and a
 * light haptic tick on every touch (medium on delete).
 */
export function Keypad({ onKey, decimalEnabled = true }: KeypadProps) {
  const { spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      {LAYOUT.map((row) => (
        <View key={row.join('')} style={{ flexDirection: 'row', gap: spacing.sm }}>
          {row.map((key) => (
            <Key key={key} value={key} onKey={onKey} hidden={key === '.' && !decimalEnabled} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Key({
  value,
  onKey,
  hidden = false,
}: {
  value: KeypadKey;
  onKey: (key: KeypadKey) => void;
  hidden?: boolean;
}) {
  const { colors, radii, typography, shadows } = useTheme();
  const press = usePressScale(0.94);

  const isDelete = value === 'del';

  if (hidden) {
    return <View style={styles.flex} />;
  }

  const radius = radii.lg;

  return (
    <Pressable
      style={styles.flex}
      onPress={() => onKey(value)}
      onPressIn={() => {
        press.onPressIn();
        Haptics.impactAsync(
          isDelete ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
        ).catch(() => {});
      }}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={isDelete ? 'Delete' : value}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.key,
            {
              backgroundColor: pressed ? colors.keyPressed : colors.keyBackground,
              borderRadius: radius,
              borderColor: colors.separator,
            },
            shadows.key,
            press.animatedStyle,
          ]}
        >
          {/* Tactile sheen — clipped to the rounded shape */}
          <LinearGradient
            colors={SHEEN}
            locations={[0, 0.5, 1]}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
          />
          {isDelete ? (
            <Ionicons name="backspace-outline" size={26} color={colors.textSecondary} />
          ) : (
            <Text
              style={[typography.key, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.6}
            >
              {value}
            </Text>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  key: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
