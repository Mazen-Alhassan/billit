import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '../components/AnimatedNumber';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Keypad } from '../components/Keypad';
import { NumberInput } from '../components/NumberInput';
import { Stepper } from '../components/Stepper';
import { useTheme } from '../theme';

const PEOPLE = [
  { name: 'You', amount: '$33.23' },
  { name: 'Maya Chen', amount: '$33.24' },
  { name: 'Sam Ortiz', amount: '$33.24' },
];

/**
 * High-fidelity STATIC mockup of the main calculator screen. Nothing here is
 * wired to real logic — it exists to judge the look, hierarchy, and layout.
 */
export function MockupScreen() {
  const { colors, spacing, radii, typography } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 32) },
      ]}
    >
      <View style={[styles.content, { paddingHorizontal: spacing.xl, gap: spacing.lg }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>
            billit<Text style={{ color: colors.accent }}>.</Text>
          </Text>
          <Ionicons name="ellipsis-horizontal-circle" size={26} color={colors.textTertiary} />
        </View>

        {/* Hero: the total */}
        <View style={styles.hero}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
          <AnimatedNumber value={99.71} />
          <Text style={[typography.footnote, { color: colors.textSecondary }]}>
            $84.50 bill · $15.21 tip
          </Text>
        </View>

        {/* Bill entry */}
        <NumberInput label="Bill" value="84.50" focused />

        {/* Tip presets */}
        <View style={[styles.chipRow, { gap: spacing.sm }]}>
          <Chip label="10%" />
          <Chip label="15%" />
          <Chip label="18%" selected />
          <Chip label="20%" />
          <Chip label="Custom" />
        </View>

        {/* Split */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.splitHeader}>
            <Text style={[typography.headline, { color: colors.textPrimary }]}>Split between</Text>
            <Stepper value={3} />
          </View>
          <View style={[styles.peopleRow, { gap: spacing.sm }]}>
            {PEOPLE.map((person) => (
              <View
                key={person.name}
                style={[
                  styles.person,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radii.md,
                    paddingVertical: spacing.md,
                    gap: spacing.xs,
                  },
                ]}
              >
                <Avatar name={person.name} />
                <Text style={[typography.footnote, { color: colors.textSecondary }]}>
                  {person.name.split(' ')[0]}
                </Text>
                <Text style={[typography.moneySmall, { color: colors.positive }]}>
                  {person.amount}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      </View>

      {/* Keypad bed — docked, recessed */}
      <View
        style={[
          styles.keypadBed,
          {
            backgroundColor: colors.surfaceSunken,
            borderTopLeftRadius: radii.xl,
            borderTopRightRadius: radii.xl,
            padding: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <Keypad onKey={() => {}} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  chipRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  splitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  peopleRow: {
    flexDirection: 'row',
  },
  person: {
    flex: 1,
    alignItems: 'center',
    borderCurve: 'continuous',
  },
  keypadBed: {
    borderCurve: 'continuous',
  },
});
