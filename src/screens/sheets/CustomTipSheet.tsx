import { useState } from 'react';
import { Text, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Keypad, type KeypadKey } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { SegmentedControl } from '../../components/SegmentedControl';
import { useCalculator } from '../../state/CalculatorContext';
import { useTheme } from '../../theme';
import { minorUnitsToText, parseMinorUnits } from '../../utils/currency';
import { reverseTipFromPerPerson } from '../../utils/fairness';

type TipMode = 'percent' | 'flat' | 'perPerson';

function editText(current: string, key: KeypadKey, maxWhole: number, maxDecimals = 2): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') {
    if (maxDecimals === 0) return current;
    return current.includes('.') || current.length === 0 ? current : `${current}.`;
  }
  if (current.includes('.') && current.split('.')[1].length >= maxDecimals) return current;
  if (!current.includes('.') && current.length >= maxWhole) return current;
  return current === '0' ? key : current + key;
}

export function CustomTipSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, results, dispatch, currency, format } = useCalculator();
  const { spacing, typography, colors } = useTheme();

  // "Per person" (reverse-tip) only makes sense when everyone pays the same
  const evenMode = state.splitMode === 'even';

  const [mode, setMode] = useState<TipMode>(state.tipType);
  const [percentText, setPercentText] = useState(() =>
    state.tipType === 'percent' ? String(state.tipPercent) : '',
  );
  const [flatText, setFlatText] = useState(state.tipFlatText);
  const [perPersonText, setPerPersonText] = useState('');

  // Re-seed local fields from app state at the moment the sheet opens
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setMode(state.tipType);
      setPercentText(state.tipType === 'percent' ? String(state.tipPercent) : '');
      setFlatText(state.tipFlatText);
      // Seed the reverse-tip field from what each person owes right now
      setPerPersonText(minorUnitsToText(results.perPerson[0]?.owesCents ?? 0, currency.digits));
    }
  }

  // Live preview for reverse-tip: target × people, back-solved to a tip
  const perPersonCents = parseMinorUnits(perPersonText, currency.digits) ?? 0;
  const reverse = reverseTipFromPerPerson(
    results.billCents,
    perPersonCents,
    Math.max(1, state.people.length),
  );

  const apply = () => {
    if (mode === 'perPerson') {
      // Realize the target as a flat tip so the math stays exact
      dispatch({
        type: 'setCustomTip',
        tipType: 'flat',
        percent: state.tipPercent,
        flatText: minorUnitsToText(reverse.tipCents, currency.digits),
      });
      onClose();
      return;
    }
    const percent = Math.min(Number.parseFloat(percentText) || 0, 300);
    dispatch({
      type: 'setCustomTip',
      tipType: mode,
      percent: mode === 'percent' ? Math.round(percent * 100) / 100 : state.tipPercent,
      flatText: mode === 'flat' ? flatText : state.tipFlatText,
    });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Custom tip</Text>
        <SegmentedControl
          options={
            evenMode
              ? [
                  { value: 'percent' as TipMode, label: 'Percent' },
                  { value: 'flat' as TipMode, label: 'Amount' },
                  { value: 'perPerson' as TipMode, label: 'Per person' },
                ]
              : [
                  { value: 'percent' as TipMode, label: 'Percent' },
                  { value: 'flat' as TipMode, label: 'Amount' },
                ]
          }
          value={mode}
          onChange={setMode}
        />
        {mode === 'percent' ? (
          <NumberInput label="Tip percent" value={percentText} placeholder="0%" unit="%" focused />
        ) : mode === 'perPerson' ? (
          <View style={{ gap: spacing.sm }}>
            <NumberInput
              label="Each person pays"
              value={perPersonText}
              placeholder={format(0)}
              currency={currency}
              focused
            />
            <Text
              style={[
                typography.footnote,
                { color: reverse.coversBill ? colors.textTertiary : colors.warning },
              ]}
            >
              {reverse.coversBill
                ? `Adds a ${format(reverse.tipCents)} tip · total ${format(reverse.totalCents)}`
                : `Below the ${format(results.billCents)} bill — tip stays at ${format(0)}`}
            </Text>
          </View>
        ) : (
          <NumberInput
            label="Tip amount"
            value={flatText}
            placeholder={format(0)}
            currency={currency}
            focused
          />
        )}
        <Keypad
          decimalEnabled={mode === 'percent' || currency.digits > 0}
          onKey={(key) => {
            if (mode === 'percent') setPercentText((t) => editText(t, key, 3));
            else if (mode === 'perPerson')
              setPerPersonText((t) => editText(t, key, 6, currency.digits));
            else setFlatText((t) => editText(t, key, 5, currency.digits));
          }}
        />
        <Button title="Apply tip" onPress={apply} />
      </View>
    </BottomSheet>
  );
}
