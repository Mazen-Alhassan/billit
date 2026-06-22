import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { displayNameFor, useCalculator } from '../../state/CalculatorContext';
import { forgetName, loadFrequentNames, rememberName } from '../../storage/frequentNames';
import { useTheme } from '../../theme';

interface PersonSheetProps {
  visible: boolean;
  /** null = add a new person */
  personId: string | null;
  onClose: () => void;
}

/**
 * Name (or rename) a person. Names are remembered locally so frequent
 * companions show up as one-tap quick-add chips next time.
 */
export function PersonSheet({ visible, personId, onClose }: PersonSheetProps) {
  const { state, dispatch } = useCalculator();
  const { colors, radii, spacing, typography } = useTheme();

  const editing = personId ? state.people.find((p) => p.id === personId) : undefined;
  const [name, setName] = useState('');
  const [frequent, setFrequent] = useState<string[]>([]);

  // Re-seed the field when the sheet opens or targets a different person
  const resetKey = visible ? (personId ?? 'new') : null;
  const [prevKey, setPrevKey] = useState<string | null>(null);
  if (resetKey !== prevKey) {
    setPrevKey(resetKey);
    if (resetKey !== null) setName(editing?.name ?? '');
  }

  useEffect(() => {
    if (visible) {
      loadFrequentNames().then(setFrequent); // async — no sync setState in effect
    }
  }, [visible]);

  const save = () => {
    const trimmed = name.trim();
    if (editing) {
      dispatch({ type: 'renamePerson', id: editing.id, name: trimmed });
    } else {
      dispatch({ type: 'addPerson', name: trimmed });
    }
    if (trimmed.length > 0) {
      rememberName(trimmed).catch(() => {});
    }
    onClose();
  };

  // Hold a frequent-name chip to remove it (frees up the list).
  const promptForget = (n: string) => {
    Alert.alert(`Remove “${n}”?`, 'Takes it out of your frequent names.', [
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          forgetName(n)
            .then(setFrequent)
            .catch(() => {});
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const editingIndex = editing ? state.people.indexOf(editing) : state.people.length;
  const preview = name.trim() || (editing ? displayNameFor(editing, editingIndex) : 'New person');

  return (
    // dropBy trims the sheet's bottom padding so there's less empty space below
    // the buttons while the keyboard is up.
    <BottomSheet visible={visible} onClose={onClose} dropBy={spacing.xl}>
      <View style={{ gap: spacing.lg }}>
        <View style={[styles.titleRow, { gap: spacing.md }]}>
          <Avatar name={preview} size="lg" />
          <Text style={[typography.heading, { color: colors.textPrimary }]}>
            {editing ? 'Edit person' : 'Add person'}
          </Text>
        </View>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor={colors.textTertiary}
          autoFocus
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={save}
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

        {frequent.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>Frequent</Text>
            <View style={[styles.chips, { gap: spacing.sm }]}>
              {frequent.slice(0, 8).map((n) => (
                <Chip
                  key={n}
                  label={n}
                  selected={n === name.trim()}
                  onPress={() => setName(n)}
                  onLongPress={() => promptForget(n)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Button title={editing ? 'Save name' : 'Add person'} onPress={save} />
        {editing && state.people.length > 1 ? (
          <Button
            title="Remove from split"
            variant="ghost"
            size="md"
            onPress={() => {
              dispatch({ type: 'removePerson', id: editing.id });
              onClose();
            }}
          />
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  input: { borderCurve: 'continuous' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
