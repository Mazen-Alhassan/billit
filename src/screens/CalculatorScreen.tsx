import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  runOnJS,
  SlideInDown,
  SlideOutDown,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '../components/AnimatedNumber';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Keypad } from '../components/Keypad';
import { LivingGlow } from '../components/LivingGlow';
import { NumberInput } from '../components/NumberInput';
import { OutstandingDebts } from '../components/OutstandingDebts';
import { PullToReset } from '../components/PullToReset';
import { Stepper } from '../components/Stepper';
import { MAX_CONTENT_WIDTH } from '../constants';
import { useCalculator } from '../state/CalculatorContext';
import { useNav } from '../state/NavContext';
import { loadIous, type Iou } from '../storage/ledger';
import { defaultSnapshot } from '../state/types';
import { useTheme } from '../theme';
import { minorUnitsToText } from '../utils/currency';
import { suggestNiceTotal } from '../utils/fairness';
import { CustomTipSheet } from './sheets/CustomTipSheet';
import { OptionsSheet } from './sheets/OptionsSheet';
import { PersonSheet } from './sheets/PersonSheet';
import { SaveSheet } from './sheets/SaveSheet';
import { ShareSheet } from './sheets/ShareSheet';

const TIP_PRESETS = [10, 15, 20, 0];

// ↕️ MANUAL KNOB: extra gap below the header when the keypad is CLOSED.
// 0 = content centers itself (or sits at the top + scrolls when it's tall, e.g.
// many people). Bigger = pushed further down. Can't clip — the ScrollView uses
// centerContent, so a long split always scrolls instead of hiding under the bar.
const CONTENT_DROP = 20;

// 🔻 Space reserved under the split so it never hides behind the floating Share
// bar. Lower this if you want a few more people to fit before it starts to
// scroll; raise it if the split ever overlaps the Share bar.
const SETTLE_BAR_CLEARANCE = 92;

// ♻️ How far you must pull DOWN from the top to wipe everything and start over.
// Deliberately long so it can't happen by accident — raise it to make resetting
// even harder, lower it to make it easier.
const RESET_THRESHOLD = 130;

// 🌿 Ambient jade glow at the bottom. Higher alpha = more visible/greener.
// GLOW_REACH stretches the radius so it fades out higher while the bright core
// stays pinned to the bottom edge (raising GLOW_HEIGHT instead drifts the core
// up). Light mode runs stronger + reaches higher so it doesn't wash out.
const GLOW_ALPHA = { light: 0.26, dark: 0.16 } as const;
const GLOW_HEIGHT = { light: '72%', dark: '70%' } as const;
const GLOW_REACH = { light: 1.45, dark: 1 } as const;

export type CalculatorSheet = 'customtip' | 'options' | 'person' | 'save' | 'share' | null;

