import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { APP_PREFERENCES_KEY, onDataRestored, withDataStorage } from '../backup/storage';
import { coloredSurfaces, customPalette } from './theme-colors';
import { accents, DEFAULT_ACCENT, restorePreferences, type Preferences } from './theme-preferences';

export { accents, DEFAULT_ACCENT, type Accent, type Appearance, type CalendarTextMode } from './theme-preferences';

function colorsFor(dark: boolean, preferences: Preferences) {
  const { accent, customHex, savedColorName, savedColors, calendarTextMode, calendarTextHex } = preferences;
  const hex = accent === 'saved' ? savedColors.find((entry) => entry.name === savedColorName)?.hex :
    accent === 'custom' ? customHex : null;
  const preset = accent === 'saved' || accent === 'custom' ? DEFAULT_ACCENT : accent;
  const chosen = hex ? customPalette(hex) : accents[preset];
  const sample = hex ?? ('sample' in chosen ? chosen.sample : null);
  const paint = coloredSurfaces(chosen, sample);
  const calendarInk = calendarTextMode === 'white' ? '#FFFFFF' :
    calendarTextMode === 'black' ? '#000000' : calendarTextMode === 'custom' ? calendarTextHex : paint.ink;
  return {
    dark,
    background: dark ? '#111726' : '#F3F6FC',
    surface: dark ? '#1B2436' : '#FFFFFF',
    field: dark ? '#222C40' : '#F4F7FD',
    text: dark ? '#F1F5FF' : '#16223C',
    muted: dark ? '#ADBADA' : '#536582',
    faint: dark ? '#8291B0' : '#627490',
    border: dark ? '#35415A' : '#E1E8F3',
    accent: dark ? chosen.dark : chosen.main,
    solid: paint.solid,
    onSolid: paint.ink,
    onCalendarHero: calendarInk,
    onCalendarSelection: calendarInk,
    heroPanel: paint.ink === '#FFFFFF' ? '#14234F47' : '#FFFFFF60',
    heroButton: paint.ink === '#FFFFFF' ? '#FFFFFF26' : '#FFFFFF6B',
    heroBorder: paint.ink === '#FFFFFF' ? '#FFFFFF35' : '#16223C35',
    soft: dark ? chosen.darkSoft : chosen.soft,
    gradient: paint.gradient,
    weekend: dark ? '#FFA5AF' : '#B73E54',
    error: dark ? '#FFADB8' : '#B12843',
    events: {
      solar: dark
        ? { background: '#163B3F', border: '#39777B', text: '#A7E9E4' }
        : { background: '#DCF6F3', border: '#82C7C4', text: '#07565A' },
      lunar: dark
        ? { background: '#49331D', border: '#90663B', text: '#FFDBA6' }
        : { background: '#FFF0D9', border: '#E3B16D', text: '#79430B' },
    },
  };
}

export type Colors = ReturnType<typeof colorsFor>;

type Theme = Preferences & {
  colors: Colors;
  loaded: boolean;
  storageError: boolean;
  update: (preferences: Partial<Preferences> | ((previous: Preferences) => Partial<Preferences>)) => void;
  t: (vi: string, en: string) => string;
};

const ThemeContext = createContext<Theme | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState(() => restorePreferences(null));
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const current = useRef(preferences);

  useEffect(() => {
    let active = true;
    function apply(raw: string | null) {
      current.current = restorePreferences(raw ? JSON.parse(raw) : null);
      setPreferences(current.current);
      setStorageError(false);
    }
    const unsubscribe = onDataRestored((values) => apply(values.get(APP_PREFERENCES_KEY) ?? null));
    void withDataStorage(async () => {
      try {
        const saved = await AsyncStorage.getItem(APP_PREFERENCES_KEY);
        if (active) apply(saved);
      } catch {
        if (active) setStorageError(true);
      } finally {
        if (active) setLoaded(true);
      }
    }).catch(() => { if (active) { setStorageError(true); setLoaded(true); } });
    return () => { active = false; unsubscribe(); };
  }, []);

  function update(next: Parameters<Theme['update']>[0]) {
    void withDataStorage(async () => {
      const base = current.current;
      const value = { ...base, ...(typeof next === 'function' ? next(base) : next) };
      await AsyncStorage.setItem(APP_PREFERENCES_KEY, JSON.stringify(value));
      current.current = value;
      setPreferences(value);
      setStorageError(false);
    }).catch(() => setStorageError(true));
  }

  const dark = preferences.appearance === 'system' ? systemScheme === 'dark' : preferences.appearance === 'dark';
  return (
    <ThemeContext.Provider value={{ ...preferences, colors: colorsFor(dark, preferences), loaded, storageError, update, t: (vi, en) => preferences.language === 'en' ? en : vi }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('AppThemeProvider is required');
  return theme;
}
