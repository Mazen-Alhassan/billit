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
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

interface LivingGlowProps {
  /** Jade hex, e.g. theme accent */
  color: string;
  /** Peak opacity at the centre of each light pool */
  alpha: number;
  /** How far up the screen the glow reaches */
  height: DimensionValue;
  /** Multiplier on the radial radius — bigger = the glow fades out higher up,
   *  while the bright core stays pinned to the bottom edge. Default 1. */
  reach?: number;
}

/** One soft radial pool of jade light anchored to the bottom edge. */
function Pool({
  id,
  color,
  alpha,
  cx,
  r,
}: {
  id: string;
  color: string;
  alpha: number;
  cx: string;
  r: string;
}) {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <RadialGradient id={id} cx={cx} cy="108%" r={r}>
          <Stop offset="0" stopColor={color} stopOpacity={alpha} />
          <Stop offset="0.55" stopColor={color} stopOpacity={alpha * 0.45} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

const slowLoop = (duration: number) =>
  withRepeat(
    withTiming(1, {
      duration,
      easing: Easing.inOut(Easing.ease),
      reduceMotion: ReduceMotion.System,
    }),
    -1,
    true,
    undefined,
    ReduceMotion.System,
  );

/**
 * Ambient "calm money" glow: two soft radial light pools whose brightness
 * cross-fades so the light gently sways left↔right, plus a slow breath. Nothing
 * moves horizontally, so the radial canvases never expose an edge. Radial
 * falloff keeps it smooth; honours Reduce Motion (settles to a still glow).
 */
export function LivingGlow({ color, alpha, height, reach = 1 }: LivingGlowProps) {
  const a = useSharedValue(0); // drives the left↔right brightness sway
  const b = useSharedValue(0); // independent, slower breath

  useEffect(() => {
    a.value = slowLoop(9000);
    b.value = slowLoop(12500);
  }, [a, b]);

  // The two pools brighten in opposition → the light pools left, then right,
  // with zero horizontal movement (scale stays ≥ 1 so no edge ever enters).
  const left = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.55 * a.value,
    transform: [{ scale: 1 + 0.06 * b.value }],
  }));
  const right = useAnimatedStyle(() => ({
    opacity: 0.9 - 0.5 * a.value,
    transform: [{ scale: 1.06 - 0.06 * b.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, left]}>
        <Pool id="glowL" color={color} alpha={alpha} cx="34%" r={`${Math.round(62 * reach)}%`} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, right]}>
        <Pool
          id="glowR"
          color={color}
          alpha={alpha * 0.85}
          cx="68%"
          r={`${Math.round(58 * reach)}%`}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
