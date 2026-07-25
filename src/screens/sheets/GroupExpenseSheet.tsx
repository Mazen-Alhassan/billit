import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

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
import { convertToBase, parseRate } from '../../groups/fx';
import { useGroups } from '../../groups/GroupsContext';
import { useTheme } from '../../theme';
import {
  SUPPORTED_CURRENCIES,
  currencyInfo,
  formatMinorUnits,
  minorUnitsToText,
  parseMinorUnits,
} from '../../utils/currency';
import { distributeProportionally } from '../../utils/unevenSplit';

type SplitMode = 'equal' | 'custom';
type Focus = 'amount' | 'rate' | `m:${string}`;

const RATE_DISPLAY = { symbol: '', symbolBefore: true, decimalSeparator: '.' };

/** Append a keypad key to a canonical decimal text (mirrors CustomTipSheet). */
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
  const { addExpense, updateExpense, updateGroupMeta } = useGroups();
  const { colors, radii, spacing, typography } = useTheme();

  const base = group.currencyCode;
  const baseInfo = currencyInfo(base);

  const me = group.members.find((m) => m.isMe) ?? group.members[0];
  const [payerId, setPayerId] = useState(me?.id ?? '');
  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [mode, setMode] = useState<SplitMode>('equal');
  const [included, setIncluded] = useState<Set<string>>(new Set(group.members.map((m) => m.id)));
  const [customText, setCustomText] = useState<Record<string, string>>({});
  const [entryCode, setEntryCode] = useState(base);
  const [rateText, setRateText] = useState('');
  const [showFx, setShowFx] = useState(false);
  const [focus, setFocus] = useState<Focus>('amount');

  const entryInfo = currencyInfo(entryCode);
  const isForeign = entryCode !== base;

  // Re-seed local state from the expense (or defaults) when the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      if (expense) {
        const foreign = expense.originalCurrencyCode && expense.originalCurrencyCode !== base;
        const code = foreign ? expense.originalCurrencyCode! : base;
        const digits = currencyInfo(code).digits;
        setPayerId(expense.payerId);
        setLabel(expense.label);
        setEntryCode(code);
        setShowFx(!!foreign);
        setRateText(foreign ? String(group.rates?.[code] ?? '') : '');
        setAmountText(
          minorUnitsToText(
            foreign ? (expense.originalAmountCents ?? 0) : expense.amountCents,
            digits,
          ),
        );
        setIncluded(new Set(expense.splits.map((s) => s.memberId)));
        const equalish = expense.splits.every(
          (s, _i, arr) => Math.abs(s.shareCents - arr[0].shareCents) <= 1,
        );
        setMode(equalish ? 'equal' : 'custom');
        setCustomText(
          Object.fromEntries(
            expense.splits.map((s) => [
              s.memberId,
              minorUnitsToText(s.shareCents, baseInfo.digits),
            ]),
          ),
        );
      } else {
        setPayerId(me?.id ?? '');
        setLabel('');
        setAmountText('');
        setMode('equal');
        setIncluded(new Set(group.members.map((m) => m.id)));
        setCustomText({});
        setEntryCode(base);
        setRateText('');
        setShowFx(false);
      }
      setFocus('amount');
    }
  }

  const rate = isForeign ? (parseRate(rateText) ?? 0) : 1;
  const amountCents = parseMinorUnits(amountText, entryInfo.digits) ?? 0; // entry currency
  const baseAmountCents = isForeign
    ? convertToBase(amountCents, entryInfo.digits, rate, baseInfo.digits)
    : amountCents;
  const includedIds = group.members.map((m) => m.id).filter((id) => included.has(id));

  const customCents = (id: string) => parseMinorUnits(customText[id] ?? '', entryInfo.digits) ?? 0;
  const customSum = includedIds.reduce((sum, id) => sum + customCents(id), 0);
  const remaining = amountCents - customSum;

  const canSave =
    amountCents > 0 &&
    payerId.length > 0 &&
    includedIds.length > 0 &&
    (!isForeign || rate > 0) &&
    (mode === 'equal' || remaining === 0);

  const toggle = (id: string) => {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pickCurrency = (code: string) => {
    Haptics.selectionAsync().catch(() => {});
    setEntryCode(code);
    if (code !== base) setRateText(group.rates?.[code] ? String(group.rates[code]) : '');
    setFocus(code !== base && !group.rates?.[code] ? 'rate' : 'amount');
  };

  const onKey = (key: KeypadKey) => {
    if (focus === 'amount') {
      setAmountText((t) => editText(t, key, 7, entryInfo.digits));
    } else if (focus === 'rate') {
      setRateText((t) => editText(t, key, 6, 4));
    } else {
      const id = focus.slice(2);
      setCustomText((prev) => ({
        ...prev,
        [id]: editText(prev[id] ?? '', key, 7, entryInfo.digits),
      }));
    }
  };

  const save = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const entrySplits: ExpenseSplit[] =
      mode === 'equal'
        ? equalSplit(amountCents, includedIds)
        : includedIds.map((id) => ({ memberId: id, shareCents: customCents(id) }));

    // Convert to the base currency, re-splitting proportionally so base shares
    // always sum to the base total (penny-exact) regardless of rounding.
    let baseSplits = entrySplits;
    if (isForeign) {
      const dist = distributeProportionally(
        baseAmountCents,
        entrySplits.map((s) => s.shareCents),
      );
      baseSplits = entrySplits.map((s, i) => ({ memberId: s.memberId, shareCents: dist[i] }));
      if (rate > 0) await updateGroupMeta(group.id, { rates: { [entryCode]: rate } });
    }

    const payload = {
      payerId,
      label,
      amountCents: baseAmountCents,
      splits: baseSplits,
      originalAmountCents: isForeign ? amountCents : undefined,
      originalCurrencyCode: isForeign ? entryCode : undefined,
    };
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

        <View style={{ gap: spacing.sm }}>
          <NumberInput
            label={isForeign ? `Amount · ${entryCode}` : 'Amount'}
            value={amountText}
            placeholder={formatMinorUnits(0, entryCode)}
            currency={entryInfo}
            focused={focus === 'amount'}
            onPress={() => setFocus('amount')}
          />
          <View style={styles.fxToggleRow}>
            <Pressable
              onPress={() => setShowFx((s) => !s)}
              hitSlop={6}
              accessibilityLabel="Change currency"
              style={[styles.fxToggle, { gap: 3 }]}
            >
              <Text style={[typography.footnote, { color: colors.accent, fontWeight: '600' }]}>
                {isForeign ? `${entryCode} → ${base}` : `Currency · ${base}`}
              </Text>
            </Pressable>
            {isForeign && baseAmountCents > 0 ? (
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                = {formatMinorUnits(baseAmountCents, base)}
              </Text>
            ) : null}
          </View>

          {showFx ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
            >
              {SUPPORTED_CURRENCIES.map(({ code, symbol }) => (
                <Chip
                  key={code}
                  label={`${symbol} ${code}`}
                  compact
                  selected={entryCode === code}
                  onPress={() => pickCurrency(code)}
                />
              ))}
            </ScrollView>
          ) : null}

          {isForeign ? (
            <NumberInput
              label={`Rate · 1 ${entryCode} = ${base}`}
              value={rateText}
              placeholder="0.00"
              currency={RATE_DISPLAY}
              focused={focus === 'rate'}
              onPress={() => setFocus('rate')}
            />
          ) : null}
        </View>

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
                  placeholder={formatMinorUnits(0, entryCode)}
                  currency={entryInfo}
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
                : `${formatMinorUnits(Math.abs(remaining), entryCode)} ${
                    remaining > 0 ? 'left to assign' : 'over'
                  }`}
            </Text>
          </View>
        ) : (
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            {includedIds.length > 0
              ? `${formatMinorUnits(
                  Math.floor(amountCents / includedIds.length),
                  entryCode,
                )} each · split ${includedIds.length} ways`
              : 'Pick who shares this expense.'}
          </Text>
        )}

        <Keypad decimalEnabled={focus === 'rate' || entryInfo.digits > 0} onKey={onKey} />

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
  fxToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fxToggle: { flexDirection: 'row', alignItems: 'center' },
});
