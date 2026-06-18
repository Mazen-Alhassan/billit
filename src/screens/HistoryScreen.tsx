import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeOut,
  LinearTransition,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '../components/BottomSheet';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { MAX_CONTENT_WIDTH } from '../constants';
import { useCalculator } from '../state/CalculatorContext';
import { useNav } from '../state/NavContext';
import type { HistoryEntry } from '../state/types';
import { getHistoryStore } from '../storage/history';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { buildShareText } from '../utils/shareSummary';

// ⏱️ How fast the screen slides off when you swipe back. Lower = snappier.
const SWIPE_OUT_MS = 60;

function dateLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** Each entry renders in the currency it was saved with (USD for legacy). */
function entryFormatter(entry: HistoryEntry): (cents: number) => string {
  const code = entry.snapshot?.currencyCode || 'USD';
  return (cents: number) => formatMinorUnits(cents, code);
}

export function HistoryScreen() {
  const { dispatch } = useCalculator();
  const { back, navigate } = useNav();
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<HistoryEntry | null>(null);

  // Edge-swipe back: drag from the far-left edge toward the right to exit.
  // Only horizontal drags starting within EDGE px are claimed, so the back
  // arrow, the entry taps, and vertical scrolling all keep working.
  const dragX = useSharedValue(0);
  const backRef = useRef(back);
  backRef.current = back;
  const screenStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dragX.value }] }));

  const swipe = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        g.x0 < 28 && g.dx > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => {
        dragX.value = Math.max(0, g.dx);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > 90 || g.vx > 0.4) {
          dragX.value = withTiming(
            screenWidth,
            { duration: SWIPE_OUT_MS, reduceMotion: ReduceMotion.System },
            (done) => {
              if (done) runOnJS(backRef.current)();
            },
          );
        } else {
          dragX.value = withTiming(0, { duration: 220, reduceMotion: ReduceMotion.System });
        }
      },
      onPanResponderTerminate: () => {
        dragX.value = withTiming(0, { duration: 220, reduceMotion: ReduceMotion.System });
      },
    }),
  ).current;

  const refresh = useCallback(() => {
    getHistoryStore()
      .list()
      .then(setEntries)
      .catch(() => setEntries([]));
  }, []);

  useEffect(refresh, [refresh]);

  const reopen = (entry: HistoryEntry, duplicate: boolean) => {
    dispatch({
      type: 'loadSnapshot',
      snapshot: duplicate ? { ...entry.snapshot, placeName: '' } : entry.snapshot,
    });
    setSelected(null);
    navigate('calc');
  };

  const shareEntry = async (entry: HistoryEntry) => {
    try {
      await Share.share({
        message: buildShareText({
          placeName: entry.placeName ?? undefined,
          totalCents: entry.totalCents,
          tipCents: entry.tipCents,
          lines: entry.breakdown,
          format: entryFormatter(entry),
        }),
      });
    } catch {
      // dismissed
    }
  };

  const remove = async (entry: HistoryEntry) => {
    await getHistoryStore().remove(entry.id);
    setSelected(null);
    refresh();
  };

  return (
    <Animated.View
      {...swipe.panHandlers}
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
        screenStyle,
      ]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.xl,
            gap: spacing.md,
            maxWidth: MAX_CONTENT_WIDTH,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={back} hitSlop={8} accessibilityLabel="Back" style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>History</Text>
          <View style={styles.backBtn} />
        </View>

        {entries.length === 0 ? (
          <Card variant="sunken" style={{ marginTop: spacing.lg }}>
            <Text style={[typography.subhead, { color: colors.textSecondary }]}>
              Saved splits land here. Tap Save on any bill to keep it — everything stays on your
              phone.
            </Text>
          </Card>
        ) : (
          entries.map((entry) => (
            <Animated.View
              key={entry.id}
              // Fade out in place (no slide → no janky frame), while the rest
              // glide up to close the gap.
              exiting={FadeOut.duration(200).reduceMotion(ReduceMotion.System)}
              layout={LinearTransition.duration(260).reduceMotion(ReduceMotion.System)}
            >
              <Pressable onPress={() => setSelected(entry)}>
                <Card style={[styles.entryRow, { gap: spacing.md }]}>
                  <View style={styles.entryText}>
                    <Text style={[typography.headline, { color: colors.textPrimary }]}>
                      {entry.placeName ?? 'Bill split'}
                    </Text>
                    <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                      {dateLabel(entry.createdAt)} · {entry.breakdown.length}{' '}
                      {entry.breakdown.length === 1 ? 'person' : 'people'}
                    </Text>
                  </View>
                  <Text style={[typography.moneySmall, { color: colors.textPrimary }]}>
                    {entryFormatter(entry)(entry.totalCents)}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                </Card>
              </Pressable>
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* dropBy trims the sheet's bottom padding → Delete sits closer to the
          bottom edge. Bigger = lower (capped at the home-indicator inset). */}
      <BottomSheet visible={selected !== null} onClose={() => setSelected(null)} dropBy={70}>
        {selected ? (
          <View style={{ gap: spacing.lg }}>
            <View style={{ gap: 2 }}>
              <Text style={[typography.heading, { color: colors.textPrimary }]}>
                {selected.placeName ?? 'Bill split'}
              </Text>
              <Text style={[typography.subhead, { color: colors.textSecondary }]}>
                {dateLabel(selected.createdAt)} · {entryFormatter(selected)(selected.totalCents)}
              </Text>
            </View>
            <View style={{ gap: spacing.sm }}>
              {selected.breakdown.map((line) => (
                <View key={line.name} style={styles.breakdownRow}>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>{line.name}</Text>
                  <Text style={[typography.moneySmall, { color: colors.positive }]}>
                    {entryFormatter(selected)(line.owesCents)}
                  </Text>
                </View>
              ))}
            </View>
            <Button title="Re-open" onPress={() => reopen(selected, false)} />
            <View style={[styles.actionRow, { gap: spacing.sm }]}>
              <View style={styles.flex}>
                <Button
                  title="Duplicate"
                  variant="secondary"
                  size="md"
                  onPress={() => reopen(selected, true)}
                />
              </View>
              <View style={styles.flex}>
                <Button
                  title="Share"
                  variant="secondary"
                  size="md"
                  onPress={() => shareEntry(selected)}
                />
              </View>
            </View>
            <Button title="Delete" variant="ghost" size="md" onPress={() => remove(selected)} />
          </View>
        ) : (
          <View />
        )}
      </BottomSheet>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingBottom: 48 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { width: 32 },
  entryRow: { flexDirection: 'row', alignItems: 'center' },
  entryText: { flex: 1, gap: 1 },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionRow: { flexDirection: 'row' },
});
