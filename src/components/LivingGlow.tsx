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
 * Ambient "calm money" glow: two soft radial light pools that drift across each
 * other and breathe on slow, offset loops. Radial falloff keeps the light
 * smooth and edgeless. Honours Reduce Motion (settles to a still glow).
 */
export function LivingGlow({ color, alpha, height }: LivingGlowProps) {
  const a = useSharedValue(0);
  const b = useSharedValue(0);

  useEffect(() => {
    a.value = slowLoop(9000);
    b.value = slowLoop(12500);
  }, [a, b]);

  // Left pool: drifts right and swells gently
  const left = useAnimatedStyle(() => ({
    opacity: 0.65 + 0.35 * a.value,
    transform: [{ translateX: -26 + 52 * a.value }, { scale: 1 + 0.1 * a.value }],
  }));
  // Right pool: counter-drifts on its own, slower rhythm
  const right = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.4 * b.value,
    transform: [{ translateX: 30 - 60 * b.value }, { scale: 1.08 - 0.08 * b.value }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, left]}>
        <Pool id="glowL" color={color} alpha={alpha} cx="34%" r="62%" />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, right]}>
        <Pool id="glowR" color={color} alpha={alpha * 0.85} cx="68%" r="58%" />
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
