import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { useTheme } from '../theme';
import { fonts } from '../theme/tokens';

interface Pillar {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}

const PILLARS: Pillar[] = [
  { icon: 'flash', title: 'Instant', body: 'No sign-up, no loading. Open it, split it, done.' },
  { icon: 'leaf', title: 'Ad-free, forever', body: 'No ads, no trackers, nothing to dismiss.' },
  {
    icon: 'git-compare',
    title: 'Splits fairly',
    body: 'Even, by item, or by share — down to the last cent.',
  },
];

/**
 * The 3-second first-run welcome: one calm screen that states the pitch
 * (instant · ad-free · splits fairly) and gets out of the way. Staggered
 * reveal respects Reduce Motion; every element carries a VoiceOver label.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const enter = (delay: number) =>
    FadeInDown.duration(420).delay(delay).reduceMotion(ReduceMotion.System);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.huge,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
          paddingHorizontal: spacing.xl,
        },
      ]}
    >
      <Animated.View entering={FadeInUp.duration(420).reduceMotion(ReduceMotion.System)}>
        <Text
          style={[typography.title, { color: colors.textPrimary }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.6}
        >
          billit<Text style={{ color: colors.accent }}>.</Text>
        </Text>
      </Animated.View>

      <View style={styles.middle}>
        <Animated.Text
          entering={enter(80)}
          style={[styles.hero, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
          maxFontSizeMultiplier={1.4}
        >
          Split the bill in seconds.
        </Animated.Text>

        <View style={[styles.pillars, { gap: spacing.lg }]}>
          {PILLARS.map((pillar, index) => (
            <Animated.View
              key={pillar.title}
              entering={enter(220 + index * 130)}
              style={[styles.pillar, { gap: spacing.md }]}
              accessible
              accessibilityLabel={`${pillar.title}. ${pillar.body}`}
            >
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: colors.accentSoft, borderRadius: radii.md },
                ]}
              >
                <Ionicons name={pillar.icon} size={22} color={colors.accent} />
              </View>
              <View style={styles.pillarText}>
                <Text
                  style={[typography.headline, { color: colors.textPrimary }]}
                  maxFontSizeMultiplier={1.6}
                >
                  {pillar.title}
                </Text>
                <Text
                  style={[typography.subhead, { color: colors.textSecondary }]}
                  maxFontSizeMultiplier={1.6}
                >
                  {pillar.body}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View entering={enter(620)}>
        <Button
          title="Start splitting"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            onDone();
          }}
        />
        <Text
          style={[typography.footnote, styles.reassurance, { color: colors.textTertiary }]}
          maxFontSizeMultiplier={1.6}
        >
          Everything stays on your phone.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  middle: { flex: 1, justifyContent: 'center', gap: 32 },
  hero: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  pillars: {},
  pillar: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  pillarText: { flex: 1, gap: 2 },
  reassurance: { textAlign: 'center', marginTop: 12 },
});
