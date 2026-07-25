import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { useGroups } from '../../groups/GroupsContext';
import { useTheme } from '../../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function ImportGroupSheet({ visible, onClose }: Props) {
  const { importGroup } = useGroups();
  const { colors, radii, spacing, typography } = useTheme();

  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setCode('');
      setError(false);
      setBusy(false);
    }
  }

  const paste = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const text = await Clipboard.getStringAsync();
      if (text) {
        setCode(text);
        setError(false);
      }
    } catch {
      // clipboard unavailable
    }
  };

  const doImport = async () => {
    if (busy || code.trim().length === 0) return;
    setBusy(true);
    const name = await importGroup(code);
    if (name) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onClose();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(true);
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} dropBy={spacing.xl}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Import a group</Text>
        <Text style={[typography.subhead, { color: colors.textSecondary }]}>
          Paste a group code someone shared with you. A copy lands on your phone — you can add
          expenses from your side.
        </Text>

        <TextInput
          value={code}
          onChangeText={(t) => {
            setCode(t);
            setError(false);
          }}
          placeholder="billit-group-v1:…"
          placeholderTextColor={colors.textTertiary}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            typography.footnote,
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surfaceAlt,
              borderRadius: radii.md,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              borderWidth: 1.5,
              borderColor: error ? colors.negative : 'transparent',
            },
          ]}
        />
        {error ? (
          <Text style={[typography.footnote, { color: colors.negative }]}>
            That code could not be read. Make sure you copied the whole thing.
          </Text>
        ) : null}

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button title="Paste" variant="secondary" size="md" onPress={paste} />
          </View>
          <View style={styles.flex}>
            <Button
              title={busy ? 'Importing…' : 'Import'}
              size="md"
              onPress={doImport}
              disabled={busy || code.trim().length === 0}
            />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { borderCurve: 'continuous', minHeight: 96, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
});
