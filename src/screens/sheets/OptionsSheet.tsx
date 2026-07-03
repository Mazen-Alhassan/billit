import { ScrollView, Text, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Chip } from '../../components/Chip';
import { Keypad } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Toggle } from '../../components/Toggle';
import { useNotificationSettings } from '../../reminders/NotificationSettingsContext';
import { REMINDER_DAY_OPTIONS } from '../../reminders/settings';
import { useCalculator } from '../../state/CalculatorContext';
import { useTheme, useThemeMode } from '../../theme';
import { SUPPORTED_CURRENCIES } from '../../utils/currency';
import type { RoundingMode } from '../../utils/engine';

const ROUNDING_OPTIONS: { value: RoundingMode; label: string }[] = [
  { value: 'none', label: 'Exact' },
  { value: 'roundTotalUp', label: 'Total' },
  { value: 'roundPerPersonUp', label: 'Each' },
  { value: 'roundTipToDollar', label: 'Tip' },
];

/** Common real-world rates; values are the raw text the rate field expects. */
const TAX_RATE_PRESETS = ['5', '8.875', '10', '13', '20'];

export function OptionsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch, currency, format } = useCalculator();
  const { spacing, typography, colors } = useTheme();
  const { isDark, setDark } = useThemeMode();
  const {
    enabled: remindersOn,
    firstDay: reminderDay,
    setEnabled: setRemindersOn,
    setFirstDay: setReminderDay,
  } = useNotificationSettings();

  const evenMode = state.splitMode === 'even';
  const itemsMode = state.splitMode === 'items';
  const rateMode = state.taxMode === 'rate';

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Bill Options</Text>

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
          <Text style={[typography.label, { color: colors.textTertiary }]}>Sales tax</Text>
          <SegmentedControl
            options={[
              { value: 'amount', label: 'Amount' },
              { value: 'rate', label: 'Rate %' },
            ]}
            value={state.taxMode}
            onChange={(value) => dispatch({ type: 'setTaxMode', value })}
          />
          {rateMode ? (
            <>
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {TAX_RATE_PRESETS.map((rate) => (
                  <Chip
                    key={rate}
                    label={`${rate}%`}
                    compact
                    selected={state.taxRateText === rate}
                    onPress={() => dispatch({ type: 'setTaxRateText', value: rate })}
                  />
                ))}
              </View>
              <NumberInput
                label="Tax rate"
                value={state.taxRateText}
                placeholder="0%"
                unit="%"
                focused
              />
              <Keypad onKey={(key) => dispatch({ type: 'keypadKey', field: 'taxRate', key })} />
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                {itemsMode
                  ? 'Added on top of your item subtotal.'
                  : 'The bill you enter is treated as tax-included; we back out the tax.'}
              </Text>
            </>
          ) : (
            <>
              <NumberInput
                label="Tax included in bill"
                value={state.taxText}
                placeholder={format(0)}
                currency={currency}
                focused
              />
              <Keypad
                decimalEnabled={currency.digits > 0}
                onKey={(key) => dispatch({ type: 'keypadKey', field: 'tax', key })}
              />
            </>
          )}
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
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {ROUNDING_OPTIONS.map(({ value, label }) => (
              <Chip
                key={value}
                label={label}
                compact
                selected={state.rounding === value}
                disabled={!evenMode}
                onPress={() => dispatch({ type: 'setRounding', value })}
              />
            ))}
          </View>
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            Rounding always works in your server&apos;s favor — the difference goes to the tip.
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: spacing.xs,
            }}
          >
            <View style={{ flex: 1, paddingRight: spacing.md }}>
              <Text style={[typography.subhead, { color: colors.textPrimary, fontWeight: '600' }]}>
                Suggest a round total
              </Text>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                Show a one-tap “round up to a nice number” on the main screen.
              </Text>
            </View>
            <Toggle
              value={state.roundUpSuggestion}
              onValueChange={(v) => dispatch({ type: 'setRoundUpSuggestion', value: v })}
              accessibilityLabel="Suggest a round total"
            />
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>App options</Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: spacing.md }}>
              <Text style={[typography.subhead, { color: colors.textPrimary, fontWeight: '600' }]}>
                Dark mode
              </Text>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                On for the calm dark look; off for light.
              </Text>
            </View>
            <Toggle value={isDark} onValueChange={setDark} accessibilityLabel="Dark mode" />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: spacing.md }}>
              <Text style={[typography.subhead, { color: colors.textPrimary, fontWeight: '600' }]}>
                Payback reminders
              </Text>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                A gentle nudge a few days after you save a split, so you don&apos;t forget who owes
                you. Stays on your phone.
              </Text>
            </View>
            <Toggle
              value={remindersOn}
              onValueChange={setRemindersOn}
              accessibilityLabel="Payback reminders"
            />
          </View>

          {remindersOn ? (
            <View style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                {REMINDER_DAY_OPTIONS.map((day) => (
                  <Chip
                    key={day}
                    label={`${day} days`}
                    compact
                    selected={reminderDay === day}
                    onPress={() => setReminderDay(day)}
                  />
                ))}
              </View>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                First nudge after {reminderDay} days, with a follow-up 4 days later. Both land at
                6pm.
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}
