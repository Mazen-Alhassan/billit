import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { MAX_CONTENT_WIDTH } from '../constants';
import { memberBalances, type Group } from '../groups/balances';
import { useGroups } from '../groups/GroupsContext';
import { simplifyDebts } from '../groups/settle';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { GroupExpenseSheet } from './sheets/GroupExpenseSheet';
import { GroupSheet } from './sheets/GroupSheet';

interface Props {
  group: Group;
  onBack: () => void;
  /** Called after the group is deleted so the parent can leave the detail view */
  onDeleted: () => void;
}

export function GroupDetailScreen({ group, onBack, onDeleted }: Props) {
  const { deleteGroup } = useGroups();
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const [expenseSheet, setExpenseSheet] = useState<{ open: boolean; expenseId: string | null }>({
    open: false,
    expenseId: null,
  });
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const balances = memberBalances(group);
  const payments = simplifyDebts(balances);
  const nameOf = (id: string) => {
    const m = group.members.find((mm) => mm.id === id);
    return m ? (m.isMe ? 'You' : m.name) : '—';
  };
  const editing = group.expenses.find((e) => e.id === expenseSheet.expenseId) ?? null;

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
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            ✓ balances always net to zero
          </Text>
        </Card>

        {/* Settle up — the fewest transfers that clear everyone */}
        {payments.length > 0 ? (
          <Card style={{ gap: spacing.md }}>
            <View style={styles.settleHead}>
              <Text style={[typography.headline, { color: colors.textPrimary }]}>Settle up</Text>
              <Text style={[typography.footnote, { color: colors.accent, fontWeight: '700' }]}>
                {payments.length} {payments.length === 1 ? 'payment' : 'payments'}
              </Text>
            </View>
            <Text style={[typography.footnote, { color: colors.textTertiary }]}>
              {payments.length === 1
                ? 'One transfer and everyone is square.'
                : `Just ${payments.length} transfers and everyone is square.`}
            </Text>
            {payments.map((p, i) => (
              <View key={`${p.fromMemberId}-${p.toMemberId}-${i}`} style={styles.payRow}>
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
              </View>
            ))}
          </Card>
        ) : null}

        {/* Expenses */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Expenses · {group.expenses.length}
          </Text>
          {group.expenses.length === 0 ? (
            <Card variant="sunken">
              <Text style={[typography.subhead, { color: colors.textSecondary }]}>
                No expenses yet. Add the first thing someone paid for and balances build from there.
              </Text>
            </Card>
          ) : (
            group.expenses.map((e) => (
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
                      {nameOf(e.payerId)} paid · split {e.splits.length}{' '}
                      {e.splits.length === 1 ? 'way' : 'ways'}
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
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },
  expenseRow: { flexDirection: 'row', alignItems: 'center' },
  expenseText: { flex: 1, gap: 1 },
});