export function CalculatorScreen({
  initialSheet = null,
  initialKeypadOpen = false,
}: {
  initialSheet?: CalculatorSheet;
  initialKeypadOpen?: boolean;
}) {
  const { state, results, dispatch, currency, format } = useCalculator();
  const { navigate } = useNav();
  const { colors, spacing, radii, typography, shadows, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  const [sheet, setSheet] = useState<CalculatorSheet>(initialSheet);
  const [personId, setPersonId] = useState<string | null>(null);
  // Keypad stays hidden until the Bill field is tapped (demo links open it for screenshots)
  const [keypadOpen, setKeypadOpen] = useState(initialKeypadOpen);
  // Easter egg: tapping the hero total makes the digits hop
  const [heroBump, setHeroBump] = useState(0);

  // IOU ledger for the empty-state "who owes you" panel
  const [ious, setIous] = useState<Iou[]>([]);
  const reloadLedger = useCallback(() => {
    loadIous()
      .then(setIous)
      .catch(() => {});
  }, []);
  useEffect(reloadLedger, [reloadLedger]);

  // Pull-down-to-reset: drag the screen down past RESET_THRESHOLD and release to
  // wipe everything back to a clean slate (currency preserved).
  const pull = useSharedValue(0);
  const armed = useSharedValue(0);
  const [resetReady, setResetReady] = useState(false);

  const onArm = useCallback((ready: boolean) => {
    setResetReady(ready);
    if (ready) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
  }, []);

  const doReset = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setResetReady(false);
    setKeypadOpen(false);
    dispatch({
      type: 'loadSnapshot',
      snapshot: { ...defaultSnapshot(), currencyCode: state.currencyCode },
    });
  }, [dispatch, state.currencyCode]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      const p = Math.max(0, -e.contentOffset.y);
      pull.value = p;
      if (p >= RESET_THRESHOLD && armed.value === 0) {
        armed.value = 1;
        runOnJS(onArm)(true);
      } else if (p < RESET_THRESHOLD && armed.value === 1) {
        armed.value = 0;
        runOnJS(onArm)(false);
      }
    },
    onEndDrag: () => {
      if (pull.value >= RESET_THRESHOLD && !keypadOpen) {
        runOnJS(doReset)();
      }
    },
  });

  const itemsMode = state.splitMode === 'items';
  const customActive = state.tipType === 'flat' || !TIP_PRESETS.includes(state.tipPercent);
  const customLabel = !customActive
    ? 'Custom'
    : state.tipType === 'flat'
      ? format(results.tipCents)
      : `${state.tipPercent}%`;

  const unevenActive = state.splitMode !== 'even';

  const heroParts = [`${format(results.billCents)} bill`];
  if (results.taxCents > 0) heroParts.push(`${format(results.taxCents)} tax incl.`);
  heroParts.push(`${format(results.tipCents)} tip`);

  // Fairness: one-tap "round the total up to a nice number" (opt-in via Options)
  const nice = state.roundUpSuggestion
    ? suggestNiceTotal(results.totalCents, 10 ** currency.digits)
    : null;
  const applyNiceTotal = (targetCents: number) => {
    const flat = Math.max(0, targetCents - results.billCents);
    dispatch({
      type: 'setCustomTip',
      tipType: 'flat',
      percent: state.tipPercent,
      flatText: minorUnitsToText(flat, currency.digits),
    });
  };

  // Contextual settle bar: fills the bottom space once there's a bill, with the
  // headline number + a one-tap Share. Hidden when empty (calm glow) or typing.
  const evenSplit = state.splitMode === 'even';
  const eachCents = results.perPerson[0]?.owesCents ?? 0;
  const peopleCount = state.people.length;
  const settlePrimary = evenSplit ? `${format(eachCents)} each` : `${format(results.totalCents)}`;
  const settleSecondary = evenSplit
    ? `split between ${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}`
    : `total · ${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}`;
  const showSettleBar = results.totalCents > 0 && !keypadOpen;
  // Empty state (no bill yet, keypad down) → show the "who owes you" ledger
  const showLedger = results.totalCents === 0 && !keypadOpen;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
      ]}
    >
      {/* Living jade glow — breathes and drifts behind all content */}
      <LivingGlow
        color={colors.accent}
        alpha={GLOW_ALPHA[scheme]}
        height={GLOW_HEIGHT[scheme]}
        reach={GLOW_REACH[scheme]}
      />

      {/* Header — pinned at the top; everything else sits below it */}
      <View style={[styles.headerWrap, { paddingHorizontal: spacing.xl }]}>
        <View style={styles.headerRow}>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>
            billit<Text style={{ color: colors.accent }}>.</Text>
          </Text>
          <View style={[styles.headerIcons, { gap: spacing.lg }]}>
            <Pressable onPress={() => setSheet('share')} accessibilityLabel="Share" hitSlop={8}>
              <Ionicons name="share-outline" size={23} color={colors.textTertiary} />
            </Pressable>
            <Pressable onPress={() => setSheet('save')} accessibilityLabel="Save" hitSlop={8}>
              <Ionicons name="bookmark-outline" size={22} color={colors.textTertiary} />
            </Pressable>
            <Pressable onPress={() => navigate('history')} accessibilityLabel="History" hitSlop={8}>
              <Ionicons name="time-outline" size={24} color={colors.textTertiary} />
            </Pressable>
            <Pressable onPress={() => setSheet('options')} accessibilityLabel="Options" hitSlop={8}>
              <Ionicons name="options-outline" size={24} color={colors.textTertiary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Pull-to-reset indicator, centered just under the header */}
      {!keypadOpen ? (
        <View pointerEvents="none" style={styles.pullIndicator}>
          <PullToReset pull={pull} threshold={RESET_THRESHOLD} ready={resetReady} />
        </View>
      ) : null}

      <Animated.ScrollView
        style={styles.flex}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        // Always allow the downward bounce so pull-to-reset works even when the
        // content fits without scrolling.
        alwaysBounceVertical
        // Top-anchored (not centered): the calculator sits in the same spot
        // whether or not a bill is entered, and only scrolls once it genuinely
        // overflows (≈ more than 6 people). No clipping, no "pushed down" jump.
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          gap: spacing.md,
          maxWidth: MAX_CONTENT_WIDTH,
          width: '100%',
          alignSelf: 'center',
          // Gap below the header (only when the keypad is down)
          paddingTop: keypadOpen ? 0 : CONTENT_DROP,
          // Clear the floating settle bar so a long split doesn't hide behind it
          paddingBottom: showSettleBar ? SETTLE_BAR_CLEARANCE : insets.bottom + 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero — tap the total for a playful little roll (easter egg) */}
        <View style={styles.hero}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
          <Pressable
            onPress={() => {
              setHeroBump((b) => b + 1);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            }}
            accessibilityLabel="Total with tip"
          >
            <AnimatedNumber cents={results.totalCents} format={format} bump={heroBump} />
          </Pressable>
          <Text style={[typography.footnote, { color: colors.textSecondary }]}>
            {heroParts.join(' · ')}
          </Text>
        </View>

        {/* Bill entry */}
        <NumberInput
          label={itemsMode ? 'Bill · from items' : 'Bill'}
          value={itemsMode ? minorUnitsToText(results.billCents, currency.digits) : state.billText}
          placeholder={format(0)}
          currency={currency}
          focused={!itemsMode && keypadOpen}
          onPress={itemsMode ? () => navigate('uneven') : () => setKeypadOpen(true)}
        />

        {/* Tip presets */}
        <View style={[styles.chipRow, { gap: spacing.sm }]}>
          {TIP_PRESETS.map((percent) => (
            <Chip
              key={percent}
              label={`${percent}%`}
              selected={state.tipType === 'percent' && state.tipPercent === percent}
              onPress={() => dispatch({ type: 'setTipPercent', value: percent })}
            />
          ))}
          <Chip label={customLabel} selected={customActive} onPress={() => setSheet('customtip')} />
        </View>

        {/* Round-up suggestion (opt-in via Bill options → Rounding) */}
        {nice ? (
          <Animated.View
            entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}
            exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
          >
            <Pressable
              style={[styles.niceRow, { gap: spacing.xs }]}
              onPress={() => applyNiceTotal(nice.targetCents)}
              accessibilityRole="button"
              accessibilityLabel={`Round total up to ${format(nice.targetCents)}`}
            >
              <Ionicons name="sparkles-outline" size={15} color={colors.accent} />
              <Text style={[typography.subhead, { color: colors.accent, fontWeight: '600' }]}>
                Round up to {format(nice.targetCents)} · +{format(nice.deltaCents)} tip
              </Text>
            </Pressable>
          </Animated.View>
        ) : null}

        {/* Split */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.splitHeader}>
            <Text style={[typography.headline, { color: colors.textPrimary }]}>Split between</Text>
            <Stepper
              value={state.people.length}
              onIncrement={() =>
                dispatch({ type: 'setPeopleCount', count: state.people.length + 1 })
              }
              onDecrement={() =>
                dispatch({ type: 'setPeopleCount', count: state.people.length - 1 })
              }
            />
          </View>

          <View style={[styles.peopleWrap, { gap: spacing.sm }]}>
            {results.perPerson.map(({ person, displayName, owesCents }) => (
              <Pressable
                key={person.id}
                style={[
                  styles.personTile,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radii.md,
                    paddingVertical: spacing.sm,
                    gap: spacing.xs,
                  },
                ]}
                onPress={() => {
                  setPersonId(person.id);
                  setSheet('person');
                }}
                accessibilityLabel={`Edit ${displayName}`}
              >
                <Avatar name={displayName} />
                <Text
                  style={[typography.footnote, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {displayName.split(' ')[0]}
                </Text>
                <Text style={[typography.moneySmall, { color: colors.positive }]}>
                  {format(owesCents)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[styles.unevenRow, { gap: spacing.xs }]}
            onPress={() => {
              if (!unevenActive) dispatch({ type: 'setSplitMode', value: 'items' });
              navigate('uneven');
            }}
            accessibilityRole="button"
          >
            <Ionicons name="git-branch-outline" size={16} color={colors.accent} />
            <Text style={[typography.subhead, { color: colors.accent, fontWeight: '600' }]}>
              {unevenActive
                ? `Uneven split on · ${state.splitMode === 'items' ? 'items' : 'shares'}`
                : 'Split unevenly'}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={colors.accent} />
          </Pressable>
        </Card>

        {/* Empty-state "who owes you" ledger, filling the space below the split */}
        {showLedger ? (
          <Animated.View
            entering={FadeIn.duration(280).reduceMotion(ReduceMotion.System)}
            style={styles.ledger}
          >
            <OutstandingDebts ious={ious} onChanged={reloadLedger} />
          </Animated.View>
        ) : null}
      </Animated.ScrollView>

      {/* Contextual settle bar floating in the bottom glow */}
      {showSettleBar ? (
        <View
          pointerEvents="box-none"
          style={[styles.settleWrap, { bottom: Math.max(insets.bottom, spacing.md) }]}
        >
          <Animated.View
            entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)}
            exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
            style={[
              styles.settleBar,
              { backgroundColor: colors.surface, borderRadius: radii.xl },
              shadows.floating,
            ]}
          >
            <View style={styles.settleText}>
              <Text
                style={[typography.headline, { color: colors.textPrimary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {settlePrimary}
              </Text>
              <Text
                style={[typography.footnote, { color: colors.textTertiary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {settleSecondary}
              </Text>
            </View>
            <Pressable
              onPress={() => setSheet('share')}
              style={[
                styles.settleCta,
                { backgroundColor: colors.accent, borderRadius: radii.pill },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Share the split"
            >
              <Ionicons name="share-outline" size={18} color={colors.onAccent} />
              <Text
                style={[typography.subhead, { color: colors.onAccent, fontWeight: '700' }]}
                maxFontSizeMultiplier={1.3}
              >
                Share
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}

      {/* Tap anywhere around the keypad to dismiss it */}
      {keypadOpen && !itemsMode ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setKeypadOpen(false)}
          accessibilityLabel="Dismiss keypad"
        />
      ) : null}

      {/* Keypad bed — slides up when the Bill field is tapped */}
      {keypadOpen && !itemsMode ? (
        <Animated.View
          entering={SlideInDown.duration(260).reduceMotion(ReduceMotion.System)}
          exiting={SlideOutDown.duration(200).reduceMotion(ReduceMotion.System)}
          style={[
            styles.keypadBed,
            {
              backgroundColor: colors.surfaceSunken,
              borderTopLeftRadius: radii.xl,
              borderTopRightRadius: radii.xl,
              padding: spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.sm),
            },
          ]}
        >
          <View style={styles.keypadInner}>
            <Keypad
              decimalEnabled={currency.digits > 0}
              onKey={(key) => {
                if (!itemsMode) dispatch({ type: 'keypadKey', field: 'bill', key });
              }}
            />
          </View>
        </Animated.View>
      ) : null}

      <CustomTipSheet visible={sheet === 'customtip'} onClose={() => setSheet(null)} />
      <OptionsSheet visible={sheet === 'options'} onClose={() => setSheet(null)} />
      <PersonSheet
        visible={sheet === 'person'}
        personId={personId}
        onClose={() => {
          setSheet(null);
          setPersonId(null);
        }}
      />
      <SaveSheet
        visible={sheet === 'save'}
        onClose={() => {
          setSheet(null);
          reloadLedger(); // a saved split may have created new IOUs
        }}
      />
      <ShareSheet visible={sheet === 'share'} onClose={() => setSheet(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  // The empty-state ledger gets a little breathing room above it
  ledger: { marginTop: 8 },
  pullIndicator: {
    position: 'absolute',
    top: 96,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  headerWrap: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingBottom: 4 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  hero: { alignItems: 'center', gap: 2 },
  chipRow: { flexDirection: 'row', justifyContent: 'center' },
  niceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  splitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  peopleWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  personTile: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    borderCurve: 'continuous',
  },
  unevenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
  },
  keypadBed: { borderCurve: 'continuous' },
  keypadInner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  settleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  settleBar: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingLeft: 20,
    paddingRight: 12,
    borderCurve: 'continuous',
  },
  settleText: { flex: 1, paddingRight: 12 },
  settleCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderCurve: 'continuous',
  },
});
