import { useState } from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../hooks/usePressScale';
import { useTheme } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** Render the pressed appearance without interaction — for design review only. */
  forcePressed?: boolean;
  style?: ViewStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  forcePressed = false,
  style,
}: ButtonProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const [pressed, setPressed] = useState(false);
  const press = usePressScale(0.97);

  const showPressed = pressed || forcePressed;

  const backgrounds: Record<ButtonVariant, string> = {
    primary: showPressed ? colors.accentPressed : colors.accent,
    secondary: showPressed ? colors.separator : colors.accentSoft,
    ghost: showPressed ? colors.surfaceAlt : 'transparent',
  };
  const foregrounds: Record<ButtonVariant, string> = {
    primary: colors.onAccent,
    secondary: colors.accent,
    ghost: colors.accent,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        setPressed(true);
        press.onPressIn();
      }}
      onPressOut={() => {
        setPressed(false);
        press.onPressOut();
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Animated.View
        style={[
          styles.base,
          {
            backgroundColor: backgrounds[variant],
            borderRadius: radii.md,
            paddingVertical: size === 'lg' ? spacing.lg : spacing.md,
            paddingHorizontal: spacing.xl,
            opacity: disabled ? 0.4 : 1,
          },
          press.animatedStyle,
          style,
        ]}
      >
        <Text style={[typography.headline, { color: foregrounds[variant] }]}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
