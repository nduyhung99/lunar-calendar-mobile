import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { restoreCalendarWidgets, type WidgetPreferences } from '../widget/appearance';
import type { CalendarWidget } from '../widget/variants';
import type { Language } from './language';
import { restoreSavedColors, type SavedColor } from './saved-colors';
import { coloredSurfaces, customPalette, normalizeHex } from './theme-colors';

export const accents = {
  blue: { label: 'Xanh dương', english: 'Blue', main: '#235AEF', dark: '#8AA8FF', first: '#1742CD', last: '#235DE8', soft: '#EAF0FF', darkSoft: '#202F55' },
  teal: { label: 'Xanh ngọc', english: 'Teal', main: '#087965', dark: '#52DCBF', first: '#085A52', last: '#08786D', soft: '#DFF6F0', darkSoft: '#163D39' },
  violet: { label: 'Tím', english: 'Violet', main: '#6B43D8', dark: '#B69CFF', first: '#4E2AB8', last: '#764BD8', soft: '#F0EAFE', darkSoft: '#362A56' },
  rose: { label: 'Hồng', english: 'Pink', main: '#BD3669', dark: '#FFA5C5', first: '#931C51', last: '#BD3269', soft: '#FCE9F0', darkSoft: '#4C273D' },
  indigo: { label: 'Xanh da trời', english: 'Sky blue', sample: '#38BDF8', main: '#056DA5', dark: '#7DDCFF', first: '#075682', last: '#096DA5', soft: '#E2F5FF', darkSoft: '#163B54' },
  forest: { label: 'Xanh rừng', english: 'Forest green', main: '#287043', dark: '#8FDEA0', first: '#175132', last: '#287043', soft: '#E5F4E8', darkSoft: '#203D31' },
  coral: { label: 'Cam san hô', english: 'Coral', main: '#A94430', dark: '#FFB2A0', first: '#8B3123', last: '#AD4732', soft: '#FCECE6', darkSoft: '#4E2F2B' },
  gold: { label: 'Xanh chanh', english: 'Lime', sample: '#A3E635', main: '#526A09', dark: '#C3F378', first: '#40590A', last: '#576F0A', soft: '#F0F8D9', darkSoft: '#32451D' },
} as const;

export type Accent = keyof typeof accents;
export type Appearance = 'system' | 'light' | 'dark';
export type CalendarTextMode = 'auto' | 'white' | 'black' | 'custom';
export const DEFAULT_ACCENT: Accent = 'blue';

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

type Preferences = {
  appearance: Appearance;
  accent: Accent | 'custom' | 'saved';
  customHex: string | null;
  savedColorName: string | null;
  language: Language;
  savedColors: SavedColor[];
  calendarTextMode: CalendarTextMode;
  calendarTextHex: string;
  widget: Record<CalendarWidget, WidgetPreferences>;
};
type Theme = Preferences & {
  colors: Colors;
  loaded: boolean;
  storageError: boolean;
  update: (preferences: Partial<Preferences> | ((previous: Preferences) => Partial<Preferences>)) => void;
  t: (vi: string, en: string) => string;
};

const defaults: Preferences = { appearance: 'system', accent: DEFAULT_ACCENT, customHex: null, savedColorName: null, language: 'vi', savedColors: [], calendarTextMode: 'auto', calendarTextHex: '#FFFFFF', widget: restoreCalendarWidgets(null) };
export const APP_PREFERENCES_KEY = 'lunar-calendar.preferences.v1';
const ThemeContext = createContext<Theme | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const current = useRef(defaults);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const saved = await AsyncStorage.getItem(APP_PREFERENCES_KEY);
        if (!saved || !active) return;
        const value = JSON.parse(saved) as Partial<Preferences> | null;
        if (!value) return;
        const { appearance, accent } = value;
        const customHex = typeof value.customHex === 'string' ? normalizeHex(value.customHex) : null;
        const savedColors = restoreSavedColors(value.savedColors);
        const legacyMatches = accent === 'custom' && !Object.hasOwn(value, 'savedColorName')
          ? savedColors.filter((entry) => entry.hex === customHex) : [];
        const savedColorName = accent === 'saved'
          ? savedColors.find((entry) => entry.name === value.savedColorName)?.name ?? null
          : legacyMatches.length === 1 ? legacyMatches[0].name : null;
        current.current = {
          appearance: appearance === 'light' || appearance === 'dark' ? appearance : 'system',
          accent: savedColorName ? 'saved' : accent === 'custom' && customHex ? 'custom' :
            accent && accent !== 'custom' && accent !== 'saved' && Object.hasOwn(accents, accent) ? accent : DEFAULT_ACCENT,
          customHex,
          savedColorName,
          language: value.language === 'en' ? 'en' : 'vi',
          savedColors,
          calendarTextMode: value.calendarTextMode === 'white' || value.calendarTextMode === 'black' || value.calendarTextMode === 'custom'
            ? value.calendarTextMode : defaults.calendarTextMode,
          widget: restoreCalendarWidgets(value.widget),
          calendarTextHex: typeof value.calendarTextHex === 'string'
            ? normalizeHex(value.calendarTextHex) ?? defaults.calendarTextHex : defaults.calendarTextHex,
        };
        setPreferences(current.current);
      } catch {
        if (active) setStorageError(true);
      } finally {
        if (active) setLoaded(true);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  function update(next: Parameters<Theme['update']>[0]) {
    const base = current.current;
    const value = { ...base, ...(typeof next === 'function' ? next(base) : next) };
    current.current = value;
    setPreferences(value);
    writes.current = writes.current.then(async () => {
      try {
        await AsyncStorage.setItem(APP_PREFERENCES_KEY, JSON.stringify(value));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    });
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
