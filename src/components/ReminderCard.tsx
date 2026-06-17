import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';
import { Avatar } from './Avatar';

export interface ReminderCardData {
  name: string;
  /** Pre-formatted amount, e.g. "$28.00" */
  amount: string;
  place: string | null;
  dateLabel: string;
}

/**
 * A small branded "you owe me" note, captured with react-native-view-shot and
 * shared as an image. Always light palette so the exported picture is consistent.
 */
export const ReminderCard = forwardRef<View, { data: ReminderCardData }>(function ReminderCard(
  { data },
  ref,
) {
  const { radii, spacing, typography } = useTheme();
  const c = {
    surface: '#FFFFFF',
    text: '#141A17',
    secondary: '#5B6963',
    tertiary: '#93A09A',
    separator: '#E2E8E5',
    accent: '#0F8A62',
  };

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.card,
        { backgroundColor: c.surface, borderRadius: radii.lg, padding: spacing.xl },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.heading, { color: c.text }]}>
          billit<Text style={{ color: c.accent }}>.</Text>
        </Text>
        <Text style={[typography.footnote, { color: c.tertiary }]}>{data.dateLabel}</Text>
      </View>

      <View style={styles.body}>
        <Avatar name={data.name} size="lg" />
        <Text style={[typography.headline, { color: c.text }]}>{data.name}</Text>
        <Text style={[typography.label, { color: c.tertiary }]}>owes you</Text>
        <Text style={[typography.moneyMedium, { color: c.accent }]}>{data.amount}</Text>
        {data.place ? (
          <Text style={[typography.footnote, { color: c.tertiary }]}>for {data.place}</Text>
        ) : null}
      </View>

      <Text style={[typography.footnote, styles.footer, { color: c.tertiary }]}>
        Settle up · billit.
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { width: 300, gap: 18, borderCurve: 'continuous' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  body: { alignItems: 'center', gap: 7 },
  footer: { textAlign: 'center' },
});
