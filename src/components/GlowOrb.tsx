import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

const SIZE = 300;

/** A single sonar ring expanding + fading from the centre on a loop. */
function Pulse({
  phase,
  color,
  size,
}: {
  phase: SharedValue<number>;
  color: string;
  size: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: (1 - phase.value) * 0.3,
    transform: [{ scale: 0.45 + phase.value * 1.25 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

/**
 * A breathing pool of jade light with sonar pulses radiating out and a soft
 * glowing core, with `children` (e.g. the rolling total) centred on top. The
 * glow itself fills the space so nothing reads as empty.
 */
export function GlowOrb({ color, children }: { color: string; children: React.ReactNode }) {
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    const loop = (ms: number) =>
      withRepeat(
        withTiming(1, {
          duration: ms,
          easing: Easing.out(Easing.ease),
          reduceMotion: ReduceMotion.System,
        }),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      );
    a.value = loop(3000);
    b.value = withDelay(1500, loop(3000));
    breathe.value = withRepeat(
      withTiming(1, {
        duration: 2600,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    );
  }, [a, b, breathe]);

  // The radial glow gently swells and brightens
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.7 + breathe.value * 0.3,
    transform: [{ scale: 0.9 + breathe.value * 0.16 }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, glowStyle]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glowOrb" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={0.3} />
              <Stop offset="0.45" stopColor={color} stopOpacity={0.12} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#glowOrb)" />
        </Svg>
      </Animated.View>

      <Pulse phase={a} color={color} size={168} />
      <Pulse phase={b} color={color} size={168} />

      <View style={styles.center}>{children}</View>
    </View>
  );
}

export const GLOW_ORB_SIZE: DimensionValue = SIZE;

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
