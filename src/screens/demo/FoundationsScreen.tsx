import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { avatarColors, useTheme, type ThemeColors } from '../../theme';
import { DemoPage, Row, Section } from './DemoShell';

const PALETTE_KEYS: { key: keyof ThemeColors; name: string }[] = [
  { key: 'accent', name: 'Accent · Jade' },
  { key: 'accentPressed', name: 'Accent pressed' },
  { key: 'accentSoft', name: 'Accent soft' },
  { key: 'background', name: 'Background' },
  { key: 'surface', name: 'Surface' },
  { key: 'surfaceAlt', name: 'Surface alt' },
  { key: 'textPrimary', name: 'Text primary' },
  { key: 'textSecondary', name: 'Text secondary' },
  { key: 'textTertiary', name: 'Text tertiary' },
  { key: 'positive', name: 'Positive · gets back' },
  { key: 'negative', name: 'Negative · owes' },
  { key: 'warning', name: 'Warning' },
];

export function FoundationsScreen({ scrollY }: { scrollY?: number }) {
  const theme = useTheme();
  const { colors, spacing, radii, typography, scheme } = theme;

  return (
    <DemoPage
      title="Foundations"
      subtitle={
        scheme === 'light' ? 'Light · paper, air, jade' : 'Dark · a quiet room, surfaces step up'
      }
      scrollY={scrollY}
    >
      <Section title="Palette">
        <Row wrap>
          {PALETTE_KEYS.map(({ key, name }) => (
            <View key={key} style={{ width: '31%', gap: spacing.xs }}>
              <View
                style={{
                  height: 56,
                  borderRadius: radii.sm,
                  borderCurve: 'continuous',
                  backgroundColor: colors[key],
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.separator,
                }}
              />
              <Text style={[typography.footnote, { color: colors.textSecondary }]}>{name}</Text>
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                {colors[key].toUpperCase()}
              </Text>
            </View>
          ))}
        </Row>
      </Section>

      <Section title="Avatar identity colors">
        <Row>
          {avatarColors.map((color) => (
            <View
              key={color}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: color }}
            />
          ))}
        </Row>
      </Section>

      <Section title="Type scale · money is the hero">
        <View style={{ gap: spacing.md }}>
          <Specimen label="display 56 · tabular">
            <Text style={[typography.display, { color: colors.textPrimary }]}>$42.50</Text>
          </Specimen>
          <Specimen label="moneyMedium 28">
            <Text style={[typography.moneyMedium, { color: colors.positive }]}>$14.17</Text>
          </Specimen>
          <Specimen label="title 28">
            <Text style={[typography.title, { color: colors.textPrimary }]}>Split fairly</Text>
          </Specimen>
          <Specimen label="heading 22">
            <Text style={[typography.heading, { color: colors.textPrimary }]}>
              Tonight&apos;s bill
            </Text>
          </Specimen>
          <Specimen label="headline 17 semibold">
            <Text style={[typography.headline, { color: colors.textPrimary }]}>
              Add people to split
            </Text>
          </Specimen>
          <Specimen label="body 17">
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              No ads. No accounts. Just the math.
            </Text>
          </Specimen>
          <Specimen label="subhead 15">
            <Text style={[typography.subhead, { color: colors.textSecondary }]}>
              Includes tip and even rounding
            </Text>
          </Specimen>
          <Specimen label="footnote 13">
            <Text style={[typography.footnote, { color: colors.textTertiary }]}>
              Rounded in your favor
            </Text>
          </Specimen>
          <Specimen label="label 12 · caps">
            <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
          </Specimen>
        </View>
      </Section>

      <Section title="Spacing · 4pt grid">
        <Row>
          {([4, 8, 12, 16, 24, 32, 48] as const).map((step) => (
            <View key={step} style={{ alignItems: 'center', gap: spacing.xs }}>
              <View
                style={{
                  width: step,
                  height: 28,
                  borderRadius: 4,
                  backgroundColor: colors.accentSoft,
                  borderWidth: 1,
                  borderColor: colors.accent,
                }}
              />
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>{step}</Text>
            </View>
          ))}
        </Row>
      </Section>

      <Section title="Radii · continuous curves">
        <Row>
          {(
            [
              ['xs', radii.xs],
              ['sm', radii.sm],
              ['md', radii.md],
              ['lg', radii.lg],
              ['xl', radii.xl],
            ] as const
          ).map(([name, value]) => (
            <View key={name} style={{ alignItems: 'center', gap: spacing.xs }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: value,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  borderWidth: 1.5,
                  borderColor: colors.accent,
                }}
              />
              <Text style={[typography.footnote, { color: colors.textTertiary }]}>
                {name} {value}
              </Text>
            </View>
          ))}
        </Row>
      </Section>

      <Section title="Depth">
        <Card>
          <Text style={[typography.headline, { color: colors.textPrimary }]}>Raised card</Text>
          <Text style={[typography.subhead, { color: colors.textSecondary }]}>
            {scheme === 'light'
              ? 'Soft 8% shadow, 16pt blur — depth without weight.'
              : 'No shadow in the dark: a lighter surface and a hairline edge.'}
          </Text>
        </Card>
        <Card variant="sunken">
          <Text style={[typography.headline, { color: colors.textPrimary }]}>Sunken well</Text>
          <Text style={[typography.subhead, { color: colors.textSecondary }]}>
            Recessed fill — where the keypad lives.
          </Text>
        </Card>
      </Section>
    </DemoPage>
  );
}

function Specimen({ label, children }: { label: string; children: React.ReactNode }) {
  const { colors, typography, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.micro }}>
      {children}
      <Text style={[typography.footnote, { color: colors.textTertiary }]}>{label}</Text>
    </View>
  );
}
