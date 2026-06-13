import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { nextId, useCalculator } from '../../state/CalculatorContext';
import { getHistoryStore } from '../../storage/history';
import { useTheme } from '../../theme';
import { formatCents } from '../../utils/money';

export function SaveSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, results, dispatch } = useCalculator();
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
    setSaved(true);
    setTimeout(onClose, 650);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Save to history</Text>
        <Text style={[typography.subhead, { color: colors.textSecondary }]}>
          {formatCents(results.totalCents)} · {state.people.length}{' '}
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
