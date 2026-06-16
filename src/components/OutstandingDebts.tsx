import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { groupDebts, settlePerson, type DebtGroup, type Iou } from '../storage/ledger';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { Avatar } from './Avatar';

interface OutstandingDebtsProps {
  ious: Iou[];
  /** Called after a debt is settled so the parent can reload the ledger */
  onChanged: () => void;
}

/**
 * "Who still owes you" — a calm running tab built from saved splits you paid
 * for. Tap a person to send a nudge or mark them settled. Shows a warm empty
 * state before there's anything to track.
 */
export function OutstandingDebts({ ious, onChanged }: OutstandingDebtsProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const groups = groupDebts(ious);

  if (groups.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View
          style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt, borderRadius: radii.xl }]}
        >
          <Ionicons name="receipt-outline" size={26} color={colors.accent} />
        </View>
        <Text style={[typography.headline, { color: colors.textPrimary }]}>No IOUs yet</Text>
        <Text style={[typography.footnote, styles.emptyBody, { color: colors.textTertiary }]}>
          Save a bill you covered and everyone&apos;s share lands here as a gentle running tab —
          kept only on your phone.
        </Text>
      </View>
    );
  }

  // Header total uses whichever currency you're owed the most in
  const byCurrency = new Map<string, number>();
  for (const g of groups) {
    byCurrency.set(g.currencyCode, (byCurrency.get(g.currencyCode) ?? 0) + g.totalCents);
  }
  const [headerCurrency, headerTotal] = [...byCurrency.entries()].sort((a, b) => b[1] - a[1])[0];
  const peopleLabel = `${groups.length} ${groups.length === 1 ? 'person' : 'people'}`;

  const remind = (g: DebtGroup) => {
    const amount = formatMinorUnits(g.totalCents, g.currencyCode);
    const where = g.lastPlace ? ` from ${g.lastPlace}` : '';
    Share.share({
      message: `Hey ${g.name.split(' ')[0]} — you owe me ${amount}${where}. No rush! 🙂 (via Billit)`,
    }).catch(() => {});
  };

  const settle = (g: DebtGroup) => {
    settlePerson(g.name, g.currencyCode)
      .then(() => onChanged())
      .catch(() => {});
  };

  const onPressGroup = (g: DebtGroup) => {
    const amount = formatMinorUnits(g.totalCents, g.currencyCode);
    const detail = g.lastPlace
      ? `From ${g.lastPlace}${g.count > 1 ? ` + ${g.count - 1} more` : ''}`
      : `Across ${g.count} ${g.count === 1 ? 'split' : 'splits'}`;
    Alert.alert(`${g.name} owes you ${amount}`, detail, [
      { text: 'Send a reminder', onPress: () => remind(g) },
      { text: 'Mark as settled', style: 'destructive', onPress: () => settle(g) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.header}>
        <Text style={[typography.label, { color: colors.textTertiary }]}>Still owed to you</Text>
        <Text style={[typography.subhead, { color: colors.textTertiary }]}>{peopleLabel}</Text>
      </View>

      <Text style={[typography.moneyMedium, { color: colors.accent }]}>
        {formatMinorUnits(headerTotal, headerCurrency)}
      </Text>

      <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
        {groups.map((g) => (
          <Pressable
            key={`${g.name}|${g.currencyCode}`}
            onPress={() => onPressGroup(g)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                borderRadius: radii.lg,
                paddingVertical: spacing.sm + 2,
                paddingHorizontal: spacing.md,
                gap: spacing.md,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${g.name} owes you ${formatMinorUnits(g.totalCents, g.currencyCode)}`}
          >
            <Avatar name={g.name} />
            <View style={styles.rowText}>
              <Text
                style={[typography.subhead, { color: colors.textPrimary, fontWeight: '600' }]}
                numberOfLines={1}
              >
                {g.name}
              </Text>
              <Text style={[typography.footnote, { color: colors.textTertiary }]} numberOfLines={1}>
                {g.lastPlace ? g.lastPlace : `${g.count} ${g.count === 1 ? 'split' : 'splits'}`}
              </Text>
            </View>
            <Text style={[typography.moneySmall, { color: colors.accent }]}>
              {formatMinorUnits(g.totalCents, g.currencyCode)}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderCurve: 'continuous',
  },
  rowText: { flex: 1 },
  emptyWrap: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    marginBottom: 4,
  },
  emptyBody: { textAlign: 'center', lineHeight: 19 },
});
