import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';

interface CardProps {
  children: React.ReactNode;
  /** 'sunken' renders a recessed fill instead of a raised surface */
  variant?: 'raised' | 'sunken';
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = 'raised', style }: CardProps) {
  const { colors, radii, spacing, shadows, scheme } = useTheme();

  const raised = variant === 'raised';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: raised ? colors.surface : colors.surfaceSunken,
          borderRadius: radii.lg,
          padding: spacing.lg,
        },
        raised && shadows.card,
        // Dark mode earns its depth from a hairline edge, not shadow
        raised &&
          scheme === 'dark' && {
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.separator,
          },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderCurve: 'continuous',
  },
});
