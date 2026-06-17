import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts } from '../theme/tokens';

// ────────────────────────────────────────────────────────────────────────────
// WELCOME SCREEN KNOBS — tweak these
// ────────────────────────────────────────────────────────────────────────────
// Raise / lower the "billit." wordmark + tagline together.
//   negative = move UP,  positive = move DOWN,  0 = centered.
const WORDMARK_SHIFT = 0;
// How fast the wordmark + tagline fade in (ms).
const TEXT_FADE_MS = 550;
// The Continue button rising up from the bottom.
const BUTTON_DELAY_MS = 220; // wait before it starts
const BUTTON_RISE_MS = 600; // how long the slide-up takes
// NOTE: the rain video has NO delay in code — it plays the instant its file is
// ready. Any lag on first open is the 784KB clip streaming over the Expo tunnel;
// it's instant in a real build and after it caches once.
// ────────────────────────────────────────────────────────────────────────────

// Styled dark over the moody video regardless of the app theme.
const INK = '#0B0F0E';
const JADE = '#34D39B';
const ON_JADE = '#04130D';

/**
 * First-run welcome: a looping rain video behind a centred wordmark + tagline,
 * with a gradient rising from the bottom and a Continue button that slides up.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();

  const player = useVideoPlayer(require('../../assets/rain.mp4'), (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onDone();
  };

  return (
    <View style={[styles.root, { backgroundColor: INK }]}>
      <VideoView
        style={StyleSheet.absoluteFill}
        player={player}
        contentFit="cover"
        nativeControls={false}
        pointerEvents="none"
      />

      {/* Gradient rising from the bottom to just under the middle */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(11,15,14,0)', 'rgba(11,15,14,0.72)', 'rgba(11,15,14,0.96)']}
        locations={[0, 0.55, 1]}
        style={styles.gradient}
      />

      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 8 }]}>
        <View style={styles.center}>
          <Animated.View
            entering={FadeIn.duration(TEXT_FADE_MS).reduceMotion(ReduceMotion.System)}
            style={[styles.wordmarkGroup, { transform: [{ translateY: WORDMARK_SHIFT }] }]}
          >
            <Text
              style={[styles.wordmark, { fontFamily: fonts.brandBold }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
            >
              billit<Text style={{ color: JADE }}>.</Text>
            </Text>
            <Text style={styles.tagline} maxFontSizeMultiplier={1.4}>
              Split it. Share it. Settle up.
            </Text>
          </Animated.View>
        </View>

        <Animated.View
          entering={FadeInUp.delay(BUTTON_DELAY_MS)
            .duration(BUTTON_RISE_MS)
            .reduceMotion(ReduceMotion.System)}
        >
          <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="Continue">
            {({ pressed }) => (
              <View style={[styles.cta, { backgroundColor: pressed ? '#28B583' : JADE }]}>
                <Text style={[styles.ctaText, { color: ON_JADE }]}>Continue</Text>
                <Ionicons name="arrow-forward" size={19} color={ON_JADE} />
              </View>
            )}
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
  },
  content: { flex: 1, paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wordmarkGroup: { alignItems: 'center' },
  wordmark: { color: '#FFFFFF', fontSize: 46, letterSpacing: -0.6 },
  tagline: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
    marginTop: 12,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  ctaText: { fontSize: 17, fontWeight: '700' },
});
