import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SegmentedControl } from '../components/SegmentedControl';
import { scanReceipt, type ScanSource } from '../scan/scanReceipt';
import { MAX_CONTENT_WIDTH } from '../constants';
import { useCalculator } from '../state/CalculatorContext';
import { useNav } from '../state/NavContext';
import { useTheme } from '../theme';
import type { LineItem } from '../utils/unevenSplit';
import { ItemSheet } from './sheets/ItemSheet';
import { PersonSheet } from './sheets/PersonSheet';

/**
 * The killer feature: uneven splits. "Assign items" builds each person's
 * subtotal from the receipt; "Adjust shares" bumps people up/down with
 * everyone unpinned auto-balancing. Tip and tax distribute proportionally
 * (tip optionally even). Every number reconciles to the penny by engine
 * construction.
 */
export function UnevenSplitScreen() {
  const { state, results, dispatch, format } = useCalculator();
  const { back } = useNav();
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const [itemSheet, setItemSheet] = useState<{ open: boolean; item: LineItem | null }>({
    open: false,
    item: null,
  });
  const [personSheet, setPersonSheet] = useState<{ open: boolean; personId: string | null }>({
    open: false,
    personId: null,
  });
  const [scanning, setScanning] = useState(false);

  const mode = state.splitMode === 'shares' ? 'shares' : 'items';

  const runScan = async (source: ScanSource) => {
    setScanning(true);
    const outcome = await scanReceipt(source);
    setScanning(false);

    if (outcome.status === 'cancelled') return;
    if (outcome.status === 'denied') {
      Alert.alert('Photo access needed', 'Allow photo access in Settings to scan receipts.');
      return;
    }
    if (outcome.status === 'unavailable') {
      Alert.alert(
        'Scanning needs the full app',
        'Receipt scanning runs in the installed Billit app. Add items manually for now.',
      );
      return;
    }
    if (outcome.status === 'error') {
      Alert.alert(
        'Couldn’t read that',
        'Something went wrong. Try another photo or add items manually.',
      );
      return;
    }

    const { items, taxCents, confidence } = outcome.receipt;
    if (items.length === 0) {
      Alert.alert('No items found', 'We couldn’t pick out any line items — add them manually.');
      return;
    }
    dispatch({ type: 'importReceipt', items, taxCents });
    const count = `${items.length} item${items.length === 1 ? '' : 's'}`;
    Alert.alert(
      confidence === 'high' ? 'Receipt added' : 'Added — double-check it',
      confidence === 'high'
        ? `Added ${count}${taxCents ? ` and ${format(taxCents)} tax` : ''}. Tap any item to assign who had it.`
        : `Added ${count}, but the scan was unclear — please review the amounts.`,
    );
  };

  const promptScan = () => {
    Alert.alert('Scan receipt', 'Add items from a photo of the receipt.', [
      { text: 'Take photo', onPress: () => void runScan('camera') },
      { text: 'Choose photo', onPress: () => void runScan('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
      ]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.xl,
            gap: spacing.lg,
            maxWidth: MAX_CONTENT_WIDTH,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable onPress={back} hitSlop={8} accessibilityLabel="Back" style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>Uneven split</Text>
          <View style={styles.backBtn} />
        </View>

        <SegmentedControl
          options={[
            { value: 'items', label: 'Assign items' },
            { value: 'shares', label: 'Adjust shares' },
          ]}
          value={mode}
          onChange={(value) => dispatch({ type: 'setSplitMode', value })}
        />

        {/* People */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>People</Text>
          <View style={[styles.peopleRow, { gap: spacing.sm }]}>
            {results.perPerson.map(({ person, displayName }) => (
              <Pressable
                key={person.id}
                onPress={() => setPersonSheet({ open: true, personId: person.id })}
                style={[
                  styles.personChip,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radii.pill,
                    paddingRight: spacing.md,
                    gap: spacing.xs,
                  },
                ]}
              >
                <Avatar name={displayName} size="sm" />
                <Text style={[typography.subhead, { color: colors.textPrimary }]}>
                  {displayName.split(' ')[0]}
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setPersonSheet({ open: true, personId: null })}
              style={[
                styles.personChip,
                {
                  backgroundColor: colors.accentSoft,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 5,
                  gap: spacing.xs,
                },
              ]}
              accessibilityLabel="Add person"
            >
              <Ionicons name="add" size={18} color={colors.accent} />
              <Text style={[typography.subhead, { color: colors.accent, fontWeight: '600' }]}>
                Add
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Mode content */}
        {mode === 'items' ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>Receipt items</Text>
            {state.items.length === 0 ? (
              <Card variant="sunken">
                <Text style={[typography.subhead, { color: colors.textSecondary }]}>
                  Add each line from the receipt and tag who had it. Untagged items split between
                  everyone.
                </Text>
              </Card>
            ) : (
              state.items.map((item) => (
                <Pressable key={item.id} onPress={() => setItemSheet({ open: true, item })}>
                  <Card style={[styles.itemRow, { gap: spacing.md }]}>
                    <View style={styles.itemText}>
                      <Text style={[typography.headline, { color: colors.textPrimary }]}>
                        {item.label}
                      </Text>
                      <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                        {assigneeLabel(item, state.people, results.perPerson.length)}
                      </Text>
                    </View>
                    <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
                      {format(item.cents)}
                    </Text>
                  </Card>
                </Pressable>
              ))
            )}
            <Button
              title={scanning ? 'Scanning…' : 'Scan receipt'}
              size="md"
              disabled={scanning}
              onPress={promptScan}
            />
            <Button
              title="Add item"
              variant="secondary"
              size="md"
              onPress={() => setItemSheet({ open: true, item: null })}
            />
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.label, { color: colors.textTertiary }]}>
              Shares · unpinned people auto-balance
            </Text>
            {results.perPerson.map(({ person, displayName, subtotalCents, pinned }) => (
              <Card key={person.id} style={[styles.shareRow, { gap: spacing.md }]}>
                <Avatar name={displayName} size="sm" />
                <View style={styles.itemText}>
                  <Text style={[typography.headline, { color: colors.textPrimary }]}>
                    {displayName.split(' ')[0]}
                    {pinned ? <Text style={{ color: colors.accent }}> ·</Text> : null}
                  </Text>
                  {pinned ? (
                    <Pressable onPress={() => dispatch({ type: 'clearPin', personId: person.id })}>
                      <Text style={[typography.footnote, { color: colors.accent }]}>
                        pinned — tap to auto-balance
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
                <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
                  {format(subtotalCents)}
                </Text>
                <BumpButton
                  icon="remove"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    dispatch({ type: 'bumpPin', personId: person.id, deltaCents: -100 });
                  }}
                />
                <BumpButton
                  icon="add"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    dispatch({ type: 'bumpPin', personId: person.id, deltaCents: 100 });
                  }}
                />
              </Card>
            ))}
            {results.pinsOverflowed ? (
              <Text style={[typography.footnote, { color: colors.negative }]}>
                Pinned amounts exceeded the bill — shares reset to even.
              </Text>
            ) : null}
          </View>
        )}

        {/* Tip distribution */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>
            Tip & tax follow each person&apos;s share
          </Text>
          <SegmentedControl
            options={[
              { value: 'proportional', label: 'Tip proportional' },
              { value: 'even', label: 'Tip split evenly' },
            ]}
            value={state.tipDistribution}
            onChange={(value) => dispatch({ type: 'setTipDistribution', value })}
          />
        </View>

        {/* Who owes what */}
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.headline, { color: colors.textPrimary }]}>Who owes what</Text>
          {results.perPerson.map(({ person, displayName, owesCents }) => (
            <View key={person.id} style={styles.owesRow}>
              <View style={[styles.owesLeft, { gap: spacing.sm }]}>
                <Avatar name={displayName} size="sm" />
                <Text style={[typography.body, { color: colors.textPrimary }]}>{displayName}</Text>
              </View>
              <Text style={[typography.moneySmall, { color: colors.positive }]}>
                {format(owesCents)}
              </Text>
            </View>
          ))}
          <View style={[styles.totalRow, { borderTopColor: colors.separator }]}>
            <Text style={[typography.subhead, { color: colors.textSecondary }]}>
              Total incl. {format(results.tipCents)} tip
              {results.taxCents > 0 ? ` & ${format(results.taxCents)} tax` : ''}
            </Text>
            <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
              {format(results.totalCents)}
            </Text>
          </View>
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            ✓ adds up to the penny
          </Text>
        </Card>

        <Button
          title="Use even split instead"
          variant="ghost"
          size="md"
          onPress={() => {
            dispatch({ type: 'setSplitMode', value: 'even' });
            back();
          }}
        />
      </ScrollView>

      <ItemSheet
        visible={itemSheet.open}
        item={itemSheet.item}
        onClose={() => setItemSheet({ open: false, item: null })}
      />
      <PersonSheet
        visible={personSheet.open}
        personId={personSheet.personId}
        onClose={() => setPersonSheet({ open: false, personId: null })}
      />
    </View>
  );
}

function assigneeLabel(
  item: LineItem,
  people: { id: string; name: string }[],
  totalPeople: number,
): string {
  const names = item.assignedTo
    .map((id) => {
      const index = people.findIndex((p) => p.id === id);
      return index >= 0 ? people[index].name.trim().split(' ')[0] || `Person ${index + 1}` : null;
    })
    .filter((n): n is string => n !== null);
  if (names.length === 0) return `Everyone (${totalPeople})`;
  return names.join(', ');
}

function BumpButton({ icon, onPress }: { icon: 'add' | 'remove'; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={[styles.bump, { backgroundColor: colors.surfaceAlt }]}
      accessibilityRole="button"
      accessibilityLabel={icon === 'add' ? 'Increase share' : 'Decrease share'}
    >
      <Ionicons name={icon} size={18} color={colors.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: 48 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { width: 32 },
  peopleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  personChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 3,
    paddingVertical: 3,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  itemText: { flex: 1, gap: 1 },
  shareRow: { flexDirection: 'row', alignItems: 'center' },
  bump: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  owesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  owesLeft: { flexDirection: 'row', alignItems: 'center' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
});
