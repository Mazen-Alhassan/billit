import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { LinearTransition, ReduceMotion, SlideOutRight } from 'react-native-reanimated';
import { captureRef } from 'react-native-view-shot';

import { syncReminders } from '../reminders/notifications';
import { groupDebts, settlePerson, type DebtGroup, type Iou } from '../storage/ledger';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ReminderCard } from './ReminderCard';

interface OutstandingDebtsProps {
  ious: Iou[];
  /** Called after a debt is settled so the parent can reload the ledger */
  onChanged: () => void;
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Keep the nudge light, not nag-y: a random friendly closer + emoji each time.
const FUN_EMOJI = [
  '🙂',
  '😄',
  '😅',
  '🤝',
  '🙏',
  '🫶',
  '✨',
  '🍕',
  '🍻',
  '😎',
  '🤙',
  '🥹',
  '🎉',
  '🪙',
  '🧾',
  '🫡',
  '💸',
  '🤗',
  '🙃',
  '😇',
];
const CLOSERS = [
  'No rush!',
  'Whenever you get a sec.',
  'No worries at all.',
  'Easy whenever.',
  'Pay me in snacks if you want.',
];
const sample = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/**
 * "Who still owes you" — a calm running tab built from saved splits you paid
 * for. Tap a person for an on-brand sheet: nudge them by text or image, or mark
 * them settled (which slides them out of the list).
 */
export function OutstandingDebts({ ious, onChanged }: OutstandingDebtsProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const groups = groupDebts(ious);

  const [selected, setSelected] = useState<DebtGroup | null>(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<View>(null);

  const selectedAmount = selected
    ? formatMinorUnits(selected.totalCents, selected.currencyCode)
    : '';

  const remindText = (g: DebtGroup) => {
    const amount = formatMinorUnits(g.totalCents, g.currencyCode);
    const where = g.lastPlace ? ` from ${g.lastPlace}` : '';
    Share.share({
      message: `Hey ${g.name.split(' ')[0]} — you owe me ${amount}${where}. ${sample(CLOSERS)} ${sample(FUN_EMOJI)} (via Billit)`,
    }).catch(() => {});
  };

  const remindImage = async () => {
    if (Platform.OS === 'web' || !cardRef.current) return;
    setBusy(true);
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Send reminder' });
      }
    } catch {
      // capture/share cancelled
    } finally {
      setBusy(false);
    }
  };

  const onSettle = (g: DebtGroup) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSelected(null);
    settlePerson(g.name, g.currencyCode)
      .then(() => {
        onChanged();
        // They're paid up — drop any pending reminders that still name them.
        syncReminders().catch(() => {});
      })
      .catch(() => {});
  };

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
          <Animated.View
            key={`${g.name}|${g.currencyCode}`}
            exiting={SlideOutRight.duration(300).reduceMotion(ReduceMotion.System)}
            layout={LinearTransition.duration(260).reduceMotion(ReduceMotion.System)}
          >
            <Pressable
              onPress={() => setSelected(g)}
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
                <Text
                  style={[typography.footnote, { color: colors.textTertiary }]}
                  numberOfLines={1}
                >
                  {g.lastPlace ? g.lastPlace : `${g.count} ${g.count === 1 ? 'split' : 'splits'}`}
                </Text>
              </View>
              <Text style={[typography.moneySmall, { color: colors.accent }]}>
                {formatMinorUnits(g.totalCents, g.currencyCode)}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </Pressable>
          </Animated.View>
        ))}
      </View>

      {/* Off-screen card for the image reminder capture */}
      {selected ? (
        <View style={styles.offscreen} pointerEvents="none">
          <ReminderCard
            ref={cardRef}
            data={{
              name: selected.name,
              amount: selectedAmount,
              place: selected.lastPlace,
              dateLabel: todayLabel(),
            }}
          />
        </View>
      ) : null}

      <BottomSheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        dropBy={spacing.xl}
      >
        {selected ? (
          <View style={{ gap: spacing.lg }}>
            <View style={[styles.sheetHead, { gap: spacing.md }]}>
              <Avatar name={selected.name} size="lg" />
              <View style={{ flex: 1 }}>
                <Text style={[typography.heading, { color: colors.textPrimary }]} numberOfLines={1}>
                  {selected.name}
                </Text>
                <Text style={[typography.subhead, { color: colors.textSecondary }]}>
                  owes you {selectedAmount}
                  {selected.lastPlace ? ` · ${selected.lastPlace}` : ''}
                </Text>
              </View>
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text style={[typography.label, { color: colors.textTertiary }]}>
                Send a reminder
              </Text>
              <View style={[styles.actionRow, { gap: spacing.sm }]}>
                <View style={styles.flex}>
                  <Button
                    title="Text"
                    variant="secondary"
                    size="md"
                    onPress={() => remindText(selected)}
                  />
                </View>
                <View style={styles.flex}>
                  <Button
                    title={busy ? 'Preparing…' : 'Image'}
                    variant="secondary"
                    size="md"
                    disabled={busy || Platform.OS === 'web'}
                    onPress={remindImage}
                  />
                </View>
              </View>
            </View>

            <Button
              title="Mark as settled"
              variant="ghost"
              size="md"
              onPress={() => onSettle(selected)}
            />
          </View>
        ) : (
          <View />
        )}
      </BottomSheet>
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
  flex: { flex: 1 },
  sheetHead: { flexDirection: 'row', alignItems: 'center' },
  actionRow: { flexDirection: 'row' },
  offscreen: { position: 'absolute', left: -10000, top: 0 },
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
