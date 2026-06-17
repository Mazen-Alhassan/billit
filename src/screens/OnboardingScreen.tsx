import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts } from '../theme/tokens';

// This welcome sits over a moody video, so it's styled dark regardless of the
// app theme.
const INK = '#0B0F0E'; // deep base the bottom gradient resolves to
const JADE = '#34D39B'; // bright jade for the dot + button (reads on the video)
const ON_JADE = '#04130D';

/**
 * First-run welcome: a looping rain video behind a centred wordmark, with a
 * gradient rising from the bottom and a Continue button that slides up in.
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
          <Animated.Text
            entering={FadeIn.duration(700).reduceMotion(ReduceMotion.System)}
            style={[styles.wordmark, { fontFamily: fonts.brandBold }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
          >
            billit<Text style={{ color: JADE }}>.</Text>
          </Animated.Text>
        </View>

        <Animated.View
          entering={FadeInUp.delay(350).duration(650).reduceMotion(ReduceMotion.System)}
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
  wordmark: { color: '#FFFFFF', fontSize: 46, letterSpacing: -0.6 },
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
