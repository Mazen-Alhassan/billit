import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { AnimatedNumber } from '../../components/AnimatedNumber';
import { Avatar, AvatarStack } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Keypad, type KeypadKey } from '../../components/Keypad';
import { NumberInput } from '../../components/NumberInput';
import { Stepper } from '../../components/Stepper';
import { useTheme } from '../../theme';
import { DemoPage, Row, Section } from './DemoShell';

const DEMO_VALUES = [42.5, 7.09, 1284.6, 99.71];
const TIP_LABELS = ['10%', '15%', '18%', '20%', 'Custom'];

function Flex({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1 }}>{children}</View>;
}

export function ComponentsScreen({
  scrollY,
  sheetInitiallyOpen = false,
}: {
  scrollY?: number;
  sheetInitiallyOpen?: boolean;
}) {
  const { colors, spacing, typography } = useTheme();

  const [people, setPeople] = useState(3);
  const [selectedTip, setSelectedTip] = useState('18%');
  const [entry, setEntry] = useState('84.50');
  const [sheetOpen, setSheetOpen] = useState(sheetInitiallyOpen);
  const [valueIndex, setValueIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setValueIndex((i) => (i + 1) % DEMO_VALUES.length), 2400);
    return () => clearInterval(id);
  }, []);

  const onKey = (key: KeypadKey) => {
    setEntry((current) => {
      if (key === 'del') return current.slice(0, -1);
      if (key === '.')
        return current.includes('.') || current.length === 0 ? current : `${current}.`;
      if (current.includes('.') && current.split('.')[1].length >= 2) return current;
      if (current.replace('.', '').length >= 7) return current;
      return current === '0' ? key : current + key;
    });
  };

  return (
    <DemoPage title="Components" subtitle="Every primitive, every state" scrollY={scrollY}>
      <Section title="Button · primary / secondary / ghost">
        <Row>
          <Flex>
            <Button title="Continue" size="md" />
          </Flex>
          <Flex>
            <Button title="Continue" size="md" forcePressed />
          </Flex>
          <Flex>
            <Button title="Continue" size="md" disabled />
          </Flex>
        </Row>
        <Row>
          <Flex>
            <Button title="Add person" variant="secondary" size="md" />
          </Flex>
          <Flex>
            <Button title="Add person" variant="secondary" size="md" forcePressed />
          </Flex>
          <Flex>
            <Button title="Add person" variant="secondary" size="md" disabled />
          </Flex>
        </Row>
        <Row>
          <Flex>
            <Button title="Reset" variant="ghost" size="md" />
          </Flex>
          <Flex>
            <Button title="Reset" variant="ghost" size="md" forcePressed />
          </Flex>
          <Flex>
            <Button title="Reset" variant="ghost" size="md" disabled />
          </Flex>
        </Row>
        <Text style={[typography.footnote, { color: colors.textTertiary }]}>
          default · pressed · disabled
        </Text>
      </Section>

      <Section title="Animated number · rolls on change">
        <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
          <Text style={[typography.label, { color: colors.textTertiary }]}>Total with tip</Text>
          <AnimatedNumber value={DEMO_VALUES[valueIndex]} />
          <Text style={[typography.footnote, { color: colors.textTertiary }]}>
            cycling every 2.4s — digits roll like an odometer
          </Text>
        </Card>
      </Section>

      <Section title="Chips · tip presets">
        <Row wrap>
          {TIP_LABELS.map((label) => (
            <Chip
              key={label}
              label={label}
              selected={label === selectedTip}
              onPress={() => setSelectedTip(label)}
            />
          ))}
          <Chip label="25%" disabled />
        </Row>
      </Section>

      <Section title="Stepper · people count">
        <Stepper
          value={people}
          onIncrement={() => setPeople((n) => Math.min(n + 1, 12))}
          onDecrement={() => setPeople((n) => Math.max(n - 1, 1))}
          max={12}
        />
      </Section>

      <Section title="Number input + signature keypad">
        <NumberInput label="Bill amount" value={entry} focused />
        <NumberInput label="Idle field" value="12.00" />
        <NumberInput label="Empty field" value="" placeholder="$0.00" />
        <Card variant="sunken" style={{ padding: spacing.md }}>
          <Keypad onKey={onKey} />
        </Card>
        <Text style={[typography.footnote, { color: colors.textTertiary }]}>
          No OS keyboard anywhere — light haptic tick per key, medium on delete
        </Text>
      </Section>

      <Section title="Avatars · auto-color from name">
        <Row>
          <Avatar name="Maya Chen" size="sm" />
          <Avatar name="Maya Chen" size="md" />
          <Avatar name="Maya Chen" size="lg" />
          <View style={{ width: 16 }} />
          <Avatar name="Sam Ortiz" />
          <Avatar name="Priya K" />
          <Avatar name="Jordan Lee" />
          <Avatar name="You" />
        </Row>
        <AvatarStack names={['You', 'Maya Chen', 'Sam Ortiz', 'Priya K']} />
      </Section>

      <Section title="Bottom sheet">
        <Button
          title="Open custom tip sheet"
          variant="secondary"
          size="md"
          onPress={() => setSheetOpen(true)}
        />
      </Section>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <View style={{ gap: spacing.lg }}>
          <Text style={[typography.heading, { color: colors.textPrimary }]}>Custom tip</Text>
          <Row wrap>
            {['22%', '25%', '30%'].map((label) => (
              <Chip key={label} label={label} selected={label === '25%'} />
            ))}
          </Row>
          <Button title="Apply" onPress={() => setSheetOpen(false)} />
        </View>
      </BottomSheet>
    </DemoPage>
  );
}
