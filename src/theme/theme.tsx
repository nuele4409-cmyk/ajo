import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { readJSON, writeJSON } from '@/lib/storage';
import { palette, type Colors, type Scheme } from './tokens';

export type AppearancePref = 'automatic' | 'light' | 'dark';

type ThemeValue = {
  scheme: Scheme;
  colors: Colors;
  pref: AppearancePref;
  setPref: (p: AppearancePref) => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);
const KEY = 'ajo.appearance';

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<AppearancePref>(() => readJSON<AppearancePref>(KEY) ?? 'automatic');
  const scheme: Scheme = pref === 'automatic' ? (system === 'dark' ? 'dark' : 'light') : pref;
  const value = useMemo<ThemeValue>(
    () => ({
      scheme,
      colors: palette[scheme],
      pref,
      setPref: (p) => {
        setPrefState(p);
        writeJSON(KEY, p);
      },
    }),
    [scheme, pref],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside AppThemeProvider');
  return v;
}
