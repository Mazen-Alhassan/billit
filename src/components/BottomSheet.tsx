import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';

// Smooth, no-overshoot entrance (dampingRatio 1 = critically damped, no bounce)
const SHEET_SPRING = { dampingRatio: 1, duration: 380, reduceMotion: ReduceMotion.System } as const;
const SHEET_CLOSE = { duration: 200, reduceMotion: ReduceMotion.System } as const;
const DRAG_RESET = { dampingRatio: 1, duration: 260, reduceMotion: ReduceMotion.System } as const;
// Drag this far down (or flick) to dismiss
const CLOSE_DISTANCE = 80;
const CLOSE_VELOCITY = 0.5;

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /**
   * Slide the whole sheet down by this many px (by trimming its bottom
   * padding). Capped so the content never goes under the home indicator.
   */
  dropBy?: number;
}

/**
 * Modal bottom sheet: scrim fades in while the sheet glides up from the bottom
 * edge (no bounce). Drag the handle down to dismiss, or tap the scrim. Lifts
 * above the keyboard so text inputs stay visible.
 */
export function BottomSheet({ visible, onClose, children, dropBy = 0 }: BottomSheetProps) {
  const { colors, radii, spacing, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0); // 0 = closed, 1 = open
  const dragY = useSharedValue(0); // live downward drag offset

  // Keep the latest onClose for the (stable) PanResponder closures
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Mount immediately when opening so the entrance animation has a target
  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (visible) {
      dragY.value = 0;
      progress.value = withSpring(1, SHEET_SPRING);
    } else {
      progress.value = withTiming(0, SHEET_CLOSE, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [visible, progress, dragY]);

  const panResponder = useRef(
    PanResponder.create({
      // Claim the touch as soon as it lands on the handle, and keep claiming
      // any downward drag — makes the swipe-to-dismiss reliable.
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 2,
      onPanResponderMove: (_, g) => {
        dragY.value = Math.max(0, g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > CLOSE_DISTANCE || g.vy > CLOSE_VELOCITY) {
          onCloseRef.current();
        } else {
          dragY.value = withSpring(0, DRAG_RESET);
        }
      },
      onPanResponderTerminate: () => {
        dragY.value = withSpring(0, DRAG_RESET);
      },
    }),
  ).current;

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * screenHeight * 0.5 + dragY.value }],
  }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderTopLeftRadius: radii.xl,
              borderTopRightRadius: radii.xl,
              // Never run under the status bar / notch; scroll if taller
              maxHeight: screenHeight - insets.top - spacing.xl,
            },
            shadows.floating,
            sheetStyle,
          ]}
        >
          {/* Drag handle — swipe down anywhere on this strip to dismiss */}
          <View
            {...panResponder.panHandlers}
            style={styles.grabberZone}
            accessibilityRole="adjustable"
            accessibilityLabel="Drag down to close"
          >
            <View style={[styles.grabber, { backgroundColor: colors.separator }]} />
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            contentContainerStyle={{
              paddingHorizontal: spacing.xl,
              // Trimming bottom padding slides the whole (bottom-anchored) sheet
              // down; never trim past the home-indicator inset.
              paddingBottom: Math.max(insets.bottom, insets.bottom + spacing.xl - dropBy),
            }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderCurve: 'continuous',
  },
  grabberZone: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
    paddingBottom: 14,
    minHeight: 44,
  },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
  },
});
