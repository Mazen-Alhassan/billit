import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { useGroups } from '../../groups/GroupsContext';
import type { Group, Member } from '../../groups/balances';
import { useTheme } from '../../theme';
import { SUPPORTED_CURRENCIES } from '../../utils/currency';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Present = editing an existing group; absent = creating a new one */
  group?: Group | null;
}

function tempId(): string {
  return `m_new_${Math.random().toString(36).slice(2, 9)}`;
}

export function GroupSheet({ visible, onClose, group }: Props) {
  const { createGroup, updateGroupMeta } = useGroups();
  const { colors, radii, spacing, typography } = useTheme();

  const [name, setName] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [members, setMembers] = useState<Member[]>([{ id: tempId(), name: 'You', isMe: true }]);
  const [newName, setNewName] = useState('');

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      if (group) {
        setName(group.name);
        setCurrencyCode(group.currencyCode);
        setMembers(group.members);
      } else {
        setName('');
        setCurrencyCode('USD');
        setMembers([{ id: tempId(), name: 'You', isMe: true }]);
      }
      setNewName('');
    }
  }

  // Members referenced by an expense can't be removed (would orphan a split).
  const referenced = new Set<string>();
  if (group) {
    for (const e of group.expenses) {
      referenced.add(e.payerId);
      for (const s of e.splits) referenced.add(s.memberId);
    }
  }

  const addMember = () => {
    const trimmed = newName.trim();
    if (trimmed.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setMembers((prev) => [...prev, { id: tempId(), name: trimmed, isMe: false }]);
    setNewName('');
  };

  const removeMember = (id: string) => {
    setMembers((prev) => {
      const next = prev.filter((m) => m.id !== id);
      // Keep exactly one "me".
      if (!next.some((m) => m.isMe) && next.length > 0) next[0] = { ...next[0], isMe: true };
      return next;
    });
  };

  const setMe = (id: string) => {
    setMembers((prev) => prev.map((m) => ({ ...m, isMe: m.id === id })));
  };

  const cleanMembers = members.map((m) => ({ ...m, name: m.name.trim() })).filter((m) => m.name);
  const canSave = cleanMembers.length > 0;

  const save = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    if (group) {
      await updateGroupMeta(group.id, {
        name: name.trim() || 'Group',
        currencyCode,
        members: cleanMembers,
      });
    } else {
      await createGroup({
        name: name.trim() || 'Group',
        currencyCode,
        members: cleanMembers.map((m) => ({ name: m.name, isMe: m.isMe })),
      });
    }
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} dropBy={spacing.xl}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>
          {group ? 'Edit group' : 'New group'}
        </Text>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Group name — e.g. Lisbon trip"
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
                selected={currencyCode === code}
                onPress={() => setCurrencyCode(code)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Members · tap to mark yourself
          </Text>
          {members.map((m) => {
            const locked = referenced.has(m.id);
            return (
              <Pressable
                key={m.id}
                onPress={() => setMe(m.id)}
                style={[
                  styles.memberRow,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    gap: spacing.sm,
                  },
                ]}
              >
                <Avatar name={m.name} size="sm" />
                <Text
                  style={[typography.subhead, { color: colors.textPrimary, flex: 1 }]}
                  numberOfLines={1}
                >
                  {m.name}
                </Text>
                {m.isMe ? (
                  <Text style={[typography.footnote, { color: colors.accent, fontWeight: '700' }]}>
                    You
                  </Text>
                ) : null}
                {members.length > 1 && !locked ? (
                  <Pressable
                    onPress={() => removeMember(m.id)}
                    hitSlop={8}
                    accessibilityLabel={`Remove ${m.name}`}
                  >
                    <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
                  </Pressable>
                ) : null}
              </Pressable>
            );
          })}

          <View style={[styles.addRow, { gap: spacing.sm }]}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Add a person"
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={addMember}
              style={[
                typography.body,
                styles.input,
                styles.flex,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radii.md,
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                },
              ]}
            />
            <Button title="Add" variant="secondary" size="md" onPress={addMember} />
          </View>
        </View>

        <Button title={group ? 'Save group' : 'Create group'} onPress={save} disabled={!canSave} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { borderCurve: 'continuous' },
  flex: { flex: 1 },
  memberRow: { flexDirection: 'row', alignItems: 'center', borderCurve: 'continuous' },
  addRow: { flexDirection: 'row', alignItems: 'center' },
});
