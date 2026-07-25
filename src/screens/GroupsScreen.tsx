import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  ReduceMotion,
  SlideInRight,
  SlideOutRight,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvatarStack } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LivingGlow } from '../components/LivingGlow';
import { MAX_CONTENT_WIDTH } from '../constants';
import { memberBalances, type Group } from '../groups/balances';
import { useGroups } from '../groups/GroupsContext';
import { useNav } from '../state/NavContext';
import { useTheme } from '../theme';
import { formatMinorUnits } from '../utils/currency';
import { GroupDetailScreen } from './GroupDetailScreen';
import { GroupSheet } from './sheets/GroupSheet';
import { ImportGroupSheet } from './sheets/ImportGroupSheet';

const GLOW_ALPHA = { light: 0.24, dark: 0.15 } as const;
const GLOW_HEIGHT = { light: '68%', dark: '66%' } as const;
const GLOW_REACH = { light: 1.4, dark: 1 } as const;

const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/** This member's net across a group (positive = they're owed). */
function myNet(group: Group): number {
  const me = group.members.find((m) => m.isMe);
  if (!me) return 0;
  return memberBalances(group).find((b) => b.memberId === me.id)?.netCents ?? 0;
}

export function GroupsScreen() {
  const { groups } = useGroups();
  const { back } = useNav();
  const { colors, spacing, radii, typography, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const selected = groups.find((g) => g.id === selectedId) ?? null;
  if (selected) {
    return (
      <Animated.View
        key="detail"
        entering={SlideInRight.duration(260).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutRight.duration(220).reduceMotion(ReduceMotion.System)}
        style={StyleSheet.absoluteFill}
      >
        <GroupDetailScreen
          group={selected}
          onBack={() => {
            tap();
            setSelectedId(null);
          }}
          onDeleted={() => setSelectedId(null)}
        />
      </Animated.View>
    );
  }

  const active = groups.filter((g) => !g.archivedAt);

  // Summary hero: your net across all groups, in whichever currency you're most
  // exposed in — a satisfying at-a-glance number on every open.
  const netByCurrency = new Map<string, number>();
  for (const g of active) {
    netByCurrency.set(g.currencyCode, (netByCurrency.get(g.currencyCode) ?? 0) + myNet(g));
  }
  const top = [...netByCurrency.entries()].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const heroNet = top?.[1] ?? 0;
  const heroCode = top?.[0] ?? 'USD';
  const hero =
    heroNet === 0
      ? { label: 'All settled up', value: '', color: colors.textTertiary }
      : heroNet > 0
        ? {
            label: "You're owed",
            value: formatMinorUnits(heroNet, heroCode),
            color: colors.positive,
          }
        : { label: 'You owe', value: formatMinorUnits(-heroNet, heroCode), color: colors.negative };

  const groupLine = (g: Group): { text: string; color: string } => {
    const net = myNet(g);
    if (net === 0) return { text: 'settled up', color: colors.textTertiary };
    return net > 0
      ? { text: `you're owed ${formatMinorUnits(net, g.currencyCode)}`, color: colors.positive }
      : { text: `you owe ${formatMinorUnits(-net, g.currencyCode)}`, color: colors.negative };
  };

  return (
    <Animated.View
      key="list"
      entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <LivingGlow
        color={colors.accent}
        alpha={GLOW_ALPHA[scheme]}
        height={GLOW_HEIGHT[scheme]}
        reach={GLOW_REACH[scheme]}
      />

      <View
        style={[
          styles.headerWrap,
          { paddingTop: Math.max(insets.top, 32), paddingHorizontal: spacing.xl },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={back} hitSlop={8} accessibilityLabel="Back" style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>Groups</Text>
          <View style={styles.rightIcons}>
            <Pressable
              onPress={() => {
                tap();
                setImportOpen(true);
              }}
              hitSlop={8}
              accessibilityLabel="Import a group"
              style={styles.iconBtn}
            >
              <Ionicons name="download-outline" size={22} color={colors.textTertiary} />
            </Pressable>
            <Pressable
              onPress={() => {
                tap();
                setCreateOpen(true);
              }}
              hitSlop={8}
              accessibilityLabel="New group"
              style={styles.iconBtn}
            >
              <Ionicons name="add" size={26} color={colors.accent} />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.xl,
            gap: spacing.md,
            maxWidth: MAX_CONTENT_WIDTH,
            width: '100%',
            alignSelf: 'center',
            paddingBottom: insets.bottom + 32,
          },
        ]}
      >
        {active.length === 0 ? (
          <Animated.View
            entering={FadeInDown.duration(320).reduceMotion(ReduceMotion.System)}
            style={styles.empty}
          >
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: colors.surfaceAlt, borderRadius: radii.xl },
              ]}
            >
              <Ionicons name="people-outline" size={28} color={colors.accent} />
            </View>
            <Text style={[typography.title, { color: colors.textPrimary }]}>
              Split with your people
            </Text>
            <Text style={[typography.subhead, styles.emptyBody, { color: colors.textSecondary }]}>
              Start a group for a trip or your apartment. Track who paid for what and see who owes
              who at a glance — settled in the fewest payments, kept only on your phone.
            </Text>
            <View style={{ width: '100%', marginTop: spacing.md }}>
              <Button
                title="Start a group"
                onPress={() => {
                  tap();
                  setCreateOpen(true);
                }}
              />
            </View>
          </Animated.View>
        ) : (
          <>
            {/* Summary hero */}
            <Animated.View
              entering={FadeInDown.duration(300).reduceMotion(ReduceMotion.System)}
              style={styles.hero}
            >
              <Text style={[typography.label, { color: colors.textTertiary }]}>
                {hero.label}
                {active.length > 0
                  ? ` · ${active.length} ${active.length === 1 ? 'group' : 'groups'}`
                  : ''}
              </Text>
              {hero.value ? (
                <Text style={[typography.display, { color: hero.color }]}>{hero.value}</Text>
              ) : (
                <Text style={[typography.moneyMedium, { color: colors.textSecondary }]}>
                  Everyone&apos;s even
                </Text>
              )}
            </Animated.View>

            {active.map((g, i) => {
              const line = groupLine(g);
              const names = g.members.map((m) => (m.isMe ? 'You' : m.name));
              const shown = names.slice(0, 4);
              const extra = names.length - shown.length;
              return (
                <Animated.View
                  key={g.id}
                  entering={FadeInDown.delay(80 + i * 55)
                    .duration(320)
                    .reduceMotion(ReduceMotion.System)}
                >
                  <Pressable
                    onPress={() => {
                      tap();
                      setSelectedId(g.id);
                    }}
                  >
                    <Card style={[styles.card, { gap: spacing.md, paddingVertical: spacing.lg }]}>
                      <View style={styles.cardTop}>
                        <Text
                          style={[typography.headline, { color: colors.textPrimary, flex: 1 }]}
                          numberOfLines={1}
                        >
                          {g.name}
                        </Text>
                        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                      </View>

                      <View style={[styles.cardMid, { gap: spacing.sm }]}>
                        <AvatarStack names={shown} size="sm" />
                        <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                          {extra > 0
                            ? `+${extra} more`
                            : `${names.length} ${names.length === 1 ? 'person' : 'people'}`}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.cardBottom,
                          { borderTopColor: colors.separator, paddingTop: spacing.sm },
                        ]}
                      >
                        <Text
                          style={[typography.subhead, { color: line.color, fontWeight: '700' }]}
                        >
                          {line.text}
                        </Text>
                        <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                          {g.expenses.length} {g.expenses.length === 1 ? 'expense' : 'expenses'}
                        </Text>
                      </View>
                    </Card>
                  </Pressable>
                </Animated.View>
              );
            })}
          </>
        )}
      </ScrollView>

      <GroupSheet visible={createOpen} onClose={() => setCreateOpen(false)} />
      <ImportGroupSheet visible={importOpen} onClose={() => setImportOpen(false)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 8 },
  headerWrap: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingBottom: 8 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rightIcons: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { width: 32, alignItems: 'center' },
  hero: { alignItems: 'center', gap: 4, paddingVertical: 12 },
  card: { borderCurve: 'continuous' },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardMid: { flexDirection: 'row', alignItems: 'center' },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  empty: { alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 48 },
  emptyIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    marginBottom: 6,
  },
  emptyBody: { textAlign: 'center', lineHeight: 22 },
});
