import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Pill segmented control — selected segment is a raised surface chip. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, radii, spacing, typography, shadows, scheme } = useTheme();

  return (
    <View
      style={[
        styles.track,
        { backgroundColor: colors.surfaceAlt, borderRadius: radii.pill, padding: spacing.xs },
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={styles.segment}
            onPress={() => {
              if (!selected) {
                Haptics.selectionAsync().catch(() => {});
                onChange(option.value);
              }
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <View
              style={[
                styles.inner,
                {
                  backgroundColor: selected ? colors.surface : 'transparent',
                  borderRadius: radii.pill,
                  paddingVertical: spacing.sm,
                },
                selected && scheme === 'light' && shadows.key,
                selected &&
                  scheme === 'dark' && {
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.separator,
                  },
              ]}
            >
              <Text
                style={[
                  typography.footnote,
                  {
                    color: selected ? colors.textPrimary : colors.textSecondary,
                    fontWeight: '600',
                  },
                ]}
              >
                {option.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
  },
  inner: {
    alignItems: 'center',
  },
});
