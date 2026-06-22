import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../hooks/usePressScale';
import { useTheme } from '../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  /** Smaller padding + font, so a row of chips fits in tighter space */
  compact?: boolean;
  onPress?: () => void;
  /** Hold the chip to trigger this (e.g. remove a frequent name) */
  onLongPress?: () => void;
}

/** Selectable preset chip (tip percentages). Selected = solid jade. */
export function Chip({
  label,
  selected = false,
  disabled = false,
  compact = false,
  onPress,
  onLongPress,
}: ChipProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const press = usePressScale(0.93);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={
        onLongPress
          ? () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              onLongPress();
            }
          : undefined
      }
      disabled={disabled}
      onPressIn={() => {
        press.onPressIn();
        Haptics.selectionAsync().catch(() => {});
      }}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
    >
      <Animated.View
        style={[
          styles.chip,
          {
            backgroundColor: selected ? colors.accent : colors.surfaceAlt,
            borderRadius: radii.pill,
            paddingHorizontal: compact ? spacing.md : spacing.lg,
            paddingVertical: compact ? spacing.xs + 1 : spacing.sm + 2,
            opacity: disabled ? 0.4 : 1,
          },
          press.animatedStyle,
        ]}
      >
        <Text
          style={[
            compact ? typography.footnote : typography.subhead,
            {
              color: selected ? colors.onAccent : colors.textSecondary,
              fontWeight: selected ? '600' : '500',
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
