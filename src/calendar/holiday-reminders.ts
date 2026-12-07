import { restoreEventReminder, type EventReminder, type ReminderEvent } from './event-schedule.ts';
import { builtInObservances } from './events.ts';
import { MIN_YEAR, formatDate, lunarToSolar } from './lunar.ts';
import type { Language } from '../ui/language';

export type HolidayReminders = Record<string, EventReminder>;

export function restoreHolidayReminders(value: unknown): HolidayReminders | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const entries = builtInObservances('vi').flatMap(({ id }) => {
    const reminder = Object.hasOwn(value, id) && restoreEventReminder((value as Record<string, unknown>)[id]);
    return reminder ? [[id, reminder] as const] : [];
  });
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function holidayReminderEvents(reminders: HolidayReminders | undefined, language: Language): ReminderEvent[] {
  if (!reminders) return [];
  return builtInObservances(language).flatMap(({ id, title, calendar, day, month }) => {
    const reminder = reminders[id];
    if (!reminder) return [];
    const date = { year: MIN_YEAR, day, month };
    const anchor = calendar === 'solar' ? date : lunarToSolar({ ...date, leap: false });
    if (!anchor) return [];
    return [{
      id, title, calendar, dateKey: formatDate(anchor), holiday: true,
      schedule: { frequency: 'yearly', leapPolicy: 'regular', shortMonth: 'skip', reminder },
    }];
  });
}
