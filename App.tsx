import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComponentsScreen } from './src/screens/demo/ComponentsScreen';
import { FoundationsScreen } from './src/screens/demo/FoundationsScreen';
import { MockupScreen } from './src/screens/MockupScreen';
import { ThemeProvider, useTheme } from './src/theme';

type Page = 'foundations' | 'components' | 'mockup';

const PAGES: { id: Page; label: string }[] = [
  { id: 'foundations', label: 'Foundations' },
  { id: 'components', label: 'Components' },
  { id: 'mockup', label: 'Mockup' },
];

export default function App() {
  const [fontsLoaded] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <DesignReviewApp />
        <StatusBar style="auto" />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/**
 * Design-review shell: hosts the design-system pages and the static mockup.
 * Pages are switchable via the floating control or deep links
 * (?screen=mockup&chrome=0&scroll=900&sheet=1) so every state can be
 * screenshotted from the command line.
 */
function DesignReviewApp() {
  const url = Linking.useURL();
  const [page, setPage] = useState<Page>('foundations');
  const [params, setParams] = useState<{ chrome: boolean; scroll: number; sheet: boolean }>({
    chrome: true,
    scroll: 0,
    sheet: false,
  });

  useEffect(() => {
    if (!url) return;
    const { queryParams } = Linking.parse(url);
    const get = (key: string): string | undefined => {
      const value = queryParams?.[key];
      return Array.isArray(value) ? value[0] : value;
    };
    const screen = get('screen');
    if (screen === 'foundations' || screen === 'components' || screen === 'mockup') {
      setPage(screen);
    }
    setParams({
      chrome: get('chrome') !== '0',
      scroll: Number(get('scroll') ?? 0) || 0,
      sheet: get('sheet') === '1',
    });
  }, [url]);

  return (
    <View style={styles.root}>
      {page === 'foundations' && <FoundationsScreen scrollY={params.scroll} />}
      {page === 'components' && (
        <ComponentsScreen
          key={`${params.sheet}-${params.scroll}`}
          scrollY={params.scroll}
          sheetInitiallyOpen={params.sheet}
        />
      )}
      {page === 'mockup' && <MockupScreen />}
      {params.chrome && <PageSwitcher page={page} onSelect={setPage} />}
    </View>
  );
}

function PageSwitcher({ page, onSelect }: { page: Page; onSelect: (page: Page) => void }) {
  const { colors, radii, spacing, typography, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.switcher,
        {
          bottom: Math.max(insets.bottom, spacing.lg),
          backgroundColor: colors.surface,
          borderRadius: radii.pill,
          padding: spacing.xs,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.separator,
        },
        shadows.floating,
      ]}
    >
      {PAGES.map(({ id, label }) => (
        <Pressable
          key={id}
          onPress={() => onSelect(id)}
          style={{
            backgroundColor: page === id ? colors.accent : 'transparent',
            borderRadius: radii.pill,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
          }}
        >
          <Text
            style={[
              typography.footnote,
              {
                color: page === id ? colors.onAccent : colors.textSecondary,
                fontWeight: '600',
              },
            ]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  switcher: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
  },
});
