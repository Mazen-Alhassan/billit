import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TIP_PRESETS } from '../constants';
import { colors, radii, spacing, typography } from '../theme';

interface TipSelectorProps {
  selected: number;
  onSelect: (percent: number) => void;
}

export function TipSelector({ selected, onSelect }: TipSelectorProps) {
  return (
    <View style={styles.row}>
      {TIP_PRESETS.map((percent) => {
        const isSelected = percent === selected;
        return (
          <Pressable
            key={percent}
            onPress={() => onSelect(percent)}
            style={[styles.button, isSelected && styles.buttonSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
          >
            <Text style={[styles.label, isSelected && styles.labelSelected]}>
              {Math.round(percent * 100)}%
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  buttonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label: {
    ...typography.body,
    color: colors.text,
  },
  labelSelected: {
    color: colors.primaryText,
    fontWeight: '600',
  },
});
