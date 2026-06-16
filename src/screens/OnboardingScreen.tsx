import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SplitRing } from '../components/SplitRing';
import { useTheme } from '../theme';
import { fonts } from '../theme/tokens';

const VALUES = ['Instant', 'Ad-free', 'Splits fairly'];

/**
 * First-run welcome. A single, self-playing screen: the "fair split" ring
 * animates in as the centrepiece, the pitch lands in one confident line, and a
 * glowing call-to-action gets out of the way. Reduce Motion safe; fully labeled.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  // Breathing aura behind the call-to-action
  const aura = useSharedValue(0);
  useEffect(() => {
    aura.value = withRepeat(
      withTiming(1, {
        duration: 2200,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      }),
      -1,
      true,
      undefined,
      ReduceMotion.System,
    );
  }, [aura]);
  const auraStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + aura.value * 0.22,
    transform: [{ scale: 1.02 + aura.value * 0.06 }],
  }));

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onDone();
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
          paddingHorizontal: spacing.xl,
        },
      ]}
    >
      <Animated.Text
        entering={FadeInDown.duration(420).reduceMotion(ReduceMotion.System)}
        style={[styles.wordmark, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.4}
      >
        billit<Text style={{ color: colors.accent }}>.</Text>
      </Animated.Text>

      <View style={styles.stage}>
        <Animated.View entering={FadeIn.duration(500).reduceMotion(ReduceMotion.System)}>
          <SplitRing color={colors.accent} />
        </Animated.View>

        <Animated.Text
          entering={FadeInDown.delay(360).duration(460).reduceMotion(ReduceMotion.System)}
          style={[styles.headline, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
          maxFontSizeMultiplier={1.3}
        >
          Split any bill in seconds.
        </Animated.Text>

        <Animated.Text
          entering={FadeInDown.delay(480).duration(460).reduceMotion(ReduceMotion.System)}
          style={[styles.subline, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={1.4}
        >
          Fair to the cent. Ad-free. Yours alone.
        </Animated.Text>

        <Animated.View
          entering={FadeInDown.delay(620).duration(460).reduceMotion(ReduceMotion.System)}
          style={styles.valuesRow}
          accessibilityLabel={VALUES.join(', ')}
        >
          {VALUES.map((v, i) => (
            <View key={v} style={styles.valueItem}>
              {i > 0 ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
              <Text
                style={[typography.subhead, { color: colors.textSecondary, fontWeight: '600' }]}
                maxFontSizeMultiplier={1.3}
              >
                {v}
              </Text>
            </View>
          ))}
        </Animated.View>
      </View>

      <Animated.View
        entering={FadeInUp.delay(1080).duration(480).reduceMotion(ReduceMotion.System)}
      >
        <View style={styles.ctaWrap}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.aura,
              { backgroundColor: colors.accent, borderRadius: radii.md },
              auraStyle,
            ]}
          />
          <Pressable
            onPress={start}
            accessibilityRole="button"
            accessibilityLabel="Start splitting"
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.cta,
                  {
                    backgroundColor: pressed ? colors.accentPressed : colors.accent,
                    borderRadius: radii.md,
                  },
                ]}
              >
                <Text style={[typography.headline, { color: colors.onAccent, fontWeight: '700' }]}>
                  Start splitting
                </Text>
              </View>
            )}
          </Pressable>
        </View>
        <Text
          style={[typography.footnote, styles.reassurance, { color: colors.textTertiary }]}
          maxFontSizeMultiplier={1.5}
        >
          No account. No tracking. Everything stays on your phone.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  wordmark: { fontSize: 24, letterSpacing: -0.3 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  headline: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
    textAlign: 'center',
    marginTop: 28,
  },
  subline: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  valuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  valueItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  ctaWrap: { justifyContent: 'center' },
  aura: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cta: {
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  reassurance: { textAlign: 'center', marginTop: 14 },
});
