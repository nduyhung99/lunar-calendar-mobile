import { restoreCalendarWidgets, type WidgetPreferences } from '../widget/appearance.ts';
import { restoreCountdownPin, type CountdownPin } from '../calendar/countdown.ts';
import { restoreHolidayReminders, type HolidayReminders } from '../calendar/holiday-reminders.ts';
import { restoreAgendaSelection, type AgendaSelection } from '../widget/agenda.ts';
import type { CalendarWidget } from '../widget/variants';
import type { Language } from './language';
import { restoreSavedColors, type SavedColor } from './saved-colors.ts';
import { normalizeHex } from './theme-colors.ts';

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

export type Preferences = {
  appearance: Appearance;
  accent: Accent | 'custom' | 'saved';
  customHex: string | null;
  savedColorName: string | null;
  language: Language;
  savedColors: SavedColor[];
  calendarTextMode: CalendarTextMode;
  calendarTextHex: string;
  widget: Record<CalendarWidget, WidgetPreferences>;
  agendaSelection: AgendaSelection;
  agendaCalendarStyle?: 'color';
  countdownPin?: CountdownPin;
  holidayReminders?: HolidayReminders;
};
const defaults: Preferences = { appearance: 'system', accent: DEFAULT_ACCENT, customHex: null, savedColorName: null, language: 'vi', savedColors: [], calendarTextMode: 'auto', calendarTextHex: '#FFFFFF', widget: restoreCalendarWidgets(null), agendaSelection: restoreAgendaSelection(null) };

export function restorePreferences(saved: unknown): Preferences {
  if (!saved || typeof saved !== 'object') return defaults;
  const value = saved as Partial<Preferences>;
  const { appearance, accent } = value;
  const customHex = typeof value.customHex === 'string' ? normalizeHex(value.customHex) : null;
  const savedColors = restoreSavedColors(value.savedColors);
  const countdownPin = restoreCountdownPin(value.countdownPin);
  const holidayReminders = restoreHolidayReminders(value.holidayReminders);
  const legacyMatches = accent === 'custom' && !Object.hasOwn(value, 'savedColorName')
    ? savedColors.filter((entry) => entry.hex === customHex) : [];
  const savedColorName = accent === 'saved'
    ? savedColors.find((entry) => entry.name === value.savedColorName)?.name ?? null
    : legacyMatches.length === 1 ? legacyMatches[0].name : null;
  return {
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
    agendaSelection: restoreAgendaSelection(value.agendaSelection),
    ...(value.agendaCalendarStyle === 'color' ? { agendaCalendarStyle: 'color' as const } : {}),
    ...(countdownPin ? { countdownPin } : {}),
    ...(holidayReminders ? { holidayReminders } : {}),
    calendarTextHex: typeof value.calendarTextHex === 'string'
      ? normalizeHex(value.calendarTextHex) ?? defaults.calendarTextHex : defaults.calendarTextHex,
  };
}
