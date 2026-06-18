import { useEffect } from 'react';
import { Text, useWindowDimensions, View, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../theme';
import { formatCents, type Cents } from '../utils/money';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
// Two copies so a bump can roll a full revolution and land on the same digit
const SPIN_STRIP = [...DIGITS, ...DIGITS];
// Honors the system Reduce Motion setting: rolls become instant jumps
const ROLL_SPRING = { damping: 34, stiffness: 240, reduceMotion: ReduceMotion.System } as const;
const MAX_FONT_SCALE = 1.4;

interface AnimatedNumberProps {
  /** Money value in integer minor units */
  cents: Cents;
  /** One of the money text styles from the theme; must include lineHeight */
  textStyle?: TextStyle;
  color?: string;
  /** Currency/locale formatter; defaults to USD/en-US */
  format?: (cents: Cents) => string;
  /** VoiceOver reads the whole amount as one element */
  accessibilityLabel?: string;
  /** Increment this to make every digit do a playful hop (same roll feel) */
  bump?: number;
}

/**
 * Odometer-style money numeral. Each digit lives in its own clipped column of
 * 0–9 and springs vertically to the new digit, so changes read as a physical
 * roll rather than a swap. Digits that appear/disappear (e.g. $9 → $10) fade
 * and slide in while siblings glide to their new positions.
 */
export function AnimatedNumber({
  cents,
  textStyle,
  color,
  format = formatCents,
  accessibilityLabel,
  bump = 0,
}: AnimatedNumberProps) {
  const { typography, colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const style: TextStyle = {
    ...typography.display,
    ...textStyle,
    color: color ?? colors.textPrimary,
  };
  // Digit columns clip to a fixed height, so the clip must track Dynamic Type
  const effectiveScale = Math.min(fontScale, MAX_FONT_SCALE);
  const rowHeight = (style.lineHeight ?? (style.fontSize ?? 56) * 1.1) * effectiveScale;

  const formatted = format(Number.isSafeInteger(cents) ? cents : 0);
  const chars = formatted.split('');

  return (
    <Animated.View
      // Repositioning (e.g. the hero sliding up when the keypad opens) uses a
      // crisp ease-out — no spring bounce. The digit roll below stays springy.
      layout={LinearTransition.duration(200)
        .easing(Easing.out(Easing.cubic))
        .reduceMotion(ReduceMotion.System)}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? formatted}
    >
      <View style={{ flexDirection: 'row' }}>
        {chars.map((char, index) => {
          // Key from the right so the cents columns keep identity as digits grow
          const key = `${chars.length - index}-${/\d/.test(char) ? 'd' : char}`;
          return /\d/.test(char) ? (
            <DigitColumn
              key={key}
              digit={Number(char)}
              textStyle={style}
              height={rowHeight}
              bump={bump}
              index={index}
            />
          ) : (
            <Animated.Text
              key={key}
              entering={FadeInDown.springify()
                .damping(34)
                .stiffness(240)
                .reduceMotion(ReduceMotion.System)}
              exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
              style={[style, { height: rowHeight }]}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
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
  bump,
  index,
}: {
  digit: number;
  textStyle: TextStyle;
  height: number;
  bump: number;
  index: number;
}) {
  const offset = useSharedValue(-digit * height);

  useEffect(() => {
    offset.value = withSpring(-digit * height, ROLL_SPRING);
  }, [digit, height, offset]);

  // Easter egg: a staggered full odometer spin on each bump. The strip rolls a
  // whole revolution into the second copy, then resets to the first instantly.
  useEffect(() => {
    if (bump <= 0) return;
    const base = -digit * height;
    offset.value = withDelay(
      index * 45,
      withSequence(
        withTiming(base - 10 * height, {
          duration: 720,
          easing: Easing.inOut(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        }),
        withTiming(base, { duration: 0 }),
      ),
    );
    // Only react to bump changes — digit/height are captured at fire time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bump]);

  const rolling = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(34).stiffness(240).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
      style={{ height, overflow: 'hidden' }}
    >
      {/* Invisible digit reserves the column width (tabular nums = uniform) */}
      <Text style={[textStyle, { opacity: 0, height }]} maxFontSizeMultiplier={MAX_FONT_SCALE}>
        8
      </Text>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, rolling]}>
        {SPIN_STRIP.map((d, i) => (
          <Text
            key={`${i}-${d}`}
            style={[textStyle, { height }]}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {d}
          </Text>
        ))}
      </Animated.View>
    </Animated.View>
  );
}
