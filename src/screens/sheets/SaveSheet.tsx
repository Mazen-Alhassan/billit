import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { nextId, useCalculator } from '../../state/CalculatorContext';
import { syncRemindersAfterSave } from '../../reminders/notifications';
import { getHistoryStore } from '../../storage/history';
import { addIous } from '../../storage/ledger';
import { useTheme } from '../../theme';

export function SaveSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, results, dispatch, format } = useCalculator();
  const { colors, radii, spacing, typography } = useTheme();

  const [place, setPlace] = useState(state.placeName);
  const [saved, setSaved] = useState(false);

  // Re-seed when the sheet opens
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPlace(state.placeName);
      setSaved(false);
    }
  }

  const save = async () => {
    const placeName = place.trim();
    dispatch({ type: 'setPlaceName', value: placeName });
    await getHistoryStore().add({
      id: nextId('h'),
      createdAt: Date.now(),
      placeName: placeName || null,
      totalCents: results.totalCents,
      tipCents: results.tipCents,
      breakdown: results.perPerson.map((p) => ({ name: p.displayName, owesCents: p.owesCents })),
      snapshot: { ...state, placeName },
    });
    // Everyone other than you (the payer, person #1) owes you their share — log
    // it to the IOU ledger so the empty calculator can remind you later.
    await addIous(
      results.perPerson
        .slice(1)
        .filter((p) => p.owesCents > 0)
        .map((p) => ({
          name: p.displayName,
          amountCents: p.owesCents,
          currencyCode: state.currencyCode,
          placeName: placeName || null,
        })),
    );
    // Schedule (or refresh) the payback reminders for the people who now owe you.
    // Fire-and-forget so the "Saved ✓" confirmation isn't held up by the OS
    // permission prompt on the very first save.
    syncRemindersAfterSave().catch(() => {});
    setSaved(true);
    setTimeout(onClose, 650);
  };

  return (
    // dropBy trims the sheet's bottom padding so the Save button sits closer to
    // the keyboard while typing a place name. Bigger = less gap.
    <BottomSheet visible={visible} onClose={onClose} dropBy={spacing.xl}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Save to history</Text>
        <Text style={[typography.subhead, { color: colors.textSecondary }]}>
          {format(results.totalCents)} · {state.people.length}{' '}
          {state.people.length === 1 ? 'person' : 'people'}
        </Text>
        <TextInput
          value={place}
          onChangeText={setPlace}
          placeholder="Place (optional) — e.g. Lucali"
          placeholderTextColor={colors.textTertiary}
          autoCapitalize="words"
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
        <Button title={saved ? 'Saved ✓' : 'Save'} onPress={save} disabled={saved} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { borderCurve: 'continuous' },
});
