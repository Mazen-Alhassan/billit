import {
  ReduceMotion,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

// Press feedback is subtle and brief; critically damped so it doesn't overshoot
const PRESS_SPRING = { dampingRatio: 1, duration: 180, reduceMotion: ReduceMotion.System } as const;

/**
 * Shared press feel for every tappable element: a quick, springy scale-down.
 * Returns handlers to spread onto a Pressable and a style for an Animated.View.
 */
export function usePressScale(pressedScale = 0.96) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - pressedScale) }],
  }));

  return {
    animatedStyle,
    onPressIn: () => {
      pressed.value = withSpring(1, PRESS_SPRING);
    },
    onPressOut: () => {
      pressed.value = withSpring(0, PRESS_SPRING);
    },
  };
}
