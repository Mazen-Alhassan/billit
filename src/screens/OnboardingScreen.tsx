import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { fonts } from '../theme/tokens';

interface Feature {
  title: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    title: 'Split it fairly',
    body: 'Even, by item, or by share — every split lands to the exact cent.',
  },
  {
    title: 'Share in a tap',
    body: 'Send everyone what they owe as a text or a clean image card.',
  },
  {
    title: 'Never forget a tab',
    body: 'Bills you cover become IOUs, so you always know who owes you.',
  },
  {
    title: 'Yours alone',
    body: 'No ads, no account, no tracking. Everything stays on your phone.',
  },
];

/**
 * First-run welcome: a plain, honest rundown of what Billit does and a single
 * call to action. No motion — just the features, stated clearly.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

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
          paddingTop: insets.top + spacing.xl,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
          paddingHorizontal: spacing.xl,
        },
      ]}
    >
      <View style={styles.header}>
        <Text
          style={[styles.wordmark, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
        >
          billit<Text style={{ color: colors.accent }}>.</Text>
        </Text>
        <Text
          style={[styles.headline, { color: colors.textPrimary, fontFamily: fonts.brandBold }]}
          maxFontSizeMultiplier={1.3}
        >
          The calm way to split the bill.
        </Text>
      </View>

      <View style={[styles.features, { gap: spacing.xl }]}>
        {FEATURES.map((f) => (
          <View
            key={f.title}
            style={styles.featureText}
            accessible
            accessibilityLabel={`${f.title}. ${f.body}`}
          >
            <Text
              style={[typography.headline, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.5}
            >
              {f.title}
            </Text>
            <Text
              style={[typography.subhead, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.5}
            >
              {f.body}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="Start splitting">
          {({ pressed }) => (
            <View
              style={[
                styles.cta,
                {
                  backgroundColor: pressed ? colors.accentPressed : colors.accent,
                  borderRadius: radii.pill,
                },
              ]}
            >
              <Text style={[typography.headline, { color: colors.onAccent, fontWeight: '700' }]}>
                Split your first bill
              </Text>
              <Ionicons name="arrow-forward" size={19} color={colors.onAccent} />
            </View>
          )}
        </Pressable>
        <Text
          style={[typography.footnote, styles.fineprint, { color: colors.textTertiary }]}
          maxFontSizeMultiplier={1.4}
        >
          Free · No account · No ads
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { gap: 10 },
  wordmark: { fontSize: 22, letterSpacing: -0.3 },
  headline: { fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  features: { flex: 1, justifyContent: 'center' },
  featureText: { gap: 3 },
  footer: { gap: 14 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 17,
    borderCurve: 'continuous',
  },
  fineprint: { textAlign: 'center' },
});
