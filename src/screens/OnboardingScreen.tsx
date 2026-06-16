import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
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

import { AnimatedNumber } from '../components/AnimatedNumber';
import { GlowOrb } from '../components/GlowOrb';
import { LivingGlow } from '../components/LivingGlow';
import { useTheme } from '../theme';
import { fonts } from '../theme/tokens';
import { formatCents } from '../utils/money';

const DEMO_TOTAL = 8400; // $84.00
const PER_PERSON = formatCents(DEMO_TOTAL / 3); // $28.00

const VALUES = ['Instant', 'Ad-free', 'Splits fairly'];

/**
 * First-run welcome. The hero is a glowing pulse of jade light with the app's
 * signature odometer rolling up a real total, then revealing the fair per-person
 * share — the product itself, not stock decoration. Ambient glow fills the
 * screen. Reduce Motion safe; fully labeled.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { colors, spacing, radii, typography, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  const [cents, setCents] = useState(0);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setCents(DEMO_TOTAL), 500);
    const t2 = setTimeout(() => setShowShare(true), 1550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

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
    opacity: 0.16 + aura.value * 0.2,
    transform: [{ scale: 1.03 + aura.value * 0.05 }],
  }));

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onDone();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Ambient jade glow filling the lower half */}
      <LivingGlow color={colors.accent} alpha={scheme === 'dark' ? 0.14 : 0.09} height="58%" />

      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.lg),
            paddingHorizontal: spacing.xl,
          },
        ]}
      >
        <Animated.Text
          entering={FadeInDown.duration(440).reduceMotion(ReduceMotion.System)}
          style={[styles.wordmark, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
        >
          billit<Text style={{ color: colors.accent }}>.</Text>
        </Animated.Text>

        <View style={styles.stage}>
          <GlowOrb color={colors.accent}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
            <AnimatedNumber cents={cents} />
            <View style={styles.shareLine}>
              {showShare ? (
                <Animated.Text
                  entering={FadeIn.duration(460).reduceMotion(ReduceMotion.System)}
                  style={[typography.moneySmall, { color: colors.accent }]}
                  accessibilityLabel={`Split three ways, ${PER_PERSON} each`}
                >
                  {`÷ 3      ·      ${PER_PERSON} each`}
                </Animated.Text>
              ) : null}
            </View>
          </GlowOrb>

          <Animated.Text
            entering={FadeInDown.delay(260).duration(460).reduceMotion(ReduceMotion.System)}
            style={[styles.headline, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
            maxFontSizeMultiplier={1.3}
          >
            Split any bill in seconds.
          </Animated.Text>

          <Animated.View
            entering={FadeInDown.delay(420).duration(460).reduceMotion(ReduceMotion.System)}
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
          entering={FadeInUp.delay(900).duration(480).reduceMotion(ReduceMotion.System)}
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
                  <Text
                    style={[typography.headline, { color: colors.onAccent, fontWeight: '700' }]}
                  >
                    Start splitting
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
          <Text
            style={[typography.footnote, styles.reassurance, { color: colors.textTertiary }]}
            maxFontSizeMultiplier={1.4}
          >
            No account. No tracking. Everything stays on your phone.
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  wordmark: { fontSize: 24, letterSpacing: -0.3 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  shareLine: { height: 24, justifyContent: 'center', marginTop: 4 },
  headline: {
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginTop: 4,
  },
  valuesRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  valueItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  ctaWrap: { justifyContent: 'center' },
  aura: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cta: {
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  reassurance: { textAlign: 'center', marginTop: 14 },
});
