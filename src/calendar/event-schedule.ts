import type { CalendarType, DayNote } from './events';
import {
  MAX_YEAR, addDays, daysInMonth, isSupportedSolar, julianDay, lunarMonthLength, lunarToSolar,
  sameDate, solarToLunar, todayInVietnam, type LunarDate, type SolarDate,
} from './lunar.ts';

export type EventFrequency = 'once' | 'monthly' | 'yearly';
export type LeapPolicy = 'regular' | 'leap-only' | 'both';
export const reminderLeadTimes = [0, 1, 3, 7] as const;
export type EventReminder = { daysBefore: (typeof reminderLeadTimes)[number]; time: string };
export type EventSchedule = {
  frequency: EventFrequency;
  leapPolicy: LeapPolicy;
  shortMonth: 'last-day' | 'skip';
  reminder?: EventReminder;
};
export type ReminderEvent = Pick<DayNote, 'id' | 'title' | 'calendar' | 'dateKey' | 'schedule'> & { holiday?: true };

export const defaultEventSchedule: EventSchedule = { frequency: 'once', leapPolicy: 'regular', shortMonth: 'last-day' };
export const defaultEventReminder: EventReminder = { daysBefore: 0, time: '09:00' };

export function isReminderTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function restoreEventReminder(value: unknown): EventReminder | undefined {
  const reminder = value as Partial<EventReminder> | null;
  return typeof reminder?.time === 'string' && isReminderTime(reminder.time)
    && reminder.daysBefore !== undefined && reminderLeadTimes.includes(reminder.daysBefore)
    ? { daysBefore: reminder.daysBefore, time: reminder.time } : undefined;
}

export function restoreEventSchedule(value: unknown): EventSchedule | undefined {
  if (!value || typeof value !== 'object') return;
  const saved = value as Partial<EventSchedule>;
  const frequency = saved.frequency === 'monthly' || saved.frequency === 'yearly' ? saved.frequency : 'once';
  const leapPolicy = saved.leapPolicy === 'both' || (frequency === 'yearly' && saved.leapPolicy === 'leap-only')
    ? saved.leapPolicy : 'regular';
  const reminder = saved.reminder;
  return {
    frequency, leapPolicy, shortMonth: saved.shortMonth === 'skip' ? 'skip' : 'last-day',
    ...(reminder && typeof reminder.time === 'string' && isReminderTime(reminder.time)
      && reminderLeadTimes.includes(reminder.daysBefore) ? { reminder } : {}),
  };
}

export function parseEventDate(dateKey: string): SolarDate | null {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateKey)) return null;
  const [day, month, year] = dateKey.split('/').map(Number);
  const date = { day, month, year };
  return isSupportedSolar(date) ? date : null;
}

export function allowsLunarMonth(leap: boolean, schedule: EventSchedule) {
  return schedule.leapPolicy === 'both' || leap === (schedule.leapPolicy === 'leap-only');
}

function occurrenceDay(day: number, length: number, shortMonth: EventSchedule['shortMonth']) {
  return shortMonth === 'last-day' ? Math.min(day, length) : day <= length ? day : 0;
}

export function matchesOccurrence(
  anchor: SolarDate, calendar: CalendarType, schedule: EventSchedule, date: SolarDate, lunar: LunarDate,
) {
  if (schedule.frequency === 'once') return sameDate(anchor, date);
  if (julianDay(date) < julianDay(anchor)) return false;

  const original = calendar === 'lunar' ? solarToLunar(anchor) : anchor;
  if (!original) return false;
  const target = calendar === 'lunar' ? lunar : date;
  if (schedule.frequency === 'yearly' && target.month !== original.month) return false;
  if (calendar === 'lunar' && !allowsLunarMonth(lunar.leap, schedule)) return false;
  if (target.day === original.day) return true;
  if (target.day > original.day || target.day < 28 || schedule.shortMonth === 'skip') return false;
  const length = calendar === 'lunar' ? lunarMonthLength(lunar) : daysInMonth(date.year, date.month);
  return length === target.day && original.day > length;
}

