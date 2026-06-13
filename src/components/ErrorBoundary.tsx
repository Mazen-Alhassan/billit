import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * App-wide safety net. A render error anywhere below this boundary shows a
 * calm, on-brand recovery screen instead of a white crash — and a "Try again"
 * that remounts the subtree. Billit collects nothing, so nothing is reported
 * anywhere; in dev we log to the console only.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (__DEV__) {
      console.error('Billit caught a render error:', error);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) return <Fallback onReset={this.reset} />;
    return this.props.children;
  }
}

/** Functional fallback so it can read the active theme (ThemeProvider sits above). */
function Fallback({ onReset }: { onReset: () => void }) {
  const { colors, spacing, radii, typography } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.background, padding: spacing.xl }]}>
      <Text style={[typography.heading, { color: colors.textPrimary }]}>
        Something went sideways
      </Text>
      <Text style={[typography.body, styles.body, { color: colors.textSecondary }]}>
        Billit hit an unexpected snag. Your saved bills are safe on your phone — nothing left the
        device.
      </Text>
      <Pressable
        onPress={onReset}
        accessibilityRole="button"
        style={[styles.btn, { backgroundColor: colors.accent, borderRadius: radii.md }]}
      >
        <Text style={[typography.headline, { color: colors.onAccent }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  body: { textAlign: 'center', maxWidth: 320 },
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderCurve: 'continuous',
    marginTop: 8,
  },
});
