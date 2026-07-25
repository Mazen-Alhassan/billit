import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import type { Group } from '../../groups/balances';
import { useGroups } from '../../groups/GroupsContext';
import { actionLabel, paymentDirection, requestMessage } from '../../groups/paymentLinks';
import type { Payment } from '../../groups/settle';
import { useTheme } from '../../theme';
import { formatMinorUnits } from '../../utils/currency';

interface Props {
  visible: boolean;
  onClose: () => void;
  group: Group;
  payment: Payment | null;
}

export function SettlePaymentSheet({ visible, onClose, group, payment }: Props) {
  const { recordSettlement } = useGroups();
  const { colors, spacing, typography } = useTheme();
  const [copied, setCopied] = useState(false);
  const [settling, setSettling] = useState(false);

  // Re-seed transient UI state when the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setCopied(false);
      setSettling(false);
    }
  }

  if (!payment) {
    return (
      <BottomSheet visible={visible} onClose={onClose}>
        <View />
      </BottomSheet>
    );
  }

  const from = group.members.find((m) => m.id === payment.fromMemberId);
  const to = group.members.find((m) => m.id === payment.toMemberId);
  const fromName = from ? (from.isMe ? 'You' : from.name) : '—';
  const toName = to ? (to.isMe ? 'You' : to.name) : '—';
  const amount = formatMinorUnits(payment.amountCents, group.currencyCode);
  const direction = paymentDirection(!!from?.isMe, !!to?.isMe);

  const send = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Share.share({
      message: requestMessage({ direction, fromName, toName, amount, place: group.name }),
    }).catch(() => {});
  };

  const copy = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await Clipboard.setStringAsync(amount);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable — non-fatal
    }
  };

  const markSettled = async () => {
    if (settling) return;
    setSettling(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await recordSettlement(group.id, {
        fromId: payment.fromMemberId,
        toId: payment.toMemberId,
        amountCents: payment.amountCents,
      });
    } catch {
      // non-fatal
    }
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.lg }}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>Settle up</Text>

        <View style={[styles.summary, { gap: spacing.sm }]}>
          <Avatar name={fromName} size="lg" />
          <View style={styles.summaryText}>
            <Text style={[typography.headline, { color: colors.textPrimary }]} numberOfLines={1}>
              {fromName} pays {toName}
            </Text>
            <Text style={[typography.subhead, { color: colors.textSecondary }]} numberOfLines={1}>
              {group.name}
            </Text>
          </View>
          <Text style={[typography.moneyMedium, { color: colors.accent }]}>{amount}</Text>
        </View>

        <View style={[styles.actionRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button title={actionLabel(direction)} variant="secondary" size="md" onPress={send} />
          </View>
          <View style={styles.flex}>
            <Button
              title={copied ? 'Copied ✓' : 'Copy amount'}
              variant="secondary"
              size="md"
              onPress={copy}
            />
          </View>
        </View>

        <Button
          title={settling ? 'Settled ✓' : 'Mark as settled'}
          onPress={markSettled}
          disabled={settling}
        />
        <Text style={[typography.footnote, styles.note, { color: colors.textTertiary }]}>
          Recording a payment just updates your balances. Nothing is sent anywhere.
        </Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center' },
  summaryText: { flex: 1 },
  actionRow: { flexDirection: 'row' },
  flex: { flex: 1 },
  note: { textAlign: 'center' },
});
