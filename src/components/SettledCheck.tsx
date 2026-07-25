import LottieView from 'lottie-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

const source = require('../../assets/lottie/settled.json');

/**
 * The settle-up success mark: a jade checkmark that draws itself on (Lottie),
 * inside the calm accent-soft circle. Tinted to the active theme's accent via
 * colorFilters so it's the right jade in light and dark.
 */
export function SettledCheck({ size = 56 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.accentSoft },
      ]}
    >
      <LottieView
        source={source}
        autoPlay
        loop={false}
        colorFilters={[{ keypath: 'check', color: colors.accent }]}
        style={{ width: size * 0.74, height: size * 0.74 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
