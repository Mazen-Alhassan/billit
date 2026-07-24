import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from './src/components/ErrorBoundary';
import { GroupsProvider } from './src/groups/GroupsContext';
import { NotificationSettingsProvider } from './src/reminders/NotificationSettingsContext';
import { CalculatorProvider } from './src/state/CalculatorContext';
import { demoSnapshot, seedDemoHistory } from './src/state/demo';
import { NavProvider, useNav, type Route } from './src/state/NavContext';
import { CalculatorScreen, type CalculatorSheet } from './src/screens/CalculatorScreen';
import { GroupsScreen } from './src/screens/GroupsScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { MockupScreen } from './src/screens/MockupScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { UnevenSplitScreen } from './src/screens/UnevenSplitScreen';
import { ComponentsScreen } from './src/screens/demo/ComponentsScreen';
import { FoundationsScreen } from './src/screens/demo/FoundationsScreen';
import { ThemeProvider, useTheme } from './src/theme';
import { SUPPORTED_CURRENCIES } from './src/utils/currency';
import { defaultSnapshot, type CalculatorSnapshot, type SplitMode } from './src/state/types';

// ⏱️ How long the calculator/history/uneven screens take to fade in on a screen
// change. Lower = snappier (less perceived blank when leaving History).
const SCREEN_FADE_MS = 110;

interface LaunchParams {
  route: Route;
  designPage: 'foundations' | 'components' | 'mockup' | null;
  demo: boolean;
  mode: SplitMode;
  sheet: CalculatorSheet;
  scroll: number;
  /** Review/QA only: force a starting currency (e.g. JPY) */
  currency: string | null;
  /** Review/QA: 'force' shows onboarding, 'skip' bypasses it */
  onboarding: 'force' | 'skip' | null;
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
    const currencyParam = get('currency');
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
      currency:
        currencyParam && SUPPORTED_CURRENCIES.some((c) => c.code === currencyParam)
          ? currencyParam
          : null,
      onboarding: get('onboarding') === '1' ? 'force' : get('onboarding') === '0' ? 'skip' : null,
    };
  }, [url]);
}

/** Builds the provider's initial snapshot from demo + currency review params. */
function initialSnapshotFor(params: LaunchParams): CalculatorSnapshot | undefined {
  const base = params.demo ? demoSnapshot(params.mode) : undefined;
  if (!params.currency) return base;
  // Switching currency clears typed decimals (mirrors the setCurrency reducer)
  const seed = base ?? defaultSnapshot();
  return { ...seed, currencyCode: params.currency, billText: '', taxText: '', tipFlatText: '' };
}

export default function App() {
  const [fontsLoaded] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  const params = useLaunchParams();

  // 'pending' until we know whether to show onboarding; design pages skip it
  const [showOnboarding, setShowOnboarding] = useState<boolean | 'pending'>('pending');

  useEffect(() => {
    if (params.demo) {
      seedDemoHistory().catch(() => {});
    }
  }, [params.demo]);

  useEffect(() => {
    // Show the welcome screen on every launch, except for QA/demo/design deep
    // links (?onboarding=skip, ?demo=1, ?screen=foundations…).
    if (params.onboarding === 'skip' || params.demo || params.designPage) {
      setShowOnboarding(false);
    } else {
      setShowOnboarding(true);
    }
  }, [params.onboarding, params.demo, params.designPage]);

  if (!fontsLoaded || showOnboarding === 'pending') return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NotificationSettingsProvider>
          <GroupsProvider>
            <ErrorBoundary>
              {showOnboarding ? (
                <OnboardingScreen onDone={() => setShowOnboarding(false)} />
              ) : params.designPage ? (
                <DesignPages page={params.designPage} scroll={params.scroll} />
              ) : (
                <CalculatorProvider
                  key={`${params.demo}-${params.mode}-${params.currency ?? ''}`}
                  initialSnapshot={initialSnapshotFor(params)}
                >
                  <NavProvider initialRoute={params.route}>
                    <Router initialSheet={params.sheet} initialKeypadOpen={params.demo} />
                  </NavProvider>
                </CalculatorProvider>
              )}
            </ErrorBoundary>
            <StatusBar style="auto" />
          </GroupsProvider>
        </NotificationSettingsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Router({
  initialSheet,
  initialKeypadOpen,
}: {
  initialSheet: CalculatorSheet;
  initialKeypadOpen: boolean;
}) {
  const { route } = useNav();
  const { colors } = useTheme();
  const screen =
    route === 'uneven' ? (
      <UnevenSplitScreen />
    ) : route === 'history' ? (
      <HistoryScreen />
    ) : route === 'groups' ? (
      <GroupsScreen />
    ) : (
      <CalculatorScreen initialSheet={initialSheet} initialKeypadOpen={initialKeypadOpen} />
    );
  // Subtle cross-fade on every screen change (e.g. into/out of History).
  // ⏱️ SCREEN_FADE_MS: lower = snappier screen swaps (less "blank" between them).
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.View
        key={route}
        entering={FadeIn.duration(SCREEN_FADE_MS).reduceMotion(ReduceMotion.System)}
        style={{ flex: 1 }}
      >
        {screen}
      </Animated.View>
    </View>
  );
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
