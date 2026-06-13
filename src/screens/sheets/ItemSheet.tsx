import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Keypad, type KeypadKey } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { displayNameFor, nextId, useCalculator } from '../../state/CalculatorContext';
import { useTheme } from '../../theme';
import { minorUnitsToText, parseMinorUnits } from '../../utils/currency';
import type { LineItem } from '../../utils/unevenSplit';

function editAmount(current: string, key: KeypadKey, maxDecimals: number): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') {
    if (maxDecimals === 0) return current;
    return current.includes('.') || current.length === 0 ? current : `${current}.`;
  }
  if (current.includes('.') && current.split('.')[1].length >= maxDecimals) return current;
  if (current.replace('.', '').length >= 6) return current;
  return current === '0' ? key : current + key;
}

interface ItemSheetProps {
  visible: boolean;
  /** null = new item */
  item: LineItem | null;
  onClose: () => void;
}

/** Add or edit a line item: label, amount (in-app keypad), and who had it. */
export function ItemSheet({ visible, item, onClose }: ItemSheetProps) {
  const { state, dispatch, currency, format } = useCalculator();
  const { colors, radii, spacing, typography } = useTheme();

  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [assigned, setAssigned] = useState<string[]>([]);

  // Re-seed fields when the sheet opens or switches to a different item
  const resetKey = visible ? (item?.id ?? 'new') : null;
  const [prevKey, setPrevKey] = useState<string | null>(null);
  if (resetKey !== prevKey) {
    setPrevKey(resetKey);
    if (resetKey !== null) {
      setLabel(item?.label ?? '');
      setAssigned(item?.assignedTo ?? []);
      setAmountText(item ? minorUnitsToText(item.cents, currency.digits) : '');
    }
  }

  const toggle = (personId: string) => {
    setAssigned((current) =>
      current.includes(personId) ? current.filter((id) => id !== personId) : [...current, personId],
    );
  };

  const save = () => {
    const cents = parseMinorUnits(amountText, currency.digits) ?? 0;
    dispatch({
      type: 'upsertItem',
      item: {
        id: item?.id ?? nextId('i'),
        label: label.trim() || 'Item',
        cents,
        assignedTo: assigned,
      },
    });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>
          {item ? 'Edit item' : 'Add item'}
        </Text>

        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="What was it? e.g. Rigatoni"
          placeholderTextColor={colors.textTertiary}
          autoCapitalize="words"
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
          label="Price"
          value={amountText}
          placeholder={format(0)}
          currency={currency}
          focused
        />
        <Keypad
          decimalEnabled={currency.digits > 0}
          onKey={(key) => setAmountText((t) => editAmount(t, key, currency.digits))}
        />

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Who had it · none = everyone
          </Text>
          <View style={[styles.chips, { gap: spacing.sm }]}>
            {state.people.map((person, index) => (
              <Chip
                key={person.id}
                label={displayNameFor(person, index).split(' ')[0]}
                selected={assigned.includes(person.id)}
                onPress={() => toggle(person.id)}
              />
            ))}
          </View>
        </View>

        <Button title={item ? 'Save item' : 'Add item'} onPress={save} />
        {item ? (
          <Button
            title="Delete item"
            variant="ghost"
            size="md"
            onPress={() => {
              dispatch({ type: 'removeItem', id: item.id });
              onClose();
            }}
          />
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { borderCurve: 'continuous' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
