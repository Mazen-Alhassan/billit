import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme';

/** Scrollable page scaffold for the design-system screens. */
export function DemoPage({
  title,
  subtitle,
  scrollY = 0,
  children,
}: {
  title: string;
  subtitle: string;
  scrollY?: number;
  children: React.ReactNode;
}) {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const ref = useRef<ScrollView>(null);

  // Deep-link-driven scroll position so any section can be screenshotted
  useEffect(() => {
    if (scrollY > 0) {
      const id = setTimeout(() => ref.current?.scrollTo({ y: scrollY, animated: false }), 80);
      return () => clearTimeout(id);
    }
  }, [scrollY]);

  return (
    <ScrollView
      ref={ref}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: Math.max(insets.top, spacing.xl) + spacing.lg,
        paddingHorizontal: spacing.xl,
        paddingBottom: 120,
        gap: spacing.xl,
      }}
    >
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[typography.subhead, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
      {children}
    </ScrollView>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={[typography.label, { color: colors.textTertiary }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Row({ children, wrap = false }: { children: React.ReactNode; wrap?: boolean }) {
  const { spacing } = useTheme();
  return <View style={[styles.row, { gap: spacing.sm }, wrap && styles.wrap]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrap: {
    flexWrap: 'wrap',
  },
});
