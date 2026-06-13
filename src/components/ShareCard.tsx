import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';
import { formatCents, type Cents } from '../utils/money';
import { Avatar } from './Avatar';

export interface ShareCardData {
  placeName: string | null;
  dateLabel: string;
  totalCents: Cents;
  tipCents: Cents;
  lines: { name: string; owesCents: Cents }[];
}

/**
 * The image receipt: a branded "who owes what" card rendered off the main
 * flow and captured with react-native-view-shot for the share sheet.
 * Always renders in the light palette so the exported image is consistent.
 */
export const ShareCard = forwardRef<
  View,
  { data: ShareCardData; format?: (cents: Cents) => string }
>(function ShareCard({ data, format = formatCents }, ref) {
  const { radii, spacing, typography } = useTheme();
  // Fixed light palette for the exported artifact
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

      <View style={{ gap: 2 }}>
        <Text style={[typography.label, { color: c.tertiary }]}>
          {data.placeName ?? 'Bill split'}
        </Text>
        <Text style={[typography.moneyMedium, { color: c.text }]}>
          {format(data.totalCents)}
          <Text style={[typography.subhead, { color: c.secondary }]}>
            {'  '}incl. {format(data.tipCents)} tip
          </Text>
        </Text>
      </View>

      <View style={[styles.divider, { backgroundColor: c.separator }]} />

      <View style={{ gap: spacing.md }}>
        {data.lines.map((line) => (
          <View key={line.name} style={styles.lineRow}>
            <View style={[styles.lineLeft, { gap: spacing.sm }]}>
              <Avatar name={line.name} size="sm" />
              <Text style={[typography.body, { color: c.text }]}>{line.name}</Text>
            </View>
            <Text style={[typography.moneySmall, { color: c.accent }]}>
              {format(line.owesCents)}
            </Text>
          </View>
        ))}
      </View>

      <Text style={[typography.footnote, styles.footer, { color: c.tertiary }]}>
        Split fairly with Billit
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 320,
    gap: 16,
    borderCurve: 'continuous',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footer: {
    textAlign: 'center',
  },
});
