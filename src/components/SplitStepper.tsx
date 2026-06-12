import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../theme';

interface SplitStepperProps {
  count: number;
  onIncrement: () => void;
  onDecrement: () => void;
}

export function SplitStepper({ count, onIncrement, onDecrement }: SplitStepperProps) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onDecrement}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Fewer people"
      >
        <Text style={styles.buttonLabel}>−</Text>
      </Pressable>
      <Text style={styles.count}>{count}</Text>
      <Pressable
        onPress={onIncrement}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="More people"
      >
        <Text style={styles.buttonLabel}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    ...typography.heading,
    color: colors.text,
  },
  count: {
    ...typography.heading,
    color: colors.text,
    minWidth: 32,
    textAlign: 'center',
  },
});
