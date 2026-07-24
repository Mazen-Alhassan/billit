import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type Route = 'calc' | 'uneven' | 'history' | 'groups';

interface NavContextValue {
  route: Route;
  navigate: (route: Route) => void;
  back: () => void;
}

const NavContext = createContext<NavContextValue | null>(null);

/** Minimal two-level navigation: calc is home, everything else returns to it. */
export function NavProvider({
  children,
  initialRoute = 'calc',
}: {
  children: ReactNode;
  initialRoute?: Route;
}) {
  const [route, setRoute] = useState<Route>(initialRoute);
  const value = useMemo(
    () => ({ route, navigate: setRoute, back: () => setRoute('calc') }),
    [route],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavContextValue {
  const value = useContext(NavContext);
  if (!value) throw new Error('useNav must be used inside NavProvider');
  return value;
}
