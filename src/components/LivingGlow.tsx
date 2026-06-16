import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** "#0F8A62" + alpha → "rgba(15,138,98,alpha)" */
function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface LivingGlowProps {
  /** Jade hex, e.g. theme accent */
  color: string;
  /** Peak opacity of the glow at the very bottom */
  alpha: number;
  /** How far up the screen it reaches */
  height: DimensionValue;
}

/**
 * Ambient "calm money" glow anchored to the bottom. Two jade gradient layers
 * breathe and drift on slow, offset loops so the light feels alive rather than
 * painted on. Respects Reduce Motion (settles to a gentle static glow).
 */
export function LivingGlow({ color, alpha, height }: LivingGlowProps) {
  const t1 = useSharedValue(0);
  const t2 = useSharedValue(0);

  useEffect(() => {
    t1.value = withRepeat(
      withTiming(1, {
        duration: 5200,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    );
    t2.value = withRepeat(
      withTiming(1, {
        duration: 7600,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    );
  }, [t1, t2]);

  // Back layer: a broad swell that rises and brightens
  const backStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * t1.value,
    transform: [{ translateY: 16 - 22 * t1.value }, { scaleX: 1.15 + 0.18 * t1.value }],
  }));
  // Front layer: a tighter pool of light that drifts side to side
  const frontStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + 0.35 * t2.value,
    transform: [{ translateX: -34 + 68 * t2.value }, { translateY: 10 - 14 * t2.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.layer, { height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, backStyle]}>
        <LinearGradient
          colors={[rgba(color, 0), rgba(color, alpha)]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>
        <LinearGradient
          colors={[rgba(color, 0), rgba(color, alpha * 0.9)]}
          start={{ x: 0.5, y: 0.2 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
