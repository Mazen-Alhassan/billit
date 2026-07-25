import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { MAX_CONTENT_WIDTH } from '../constants';
import { memberBalances, type Group } from '../groups/balances';
import { useGroups } from '../groups/GroupsContext';
import { simplifyDebts, type Payment } from '../groups/settle';
import { shareMessage } from '../groups/share';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { GroupExpenseSheet } from './sheets/GroupExpenseSheet';
import { GroupSheet } from './sheets/GroupSheet';
import { SettlePaymentSheet } from './sheets/SettlePaymentSheet';

interface Props {
  group: Group;
  onBack: () => void;
  /** Called after the group is deleted so the parent can leave the detail view */
  onDeleted: () => void;
}

export function GroupDetailScreen({ group, onBack, onDeleted }: Props) {
  const { deleteGroup, deleteExpense } = useGroups();
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const [expenseSheet, setExpenseSheet] = useState<{ open: boolean; expenseId: string | null }>({
    open: false,
    expenseId: null,
  });
  const [settlePayment, setSettlePayment] = useState<Payment | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const balances = memberBalances(group);
  const payments = simplifyDebts(balances);
  const realExpenses = group.expenses.filter((e) => e.kind !== 'settlement');
  const settlements = group.expenses.filter((e) => e.kind === 'settlement');
  const nameOf = (id: string) => {
    const m = group.members.find((mm) => mm.id === id);
    return m ? (m.isMe ? 'You' : m.name) : '—';
  };
  const editing = group.expenses.find((e) => e.id === expenseSheet.expenseId) ?? null;
  const allSettled = payments.length === 0 && realExpenses.length > 0;

  const openSettle = (p: Payment) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSettlePayment(p);
  };

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
      ]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.xl,
            gap: spacing.lg,
            maxWidth: MAX_CONTENT_WIDTH,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={onBack} hitSlop={8} accessibilityLabel="Back" style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
          <Text
            style={[
              typography.heading,
              { color: colors.textPrimary, flex: 1, textAlign: 'center' },
            ]}
            numberOfLines={1}
          >
            {group.name}
          </Text>
          <Pressable
            onPress={() => setEditOpen(true)}
            hitSlop={8}
            accessibilityLabel="Edit group"
            style={styles.iconBtn}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.textTertiary} />
          </Pressable>
        </View>

        {/* Balances */}
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.headline, { color: colors.textPrimary }]}>Balances</Text>
          {balances.map((b) => {
            const settled = b.netCents === 0;
            const positive = b.netCents > 0;
            const color = settled
              ? colors.textTertiary
              : positive
                ? colors.positive
                : colors.negative;
            const detail = settled
              ? 'settled up'
              : positive
                ? `gets back ${formatMinorUnits(b.netCents, group.currencyCode)}`
                : `owes ${formatMinorUnits(-b.netCents, group.currencyCode)}`;
            return (
              <View key={b.memberId} style={styles.balanceRow}>
                <View style={[styles.balanceLeft, { gap: spacing.sm }]}>
                  <Avatar name={nameOf(b.memberId)} size="sm" />
                  <Text style={[typography.body, { color: colors.textPrimary }]}>
                    {nameOf(b.memberId)}
                  </Text>
                </View>
                <Text style={[typography.subhead, { color, fontWeight: '600' }]}>{detail}</Text>
              </View>
            );
          })}
        </Card>

        {/* Settle up — the fewest transfers that clear everyone (tap to action) */}
        {payments.length > 0 ? (
          <Animated.View entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}>
            <Card style={{ gap: spacing.md }}>
              <View style={styles.settleHead}>
                <Text style={[typography.headline, { color: colors.textPrimary }]}>Settle up</Text>
                <Text style={[typography.footnote, { color: colors.accent, fontWeight: '700' }]}>
                  {payments.length} {payments.length === 1 ? 'payment' : 'payments'}
                </Text>
              </View>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                {payments.length === 1
                  ? 'One transfer and everyone is square. Tap to settle.'
                  : `Just ${payments.length} transfers and everyone is square. Tap to settle.`}
              </Text>
              {payments.map((p, i) => (
                <Pressable
                  key={`${p.fromMemberId}-${p.toMemberId}-${i}`}
                  onPress={() => openSettle(p)}
                  style={({ pressed }) => [
                    styles.payRow,
                    {
                      backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
                      borderRadius: radii.md,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${nameOf(p.fromMemberId)} pays ${nameOf(p.toMemberId)} ${formatMinorUnits(p.amountCents, group.currencyCode)}`}
                >
                  <View style={[styles.payLeft, { gap: spacing.sm }]}>
                    <Avatar name={nameOf(p.fromMemberId)} size="sm" />
                    <Text
                      style={[typography.body, { color: colors.textPrimary, flex: 1 }]}
                      numberOfLines={1}
                    >
                      {nameOf(p.fromMemberId)} pays {nameOf(p.toMemberId)}
                    </Text>
                  </View>
                  <Text style={[typography.moneySmall, { color: colors.accent }]}>
                    {formatMinorUnits(p.amountCents, group.currencyCode)}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                </Pressable>
              ))}
            </Card>
          </Animated.View>
        ) : allSettled ? (
          <Animated.View entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}>
            <Card style={styles.settledCard}>
              <Animated.View
                entering={ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System)}
                style={[styles.settledCheck, { backgroundColor: colors.accentSoft }]}
              >
                <Ionicons name="checkmark" size={30} color={colors.accent} />
              </Animated.View>
              <Text style={[typography.headline, { color: colors.textPrimary }]}>
                All settled up
              </Text>
              <Text
                style={[typography.footnote, styles.settledBody, { color: colors.textTertiary }]}
              >
                Everyone in {group.name} is square. Nice and tidy.
              </Text>
            </Card>
          </Animated.View>
        ) : null}

        {/* Expenses */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Expenses · {realExpenses.length}
          </Text>
          {realExpenses.length === 0 ? (
            <Card variant="sunken">
              <Text style={[typography.subhead, { color: colors.textSecondary }]}>
                No expenses yet. Add the first thing someone paid for and balances build from there.
              </Text>
            </Card>
          ) : (
            realExpenses.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => setExpenseSheet({ open: true, expenseId: e.id })}
              >
                <Card style={[styles.expenseRow, { gap: spacing.md }]}>
                  <View style={styles.expenseText}>
                    <Text
                      style={[typography.headline, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {e.label || 'Expense'}
                    </Text>
                    <Text
                      style={[typography.footnote, { color: colors.textTertiary }]}
                      numberOfLines={1}
                    >
                      {nameOf(e.payerId)} paid
                      {e.originalCurrencyCode && e.originalAmountCents != null
                        ? ` ${formatMinorUnits(e.originalAmountCents, e.originalCurrencyCode)}`
                        : ''}{' '}
                      · split {e.splits.length} {e.splits.length === 1 ? 'way' : 'ways'}
                    </Text>
                  </View>
                  <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
                    {formatMinorUnits(e.amountCents, group.currencyCode)}
                  </Text>
                </Card>
              </Pressable>
            ))
          )}
          <Button
            title="Add expense"
            size="md"
            onPress={() => setExpenseSheet({ open: true, expenseId: null })}
          />
        </View>

        {/* Settlement history — payments already made, with undo */}
        {settlements.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>Settlements</Text>
            {settlements.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.settleHistoryRow,
                  { backgroundColor: colors.surfaceAlt, borderRadius: radii.md, gap: spacing.sm },
                ]}
              >
                <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                <Text
                  style={[typography.footnote, { color: colors.textSecondary, flex: 1 }]}
                  numberOfLines={1}
                >
                  {nameOf(s.payerId)} paid {nameOf(s.splits[0]?.memberId ?? '')}{' '}
                  {formatMinorUnits(s.amountCents, group.currencyCode)}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    deleteExpense(group.id, s.id).catch(() => {});
                  }}
                  hitSlop={8}
                  accessibilityLabel="Undo settlement"
                >
                  <Text style={[typography.footnote, { color: colors.accent, fontWeight: '600' }]}>
                    Undo
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <Button
          title="Share group"
          variant="secondary"
          size="md"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            Share.share({ message: shareMessage(group) }).catch(() => {});
          }}
        />

        <Button
          title={confirmDelete ? 'Tap again to delete this group' : 'Delete group'}
          variant="ghost"
          size="md"
          onPress={() => {
            if (!confirmDelete) {
              setConfirmDelete(true);
              return;
            }
            deleteGroup(group.id)
              .then(onDeleted)
              .catch(() => {});
          }}
        />
      </ScrollView>

      <GroupExpenseSheet
        visible={expenseSheet.open}
        group={group}
        expense={editing}
        onClose={() => setExpenseSheet({ open: false, expenseId: null })}
      />
      <SettlePaymentSheet
        visible={settlePayment !== null}
        group={group}
        payment={settlePayment}
        onClose={() => setSettlePayment(null)}
      />
      <GroupSheet visible={editOpen} group={group} onClose={() => setEditOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: 48 },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 32, alignItems: 'center' },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLeft: { flexDirection: 'row', alignItems: 'center' },
  settleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 4,
    marginHorizontal: -4,
  },
  payLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 },
  settledCard: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  settledCheck: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    marginBottom: 2,
  },
  settledBody: { textAlign: 'center', lineHeight: 18, paddingHorizontal: 16 },
  expenseRow: { flexDirection: 'row', alignItems: 'center' },
  expenseText: { flex: 1, gap: 1 },
  settleHistoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderCurve: 'continuous',
  },
});
