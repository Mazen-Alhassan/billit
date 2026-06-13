import { ScrollView, Text, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Chip } from '../../components/Chip';
import { Keypad } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { SegmentedControl } from '../../components/SegmentedControl';
import { useCalculator } from '../../state/CalculatorContext';
import { useTheme } from '../../theme';
import { SUPPORTED_CURRENCIES } from '../../utils/currency';
import type { RoundingMode } from '../../utils/engine';

const ROUNDING_OPTIONS: { value: RoundingMode; label: string }[] = [
  { value: 'none', label: 'Exact' },
  { value: 'roundTotalUp', label: 'Total ↑ $' },
  { value: 'roundPerPersonUp', label: 'Each ↑ $' },
  { value: 'roundTipToDollar', label: 'Tip → $' },
];

export function OptionsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch, currency, format } = useCalculator();
  const { spacing, typography, colors } = useTheme();

  const evenMode = state.splitMode === 'even';

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Bill options</Text>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Currency</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
          >
            {SUPPORTED_CURRENCIES.map(({ code, symbol }) => (
              <Chip
                key={code}
                label={`${symbol} ${code}`}
                selected={state.currencyCode === code}
                onPress={() => dispatch({ type: 'setCurrency', code })}
              />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: spacing.sm }}>
          <NumberInput
            label="Sales tax included in bill"
            value={state.taxText}
            placeholder={format(0)}
            currency={currency}
            focused
          />
          <Keypad
            decimalEnabled={currency.digits > 0}
            onKey={(key) => dispatch({ type: 'keypadKey', field: 'tax', key })}
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Tip is based on</Text>
          <SegmentedControl
            options={[
              { value: 'preTax', label: 'Pre-tax subtotal' },
              { value: 'postTax', label: 'Bill incl. tax' },
            ]}
            value={state.tipBase}
            onChange={(value) => dispatch({ type: 'setTipBase', value })}
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Rounding{evenMode ? '' : ' · even splits only'}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {ROUNDING_OPTIONS.map(({ value, label }) => (
              <Chip
                key={value}
                label={label}
                selected={state.rounding === value}
                disabled={!evenMode}
                onPress={() => dispatch({ type: 'setRounding', value })}
              />
            ))}
          </View>
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            Rounding always works in your server&apos;s favor — the difference goes to the tip.
          </Text>
        </View>
      </View>
    </BottomSheet>
  );
}
