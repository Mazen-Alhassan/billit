import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '../components/AnimatedNumber';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Keypad } from '../components/Keypad';
import { NumberInput } from '../components/NumberInput';
import { Stepper } from '../components/Stepper';
import { MAX_CONTENT_WIDTH } from '../constants';
import { useCalculator } from '../state/CalculatorContext';
import { useNav } from '../state/NavContext';
import { useTheme } from '../theme';
import { minorUnitsToText } from '../utils/currency';
import { suggestNiceTotal } from '../utils/fairness';
import { CustomTipSheet } from './sheets/CustomTipSheet';
import { OptionsSheet } from './sheets/OptionsSheet';
import { PersonSheet } from './sheets/PersonSheet';
import { SaveSheet } from './sheets/SaveSheet';
import { ShareSheet } from './sheets/ShareSheet';

const TIP_PRESETS = [15, 18, 20, 25];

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
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const [sheet, setSheet] = useState<CalculatorSheet>(initialSheet);
  const [personId, setPersonId] = useState<string | null>(null);
  // Keypad stays hidden until the Bill field is tapped (demo links open it for screenshots)
  const [keypadOpen, setKeypadOpen] = useState(initialKeypadOpen);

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

  // Fairness: one-tap "round the total up to a nice number" (the gap is tip)
  const nice = suggestNiceTotal(results.totalCents, 10 ** currency.digits);
  const applyNiceTotal = (targetCents: number) => {
    const flat = Math.max(0, targetCents - results.billCents);
    dispatch({
      type: 'setCustomTip',
      tipType: 'flat',
      percent: state.tipPercent,
      flatText: minorUnitsToText(flat, currency.digits),
    });
  };

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
      ]}
    >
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

      <ScrollView
        style={styles.flex}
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
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
          <AnimatedNumber cents={results.totalCents} format={format} />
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

        {/* Round-up suggestion (fairness) */}
        {nice ? (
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
      </ScrollView>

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
            <View style={styles.keypadHeader}>
              <Text style={[typography.label, { color: colors.textTertiary }]}>Enter bill</Text>
              <Pressable
                onPress={() => setKeypadOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Done entering bill"
                hitSlop={8}
              >
                <Text style={[typography.subhead, { color: colors.accent, fontWeight: '700' }]}>
                  Done
                </Text>
              </Pressable>
            </View>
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
      <SaveSheet visible={sheet === 'save'} onClose={() => setSheet(null)} />
      <ShareSheet visible={sheet === 'share'} onClose={() => setSheet(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  // Center the calculator in the space below the pinned header (fills the
  // room freed by the no-longer-docked keypad); top-anchors + scrolls if tall
  content: { flexGrow: 1, justifyContent: 'center', paddingBottom: 16 },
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
  keypadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingBottom: 6,
  },
});
