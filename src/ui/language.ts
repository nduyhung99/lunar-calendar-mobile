import type { CalendarType } from '../calendar/events';
import { WEEKDAYS } from '../calendar/lunar.ts';

export type Language = 'vi' | 'en';
export type Translate = (vi: string, en: string) => string;
const englishWeekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function weekdayLabel(index: number, language: Language) {
  return (language === 'en' ? englishWeekdays : WEEKDAYS)[index];
}

export function calendarLabel(calendar: CalendarType, t: Translate) {
  return calendar === 'lunar' ? t('Âm lịch', 'Lunar calendar') : t('Dương lịch', 'Gregorian calendar');
}
