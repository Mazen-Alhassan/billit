import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import { Avatar } from './Avatar';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 224;
const C = SIZE / 2;
const R = 86;
const STROKE = 11;
const CIRC = 2 * Math.PI * R;
const GAP_DEG = 18;
const SEG_DEG = 120 - GAP_DEG;
const SEG_LEN = CIRC * (SEG_DEG / 360);
const AVATAR = 30;

// Three people, equally spaced — the geometry *is* the pitch (a fair split).
const PEOPLE = ['You', 'Sam', 'Ria'];
const segMotion = {
  duration: 640,
  easing: Easing.out(Easing.cubic),
  reduceMotion: ReduceMotion.System,
};

function midAngleRad(index: number): number {
  return ((-90 + index * 120) * Math.PI) / 180;
}

function ArcSegment({
  index,
  color,
  progress,
}: {
  index: number;
  color: string;
  progress: SharedValue<number>;
}) {
  // Each arc is centred on its person's angle; rotate so it draws from the gap.
  const rotation = -90 - SEG_DEG / 2 + index * 120;
  const props = useAnimatedProps(() => ({ strokeDashoffset: SEG_LEN * (1 - progress.value) }));
  return (
    <G rotation={rotation} originX={C} originY={C}>
      <AnimatedCircle
        cx={C}
        cy={C}
        r={R}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={`${SEG_LEN} ${CIRC}`}
        animatedProps={props}
      />
    </G>
  );
}

/** A single sonar pulse ring that expands and fades on a loop. */
function PulseRing({ phase, color }: { phase: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: (1 - phase.value) * 0.32,
    transform: [{ scale: 0.62 + phase.value * 0.85 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pulse, { borderColor: color }, style]} />
  );
}

/**
 * The onboarding showpiece: three equal jade arcs draw themselves into a ring
 * while sonar pulses breathe outward and three avatars settle onto the ring at
 * equal points — the product's promise (a fair split) rendered as pure motion.
 * Honours Reduce Motion (everything resolves to its final, still state).
 */
export function SplitRing({ color }: { color: string }) {
  const p0 = useSharedValue(0);
  const p1 = useSharedValue(0);
  const p2 = useSharedValue(0);
  const pulseA = useSharedValue(0);
  const pulseB = useSharedValue(0);
  const core = useSharedValue(0);

  useEffect(() => {
    p0.value = withDelay(220, withTiming(1, segMotion));
    p1.value = withDelay(400, withTiming(1, segMotion));
    p2.value = withDelay(580, withTiming(1, segMotion));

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
    pulseA.value = loop(2800);
    pulseB.value = withDelay(1400, loop(2800));
    core.value = withRepeat(
      withTiming(1, {
        duration: 1900,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    );
  }, [p0, p1, p2, pulseA, pulseB, core]);

  const coreStyle = useAnimatedStyle(() => ({
    opacity: 0.5 + core.value * 0.5,
    transform: [{ scale: 0.85 + core.value * 0.3 }],
  }));

  const progress = [p0, p1, p2];

  return (
    <View style={styles.wrap} accessibilityLabel="Three people splitting a bill evenly">
      <PulseRing phase={pulseA} color={color} />
      <PulseRing phase={pulseB} color={color} />

      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        {[0, 1, 2].map((i) => (
          <ArcSegment key={i} index={i} color={color} progress={progress[i]} />
        ))}
      </Svg>

      {/* Breathing core dot — the billit. spark */}
      <Animated.View style={[styles.core, { backgroundColor: color }, coreStyle]} />

      {/* People settle onto the ring at equal points */}
      {PEOPLE.map((name, i) => {
        const angle = midAngleRad(i);
        const left = C + R * Math.cos(angle) - AVATAR / 2;
        const top = C + R * Math.sin(angle) - AVATAR / 2;
        return (
          <Animated.View
            key={name}
            entering={ZoomIn.delay(820 + i * 130)
              .duration(420)
              .reduceMotion(ReduceMotion.System)}
            style={[styles.avatar, { left, top }]}
          >
            <Avatar name={name} size="sm" />
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: R * 2,
    height: R * 2,
    borderRadius: R,
    borderWidth: 1.5,
  },
  core: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  avatar: {
    position: 'absolute',
    borderRadius: AVATAR / 2,
  },
});