/** Yield chronological dates without scanning each day or counting a leap month twice. */
export function* eventOccurrences(anchor: SolarDate, calendar: CalendarType, schedule: EventSchedule, from: SolarDate) {
  const start = julianDay(from) > julianDay(anchor) ? from : anchor;
  const startDay = julianDay(start);
  if (!isSupportedSolar(start)) return;
  if (schedule.frequency === 'once') {
    if (sameDate(anchor, start)) yield anchor;
    return;
  }

  const lunarAnchor = calendar === 'lunar' ? solarToLunar(anchor) : null;
  const lunarStart = lunarAnchor ? solarToLunar(start) : null;
  const reference = lunarAnchor ?? anchor;
  const bound = lunarStart ?? start;
  const leapOptions = schedule.leapPolicy === 'both' ? [false, true] : [schedule.leapPolicy === 'leap-only'];
  for (let year = bound.year; year <= MAX_YEAR; year++) {
    const startMonth = schedule.frequency === 'yearly' ? reference.month : year === bound.year ? bound.month : 1;
    const endMonth = schedule.frequency === 'yearly' ? reference.month : 12;
    for (let month = startMonth; month <= endMonth; month++) {
      if (lunarAnchor) {
        for (const leap of leapOptions) {
          const monthInfo = { year, month, leap };
          const length = lunarMonthLength(monthInfo);
          const day = occurrenceDay(reference.day, length, schedule.shortMonth);
          if (day === 0) continue;
          const date = lunarToSolar({ ...monthInfo, day });
          if (date && julianDay(date) >= startDay) yield date;
        }
      } else {
        const day = occurrenceDay(reference.day, daysInMonth(year, month), schedule.shortMonth);
        const date = { year, month, day };
        if (day > 0 && julianDay(date) >= startDay) yield date;
      }
    }
  }
}

export function previewEventOccurrences(anchor: SolarDate, calendar: CalendarType, schedule: EventSchedule, today: SolarDate) {
  const series = eventOccurrences(anchor, calendar, schedule, anchor);
  const first = series.next().value;
  if (!first) return { first: undefined, next: undefined };
  if (julianDay(first) >= julianDay(today)) return { first, next: series.next().value };
  return { first: undefined, next: eventOccurrences(anchor, calendar, schedule, today).next().value };
}

export function reminderForOccurrence(date: SolarDate, reminder: EventReminder) {
  const day = addDays(date, -reminder.daysBefore);
  const [hour, minute] = reminder.time.split(':').map(Number);
  const timestamp = Date.UTC(day.year, day.month - 1, day.day, hour - 7, minute);
  return { day, timestamp };
}

export function pendingEventReminder(note: ReminderEvent, occurrence: SolarDate, now: Date) {
  const schedule = note.schedule;
  if (!schedule?.reminder || julianDay(occurrence) < julianDay(todayInVietnam(now))) return;
  const reminder = reminderForOccurrence(occurrence, schedule.reminder);
  if (reminder.timestamp > now.getTime()) return;
  const anchor = parseEventDate(note.dateKey);
  const lunar = solarToLunar(occurrence);
  if (anchor && lunar && matchesOccurrence(anchor, note.calendar, schedule, occurrence, lunar)) return reminder;
}

export function* futureEventReminders(note: ReminderEvent, now: Date) {
  const anchor = parseEventDate(note.dateKey);
  const schedule = note.schedule;
  if (!anchor || !schedule?.reminder) return;
  for (const date of eventOccurrences(anchor, note.calendar, schedule, todayInVietnam(now))) {
    const reminder = reminderForOccurrence(date, schedule.reminder);
    if (reminder.timestamp > now.getTime()) yield { ...reminder, occurrence: date };
  }
}
