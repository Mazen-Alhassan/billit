import { Ionicons } from '@expo/vector-icons';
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
import { distributeProportionally, itemSubtotals, itemsTotal } from '../../utils/unevenSplit';

type SplitMode = 'equal' | 'custom' | 'items';
type Focus = 'amount' | 'rate' | `m:${string}` | `i:${string}`;

const RATE_DISPLAY = { symbol: '', symbolBefore: true, decimalSeparator: '.' };

interface Item {
  id: string;
  label: string;
  amountText: string;
  /** Member ids sharing this item; empty = everyone */
  assigned: string[];
}

let itemSeq = 0;
function makeItem(): Item {
  itemSeq += 1;
  return {
    id: `it_${Date.now().toString(36)}_${itemSeq}`,
    label: '',
    amountText: '',
    assigned: [],
  };
}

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

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name.trim();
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
  const allIds = group.members.map((m) => m.id);

  const me = group.members.find((m) => m.isMe) ?? group.members[0];
  const [payerId, setPayerId] = useState(me?.id ?? '');
  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [mode, setMode] = useState<SplitMode>('equal');
  const [included, setIncluded] = useState<Set<string>>(new Set(allIds));
  const [customText, setCustomText] = useState<Record<string, string>>({});
  const [items, setItems] = useState<Item[]>([]);
  const [entryCode, setEntryCode] = useState(base);
  const [rateText, setRateText] = useState('');
  const [showFx, setShowFx] = useState(false);
  const [focus, setFocus] = useState<Focus>('amount');

  const entryInfo = currencyInfo(entryCode);
  const isForeign = entryCode !== base;
  const itemsMode = mode === 'items';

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
        setItems([]);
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
        setIncluded(new Set(allIds));
        setCustomText({});
        setItems([]);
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
  const includedIds = allIds.filter((id) => included.has(id));

  const customCents = (id: string) => parseMinorUnits(customText[id] ?? '', entryInfo.digits) ?? 0;
  const customSum = includedIds.reduce((sum, id) => sum + customCents(id), 0);
  const remaining = amountCents - customSum;

  // Items mode: line items (base currency) -> per-member subtotals.
  const lineItems = items.map((it) => ({
    id: it.id,
    label: it.label,
    cents: parseMinorUnits(it.amountText, baseInfo.digits) ?? 0,
    assignedTo: it.assigned,
  }));
  const itemsTotalCents = itemsTotal(lineItems);
  const itemSubs =
    itemsTotalCents > 0 ? itemSubtotals(lineItems, allIds) : new Map<string, number>();
  const itemSplits: ExpenseSplit[] = allIds
    .map((id) => ({ memberId: id, shareCents: itemSubs.get(id) ?? 0 }))
    .filter((s) => s.shareCents > 0);

  const canSave = itemsMode
    ? itemsTotalCents > 0 && payerId.length > 0
    : amountCents > 0 &&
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

  const changeMode = (next: SplitMode) => {
    setMode(next);
    if (next === 'items') {
      setEntryCode(base);
      setShowFx(false);
      if (items.length === 0) {
        const it = makeItem();
        setItems([it]);
        setFocus(`i:${it.id}`);
      }
    }
  };

  const addItem = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const it = makeItem();
    setItems((prev) => [...prev, it]);
    setFocus(`i:${it.id}`);
  };
  const removeItem = (id: string) => setItems((prev) => prev.filter((it) => it.id !== id));
  const setItemLabel = (id: string, text: string) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, label: text } : it)));
  const toggleItemMember = (id: string, memberId: string) =>
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              assigned: it.assigned.includes(memberId)
                ? it.assigned.filter((x) => x !== memberId)
                : [...it.assigned, memberId],
            }
          : it,
      ),
    );

  const onKey = (key: KeypadKey) => {
    if (focus === 'amount') {
      setAmountText((t) => editText(t, key, 7, entryInfo.digits));
    } else if (focus === 'rate') {
      setRateText((t) => editText(t, key, 6, 4));
    } else if (focus.startsWith('i:')) {
      const id = focus.slice(2);
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, amountText: editText(it.amountText, key, 7, baseInfo.digits) }
            : it,
        ),
      );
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
    let amountForSave: number;
    let splitsForSave: ExpenseSplit[];
    let originalAmount: number | undefined;
    let originalCode: string | undefined;

    if (itemsMode) {
      amountForSave = itemsTotalCents;
      splitsForSave = itemSplits;
    } else {
      const entrySplits: ExpenseSplit[] =
        mode === 'equal'
          ? equalSplit(amountCents, includedIds)
          : includedIds.map((id) => ({ memberId: id, shareCents: customCents(id) }));
      if (isForeign) {
        const dist = distributeProportionally(
          baseAmountCents,
          entrySplits.map((s) => s.shareCents),
        );
        splitsForSave = entrySplits.map((s, i) => ({ memberId: s.memberId, shareCents: dist[i] }));
        amountForSave = baseAmountCents;
        originalAmount = amountCents;
        originalCode = entryCode;
        if (rate > 0) await updateGroupMeta(group.id, { rates: { [entryCode]: rate } });
      } else {
        splitsForSave = entrySplits;
        amountForSave = amountCents;
      }
    }

    const payload = {
      payerId,
      label,
      amountCents: amountForSave,
      splits: splitsForSave,
      originalAmountCents: originalAmount,
      originalCurrencyCode: originalCode,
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

        {!itemsMode ? (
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
                style={styles.fxToggle}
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
        ) : null}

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
          <Text style={[typography.label, { color: colors.textTertiary }]}>Split</Text>
          <SegmentedControl
            options={[
              { value: 'equal' as SplitMode, label: 'Equally' },
              { value: 'custom' as SplitMode, label: 'Custom' },
              { value: 'items' as SplitMode, label: 'Items' },
            ]}
            value={mode}
            onChange={changeMode}
          />
          {!itemsMode ? (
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
          ) : null}
        </View>

        {itemsMode ? (
          <View style={{ gap: spacing.sm }}>
            {items.map((it) => (
              <View
                key={it.id}
                style={[
                  styles.itemCard,
                  { backgroundColor: colors.surfaceAlt, borderRadius: radii.md },
                ]}
              >
                <View style={[styles.itemTop, { gap: spacing.sm }]}>
                  <TextInput
                    value={it.label}
                    onChangeText={(t) => setItemLabel(it.id, t)}
                    placeholder="Item"
                    placeholderTextColor={colors.textTertiary}
                    style={[typography.subhead, styles.itemLabel, { color: colors.textPrimary }]}
                  />
                  <Pressable
                    onPress={() => setFocus(`i:${it.id}`)}
                    style={[
                      styles.itemAmount,
                      {
                        borderColor: focus === `i:${it.id}` ? colors.accent : colors.separator,
                        borderRadius: radii.sm,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.subhead,
                        { color: it.amountText ? colors.textPrimary : colors.textTertiary },
                      ]}
                    >
                      {baseInfo.symbol}
                      {it.amountText || '0'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => removeItem(it.id)}
                    hitSlop={8}
                    accessibilityLabel="Remove item"
                  >
                    <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
                  </Pressable>
                </View>
                <View style={[styles.chipRow, { gap: 6, marginTop: 8 }]}>
                  {group.members.map((m) => (
                    <Chip
                      key={m.id}
                      label={m.isMe ? 'You' : firstName(m.name)}
                      compact
                      selected={it.assigned.includes(m.id)}
                      onPress={() => toggleItemMember(it.id, m.id)}
                    />
                  ))}
                </View>
                <Text style={[typography.footnote, { color: colors.textTertiary, marginTop: 4 }]}>
                  {it.assigned.length === 0
                    ? 'Shared by everyone'
                    : `Shared by ${it.assigned.length}`}
                </Text>
              </View>
            ))}
            <Button title="Add item" variant="secondary" size="md" onPress={addItem} />
            <View style={styles.itemsTotalRow}>
              <Text style={[typography.subhead, { color: colors.textSecondary }]}>Total</Text>
              <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
                {formatMinorUnits(itemsTotalCents, base)}
              </Text>
            </View>
          </View>
        ) : mode === 'custom' ? (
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

        <Keypad
          decimalEnabled={
            focus === 'rate' || (itemsMode ? baseInfo.digits > 0 : entryInfo.digits > 0)
          }
          onKey={onKey}
        />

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
  itemCard: { padding: 12, borderCurve: 'continuous' },
  itemTop: { flexDirection: 'row', alignItems: 'center' },
  itemLabel: { flex: 1, paddingVertical: 2 },
  itemAmount: {
    minWidth: 74,
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderCurve: 'continuous',
  },
  itemsTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
