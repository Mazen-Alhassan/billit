import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 46;
const R = 18;
const STROKE = 3.5;
const CIRC = 2 * Math.PI * R;
const C = SIZE / 2;

interface PullToResetProps {
  /** Live pull distance in px (0 when not pulling) */
  pull: SharedValue<number>;
  /** Distance at which releasing triggers a reset */
  threshold: number;
  /** True once the threshold is crossed (drives the label + colour) */
  ready: boolean;
}

/**
 * Pull-to-reset affordance: a ring that fills as you drag the screen down and a
 * refresh glyph that rotates with it. Crossing the threshold flips the label to
 * "Release to reset". Purely presentational — the parent owns the gesture.
 */
export function PullToReset({ pull, threshold, ready }: PullToResetProps) {
  const { colors, typography } = useTheme();

  const wrapStyle = useAnimatedStyle(() => {
    const p = pull.value;
    return {
      opacity: interpolate(p, [0, 14, threshold], [0, 0.5, 1], 'clamp'),
      transform: [
        { translateY: interpolate(p, [0, threshold], [-6, 6], 'clamp') },
        { scale: interpolate(p, [0, threshold], [0.8, 1], 'clamp') },
      ],
    };
  });

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(pull.value, [0, threshold], [0, 180], 'clamp')}deg` }],
  }));

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRC * (1 - Math.min(pull.value / threshold, 1)),
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, wrapStyle]}>
      <View style={styles.ring}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={C} cy={C} r={R} stroke={colors.separator} strokeWidth={STROKE} fill="none" />
          <AnimatedCircle
            cx={C}
            cy={C}
            r={R}
            stroke={colors.accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={CIRC}
            animatedProps={ringProps}
            // start the fill from the top
            transform={`rotate(-90 ${C} ${C})`}
          />
        </Svg>
        <Animated.View style={[styles.icon, iconStyle]}>
          <Ionicons name="refresh" size={18} color={colors.accent} />
        </Animated.View>
      </View>
      <Text style={[typography.label, { color: ready ? colors.accent : colors.textTertiary }]}>
        {ready ? 'Release to reset' : 'Pull to reset'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  icon: { position: 'absolute' },
});
