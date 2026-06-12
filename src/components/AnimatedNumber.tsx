import { useEffect } from 'react';
import { Text, View, type TextStyle } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '../theme';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ROLL_SPRING = { damping: 26, stiffness: 240 } as const;

interface AnimatedNumberProps {
  /** Money value in dollars */
  value: number;
  /** One of the money text styles from the theme; must include lineHeight */
  textStyle?: TextStyle;
  color?: string;
}

/**
 * Odometer-style money numeral. Each digit lives in its own clipped column of
 * 0–9 and springs vertically to the new digit, so changes read as a physical
 * roll rather than a swap. Digits that appear/disappear (e.g. $9 → $10) fade
 * and slide in while siblings glide to their new positions.
 */
export function AnimatedNumber({ value, textStyle, color }: AnimatedNumberProps) {
  const { typography, colors } = useTheme();
  const style: TextStyle = {
    ...typography.display,
    ...textStyle,
    color: color ?? colors.textPrimary,
  };
  const rowHeight = style.lineHeight ?? (style.fontSize ?? 56) * 1.1;

  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number.isFinite(value) ? value : 0);

  const chars = formatted.split('');

  return (
    <Animated.View layout={LinearTransition.springify().damping(26).stiffness(240)}>
      <View style={{ flexDirection: 'row' }}>
        {chars.map((char, index) => {
          // Key from the right so the cents columns keep identity as digits grow
          const key = `${chars.length - index}-${/\d/.test(char) ? 'd' : char}`;
          return /\d/.test(char) ? (
            <DigitColumn key={key} digit={Number(char)} textStyle={style} height={rowHeight} />
          ) : (
            <Animated.Text
              key={key}
              entering={FadeInDown.springify().damping(26).stiffness(240)}
              exiting={FadeOut.duration(120)}
              style={[style, { height: rowHeight }]}
            >
              {char}
            </Animated.Text>
          );
        })}
      </View>
    </Animated.View>
  );
}

function DigitColumn({
  digit,
  textStyle,
  height,
}: {
  digit: number;
  textStyle: TextStyle;
  height: number;
}) {
  const offset = useSharedValue(-digit * height);

  useEffect(() => {
    offset.value = withSpring(-digit * height, ROLL_SPRING);
  }, [digit, height, offset]);

  const rolling = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(26).stiffness(240)}
      exiting={FadeOut.duration(120)}
      style={{ height, overflow: 'hidden' }}
    >
      {/* Invisible digit reserves the column width (tabular nums = uniform) */}
      <Text style={[textStyle, { opacity: 0, height }]}>8</Text>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, rolling]}>
        {DIGITS.map((d) => (
          <Text key={d} style={[textStyle, { height }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </Animated.View>
  );
}
