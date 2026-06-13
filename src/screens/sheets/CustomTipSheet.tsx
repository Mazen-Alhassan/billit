import { useState } from 'react';
import { Text, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Keypad, type KeypadKey } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { SegmentedControl } from '../../components/SegmentedControl';
import { useCalculator } from '../../state/CalculatorContext';
import { useTheme } from '../../theme';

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
  const { state, dispatch, currency, format } = useCalculator();
  const { spacing, typography, colors } = useTheme();

  const [mode, setMode] = useState<'percent' | 'flat'>(state.tipType);
  const [percentText, setPercentText] = useState(() =>
    state.tipType === 'percent' ? String(state.tipPercent) : '',
  );
  const [flatText, setFlatText] = useState(state.tipFlatText);

  // Re-seed local fields from app state at the moment the sheet opens
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setMode(state.tipType);
      setPercentText(state.tipType === 'percent' ? String(state.tipPercent) : '');
      setFlatText(state.tipFlatText);
    }
  }

  const apply = () => {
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
          options={[
            { value: 'percent', label: 'Percent' },
            { value: 'flat', label: 'Dollar amount' },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'percent' ? (
          <NumberInput label="Tip percent" value={percentText} placeholder="0%" unit="%" focused />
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
          onKey={(key) =>
            mode === 'percent'
              ? setPercentText((t) => editText(t, key, 3))
              : setFlatText((t) => editText(t, key, 5, currency.digits))
          }
        />
        <Button title="Apply tip" onPress={apply} />
      </View>
    </BottomSheet>
  );
}
