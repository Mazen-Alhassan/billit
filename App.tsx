import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CalculatorProvider } from './src/state/CalculatorContext';
import { demoSnapshot, seedDemoHistory } from './src/state/demo';
import { NavProvider, useNav, type Route } from './src/state/NavContext';
import { CalculatorScreen, type CalculatorSheet } from './src/screens/CalculatorScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { MockupScreen } from './src/screens/MockupScreen';
import { UnevenSplitScreen } from './src/screens/UnevenSplitScreen';
import { ComponentsScreen } from './src/screens/demo/ComponentsScreen';
import { FoundationsScreen } from './src/screens/demo/FoundationsScreen';
import { ThemeProvider } from './src/theme';
import type { SplitMode } from './src/state/types';

interface LaunchParams {
  route: Route;
  designPage: 'foundations' | 'components' | 'mockup' | null;
  demo: boolean;
  mode: SplitMode;
  sheet: CalculatorSheet;
  scroll: number;
}

/** Parses review/automation deep links (?screen=&demo=1&mode=&sheet=&scroll=). */
function useLaunchParams(): LaunchParams {
  const url = Linking.useURL();
  return useMemo(() => {
    const get = (key: string): string | undefined => {
      if (!url) return undefined;
      const value = Linking.parse(url).queryParams?.[key];
      return Array.isArray(value) ? value[0] : value;
    };
    const screen = get('screen');
    const designPage =
      screen === 'foundations' || screen === 'components' || screen === 'mockup' ? screen : null;
    const route: Route = screen === 'uneven' || screen === 'history' ? screen : 'calc';
    const modeParam = get('mode');
    const sheetParam = get('sheet');
    return {
      route,
      designPage,
      demo: get('demo') === '1',
      mode: modeParam === 'items' || modeParam === 'shares' ? modeParam : 'even',
      sheet:
        sheetParam === 'customtip' ||
        sheetParam === 'options' ||
        sheetParam === 'save' ||
        sheetParam === 'share'
          ? sheetParam
          : null,
      scroll: Number(get('scroll') ?? 0) || 0,
    };
  }, [url]);
}

export default function App() {
  const [fontsLoaded] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  const params = useLaunchParams();

  useEffect(() => {
    if (params.demo) {
      seedDemoHistory().catch(() => {});
    }
  }, [params.demo]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        {params.designPage ? (
          <DesignPages page={params.designPage} scroll={params.scroll} />
        ) : (
          <CalculatorProvider
            key={`${params.demo}-${params.mode}`}
            initialSnapshot={params.demo ? demoSnapshot(params.mode) : undefined}
          >
            <NavProvider initialRoute={params.route}>
              <Router initialSheet={params.sheet} />
            </NavProvider>
          </CalculatorProvider>
        )}
        <StatusBar style="auto" />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Router({ initialSheet }: { initialSheet: CalculatorSheet }) {
  const { route } = useNav();
  if (route === 'uneven') return <UnevenSplitScreen />;
  if (route === 'history') return <HistoryScreen />;
  return <CalculatorScreen initialSheet={initialSheet} />;
}

/** Design-system review pages, kept reachable via ?screen=foundations etc. */
function DesignPages({
  page,
  scroll,
}: {
  page: 'foundations' | 'components' | 'mockup';
  scroll: number;
}) {
  if (page === 'foundations') return <FoundationsScreen scrollY={scroll} />;
  if (page === 'components') return <ComponentsScreen scrollY={scroll} />;
  return <MockupScreen />;
}
