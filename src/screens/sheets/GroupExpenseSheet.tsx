import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Keypad, type KeypadKey } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { SegmentedControl } from '../../components/SegmentedControl';
import {
  equalSplit,
  type ExpenseSplit,
  type Group,
  type GroupExpense,
} from '../../groups/balances';
import { useGroups } from '../../groups/GroupsContext';
import { useTheme } from '../../theme';
import {
  currencyInfo,
  formatMinorUnits,
  minorUnitsToText,
  parseMinorUnits,
} from '../../utils/currency';

type SplitMode = 'equal' | 'custom';
type Focus = 'amount' | `m:${string}`;

/** Append a keypad key to a canonical money text (mirrors CustomTipSheet). */
function editText(current: string, key: KeypadKey, maxWhole: number, maxDecimals: number): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') {
    if (maxDecimals === 0) return current;
    return current.includes('.') || current.length === 0 ? current : `${current}.`;
  }
  if (current.includes('.') && current.split('.')[1].length >= maxDecimals) return current;
  if (!current.includes('.') && current.length >= maxWhole) return current;
  return current === '0' ? key : current + key;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  group: Group;
  /** Present = editing; absent/null = adding a new expense */
  expense?: GroupExpense | null;
}

export function GroupExpenseSheet({ visible, onClose, group, expense }: Props) {
  const { addExpense, updateExpense } = useGroups();
  const { colors, radii, spacing, typography } = useTheme();
  const info = currencyInfo(group.currencyCode);

  const me = group.members.find((m) => m.isMe) ?? group.members[0];
  const [payerId, setPayerId] = useState(me?.id ?? '');
  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [mode, setMode] = useState<SplitMode>('equal');
  const [included, setIncluded] = useState<Set<string>>(new Set(group.members.map((m) => m.id)));
  const [customText, setCustomText] = useState<Record<string, string>>({});
  const [focus, setFocus] = useState<Focus>('amount');

  // Re-seed local state from the expense (or defaults) when the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      if (expense) {
        setPayerId(expense.payerId);
        setLabel(expense.label);
        setAmountText(minorUnitsToText(expense.amountCents, info.digits));
        setIncluded(new Set(expense.splits.map((s) => s.memberId)));
        const equalish = expense.splits.every(
          (s, _i, arr) => Math.abs(s.shareCents - arr[0].shareCents) <= 1,
        );
        setMode(equalish ? 'equal' : 'custom');
        setCustomText(
          Object.fromEntries(
            expense.splits.map((s) => [s.memberId, minorUnitsToText(s.shareCents, info.digits)]),
          ),
        );
      } else {
        setPayerId(me?.id ?? '');
        setLabel('');
        setAmountText('');
        setMode('equal');
        setIncluded(new Set(group.members.map((m) => m.id)));
        setCustomText({});
      }
      setFocus('amount');
    }
  }

  const amountCents = parseMinorUnits(amountText, info.digits) ?? 0;
  const includedIds = group.members.map((m) => m.id).filter((id) => included.has(id));

  const customCents = (id: string) => parseMinorUnits(customText[id] ?? '', info.digits) ?? 0;
  const customSum = includedIds.reduce((sum, id) => sum + customCents(id), 0);
  const remaining = amountCents - customSum;

  const canSave =
    amountCents > 0 &&
    payerId.length > 0 &&
    includedIds.length > 0 &&
    (mode === 'equal' || remaining === 0);

  const toggle = (id: string) => {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onKey = (key: KeypadKey) => {
    if (focus === 'amount') {
      setAmountText((t) => editText(t, key, 7, info.digits));
      return;
    }
    const id = focus.slice(2);
    setCustomText((prev) => ({ ...prev, [id]: editText(prev[id] ?? '', key, 7, info.digits) }));
  };

  const save = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const splits: ExpenseSplit[] =
      mode === 'equal'
        ? equalSplit(amountCents, includedIds)
        : includedIds.map((id) => ({ memberId: id, shareCents: customCents(id) }));
    const payload = { payerId, label, amountCents, splits };
    if (expense) await updateExpense(group.id, expense.id, payload);
    else await addExpense(group.id, payload);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} dropBy={spacing.xl}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>
          {expense ? 'Edit expense' : 'Add expense'}
        </Text>

        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="What for? (optional)"
          placeholderTextColor={colors.textTertiary}
          autoCapitalize="sentences"
          returnKeyType="done"
          style={[
            typography.body,
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surfaceAlt,
              borderRadius: radii.md,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
            },
          ]}
        />

        <NumberInput
          label="Amount"
          value={amountText}
          placeholder={formatMinorUnits(0, group.currencyCode)}
          currency={info}
          focused={focus === 'amount'}
          onPress={() => setFocus('amount')}
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Paid by</Text>
          <View style={[styles.chipRow, { gap: spacing.sm }]}>
            {group.members.map((m) => (
              <Chip
                key={m.id}
                label={m.isMe ? 'You' : m.name}
                selected={payerId === m.id}
                onPress={() => setPayerId(m.id)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Split between</Text>
          <View style={[styles.chipRow, { gap: spacing.sm }]}>
            {group.members.map((m) => (
              <Chip
                key={m.id}
                label={m.isMe ? 'You' : m.name}
                selected={included.has(m.id)}
                onPress={() => toggle(m.id)}
              />
            ))}
          </View>
          <SegmentedControl
            options={[
              { value: 'equal' as SplitMode, label: 'Equally' },
              { value: 'custom' as SplitMode, label: 'Custom' },
            ]}
            value={mode}
            onChange={setMode}
          />
        </View>

        {mode === 'custom' ? (
          <View style={{ gap: spacing.sm }}>
            {includedIds.map((id) => {
              const m = group.members.find((mm) => mm.id === id)!;
              return (
                <NumberInput
                  key={id}
                  label={m.isMe ? 'You' : m.name}
                  value={customText[id] ?? ''}
                  placeholder={formatMinorUnits(0, group.currencyCode)}
                  currency={info}
                  focused={focus === `m:${id}`}
                  onPress={() => setFocus(`m:${id}`)}
                />
              );
            })}
            <Text
              style={[
                typography.footnote,
                { color: remaining === 0 ? colors.textTertiary : colors.warning },
              ]}
            >
              {remaining === 0
                ? 'Adds up exactly.'
                : `${formatMinorUnits(Math.abs(remaining), group.currencyCode)} ${
                    remaining > 0 ? 'left to assign' : 'over'
                  }`}
            </Text>
          </View>
        ) : (
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            {includedIds.length > 0
              ? `${formatMinorUnits(
                  Math.floor(amountCents / includedIds.length),
                  group.currencyCode,
                )} each · split ${includedIds.length} ways`
              : 'Pick who shares this expense.'}
          </Text>
        )}

        <Keypad decimalEnabled={info.digits > 0} onKey={onKey} />

        <Button
          title={expense ? 'Save changes' : 'Add expense'}
          onPress={save}
          disabled={!canSave}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { borderCurve: 'continuous' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
