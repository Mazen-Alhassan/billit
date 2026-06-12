import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SplitStepper } from '../components/SplitStepper';
import { TipSelector } from '../components/TipSelector';
import { useTipCalculator } from '../hooks/useTipCalculator';
import { colors, radii, spacing, typography } from '../theme';
import { formatCurrency } from '../utils/calculations';

export function HomeScreen() {
  const {
    billInput,
    setBillInput,
    tipPercent,
    setTipPercent,
    splitCount,
    incrementSplit,
    decrementSplit,
    breakdown,
  } = useTipCalculator();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.title}>Billit</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Bill amount</Text>
          <TextInput
            style={styles.input}
            value={billInput}
            onChangeText={setBillInput}
            placeholder="0.00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="decimal-pad"
            accessibilityLabel="Bill amount"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Tip</Text>
          <TipSelector selected={tipPercent} onSelect={setTipPercent} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Split between</Text>
          <SplitStepper
            count={splitCount}
            onIncrement={incrementSplit}
            onDecrement={decrementSplit}
          />
        </View>

        <View style={styles.results}>
          <ResultRow label="Tip" value={formatCurrency(breakdown.tipAmount)} />
          <ResultRow label="Total" value={formatCurrency(breakdown.total)} />
          <ResultRow label="Per person" value={formatCurrency(breakdown.perPerson)} emphasized />
        </View>

        <StatusBar style="dark" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ResultRow({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={[styles.resultValue, emphasized && styles.resultValueEmphasized]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    ...typography.amount,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  results: {
    marginTop: 'auto',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resultValue: {
    ...typography.heading,
    color: colors.text,
  },
  resultValueEmphasized: {
    color: colors.success,
    fontSize: 24,
  },
});
