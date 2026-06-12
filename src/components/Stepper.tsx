import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../hooks/usePressScale';
import { useTheme } from '../theme';

interface StepperProps {
  value: number;
  onIncrement?: () => void;
  onDecrement?: () => void;
  min?: number;
  max?: number;
}

/** People-count stepper: a quiet pill with two springy round targets. */
export function Stepper({ value, onIncrement, onDecrement, min = 1, max = 50 }: StepperProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.surfaceAlt,
          borderRadius: radii.pill,
          padding: spacing.xs,
          gap: spacing.sm,
        },
      ]}
    >
      <StepButton
        icon="remove"
        disabled={value <= min}
        onPress={onDecrement}
        label="Fewer people"
      />
      <Text
        style={[
          typography.headline,
          styles.count,
          { color: colors.textPrimary, fontVariant: ['tabular-nums'] },
        ]}
      >
        {value}
      </Text>
      <StepButton icon="add" disabled={value >= max} onPress={onIncrement} label="More people" />
    </View>
  );
}

function StepButton({
  icon,
  disabled,
  onPress,
  label,
}: {
  icon: 'add' | 'remove';
  disabled?: boolean;
  onPress?: () => void;
  label: string;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.9);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        press.onPressIn();
        Haptics.selectionAsync().catch(() => {});
      }}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Animated.View
        style={[
          styles.button,
          { backgroundColor: colors.surface, opacity: disabled ? 0.35 : 1 },
          press.animatedStyle,
        ]}
      >
        <Ionicons name={icon} size={20} color={colors.accent} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  count: {
    minWidth: 36,
    textAlign: 'center',
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
