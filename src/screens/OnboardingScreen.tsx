import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts } from '../theme/tokens';

// ────────────────────────────────────────────────────────────────────────────
// WELCOME SCREEN KNOBS — tweak these
// ────────────────────────────────────────────────────────────────────────────
// Raise / lower the "billit." wordmark + tagline TOGETHER. neg = UP, pos = DOWN.
const WORDMARK_SHIFT = 10;
// Raise / lower ONLY the tagline, relative to the wordmark. neg = UP (closer to
// the wordmark), pos = DOWN (further away).
const TAGLINE_SHIFT = -10;
// How fast the wordmark + tagline fade in (ms).
const TEXT_FADE_MS = 400;
// The Continue button rising up from the bottom.
const BUTTON_DELAY_MS = 220; // wait before it starts
const BUTTON_RISE_MS = 600; // how long the slide-up takes
// Fade-out when you tap Continue (before the app appears).
const EXIT_FADE_MS = 280;
// The rain video easing in once it's actually ready (masks the load). Bigger =
// gentler. The video has no scripted delay — this just smooths its arrival.
const GIF_FADE_MS = 650;
// Peak volume of the looping rainforest ambience (0–1). It fades in with the
// video and out on Continue. Plays only when the ringer is on (respects silent).
const AMBIENCE_VOLUME = 0.6;
// ────────────────────────────────────────────────────────────────────────────

// Styled dark over the moody video regardless of the app theme.
const INK = '#0B0F0E';
const JADE = '#34D39B';
const ON_JADE = '#04130D';

/**
 * First-run welcome: a looping rain video behind a centred wordmark + tagline,
 * with a gradient rising from the bottom and a Continue button that slides up.
 * The video fades in when ready; tapping Continue fades the whole screen out.
 */
export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();

  const player = useVideoPlayer(require('../../assets/rain.mp4'), (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // Fade the video in the moment it's ready (with a fallback so it always shows)
  const [videoReady, setVideoReady] = useState(false);
  useEffect(() => {
    const sub = player.addListener('statusChange', (payload) => {
      if (payload.status === 'readyToPlay') setVideoReady(true);
    });
    const fallback = setTimeout(() => setVideoReady(true), 1500);
    return () => {
      sub.remove();
      clearTimeout(fallback);
    };
  }, [player]);

  const videoOpacity = useSharedValue(0);
  useEffect(() => {
    if (videoReady) {
      videoOpacity.value = withTiming(1, {
        duration: GIF_FADE_MS,
        reduceMotion: ReduceMotion.System,
      });
    }
  }, [videoReady, videoOpacity]);
  const videoStyle = useAnimatedStyle(() => ({ opacity: videoOpacity.value }));

  // Fade the whole screen out on Continue, then hand off to the app
  const exit = useSharedValue(1);
  const rootStyle = useAnimatedStyle(() => ({ opacity: exit.value }));
  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    exit.value = withTiming(
      0,
      { duration: EXIT_FADE_MS, reduceMotion: ReduceMotion.System },
      (done) => {
        if (done) runOnJS(onDone)();
      },
    );
  };

  // Looping rainforest ambience: start silent, then track the video's fade-in
  // and the exit fade so the sound rises with the rain and falls on Continue.
  const ambient = useAudioPlayer(require('../../assets/rainforest.m4a'));
  useEffect(() => {
    ambient.loop = true;
    ambient.volume = 0;
    ambient.play();
  }, [ambient]);
  const setAmbientVolume = useCallback(
    (v: number) => {
      ambient.volume = v;
    },
    [ambient],
  );
  useAnimatedReaction(
    () => videoOpacity.value * exit.value,
    (v) => {
      runOnJS(setAmbientVolume)(v * AMBIENCE_VOLUME);
    },
  );

  return (
    <Animated.View style={[styles.root, { backgroundColor: INK }, rootStyle]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, videoStyle]}>
        <VideoView
          style={StyleSheet.absoluteFill}
          player={player}
          contentFit="cover"
          nativeControls={false}
        />
      </Animated.View>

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
            <Text
              style={[styles.tagline, { transform: [{ translateY: TAGLINE_SHIFT }] }]}
              maxFontSizeMultiplier={1.4}
            >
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
    </Animated.View>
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
