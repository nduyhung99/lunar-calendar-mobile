import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import {
  defaultEventSchedule, eventOccurrences, futureEventReminders, matchesOccurrence,
  parseEventDate, pendingEventReminder, previewEventOccurrences, restoreEventSchedule,
} from '../src/calendar/event-schedule.ts';
import type { DayNote } from '../src/calendar/events.ts';
import { addDays, formatDate, julianDay, lunarToSolar, solarToLunar, type LunarDate, type SolarDate } from '../src/calendar/lunar.ts';

function solar(lunar: LunarDate): SolarDate {
  const date = lunarToSolar(lunar);
  ok(date);
  return date;
}

test('the editor separates the first occurrence from the next repeat in both calendars', () => {
  const date = { year: 2026, month: 12, day: 6 };
  const schedule = { ...defaultEventSchedule, frequency: 'monthly' as const };
  const nextSolar = { year: 2027, month: 1, day: 6 };
  const nextLunar = solar({ year: 2026, month: 11, day: 28, leap: false });
  for (const [calendar, next] of [['solar', nextSolar], ['lunar', nextLunar]] as const) {
    for (const today of [date, addDays(date, -1)]) {
      deepStrictEqual(previewEventOccurrences(date, calendar, schedule, today), { first: date, next });
      deepStrictEqual(eventOccurrences(date, calendar, schedule, today).next().value, date);
    }
    deepStrictEqual(previewEventOccurrences(date, calendar, schedule, addDays(date, 1)), { first: undefined, next });
  }
});

test('the editor displays the first eligible date when a leap rule excludes the anchor', () => {
  const anchor = solar({ year: 2025, month: 6, day: 15, leap: false });
  const first = solar({ year: 2025, month: 6, day: 15, leap: true });
  const schedule = { ...defaultEventSchedule, frequency: 'yearly' as const, leapPolicy: 'leap-only' as const };
  const expectedNext = eventOccurrences(anchor, 'lunar', schedule, addDays(first, 1)).next().value;
  ok(expectedNext);
  deepStrictEqual(previewEventOccurrences(anchor, 'lunar', schedule, anchor), { first, next: expectedNext });
});

test('annual and monthly lunar events respect the selected leap-month policy', () => {
  const regular = solar({ year: 2025, month: 6, day: 15, leap: false });
  const leap = solar({ year: 2025, month: 6, day: 15, leap: true });
  const nextYear = solar({ year: 2026, month: 6, day: 15, leap: false });
  const yearly = { ...defaultEventSchedule, frequency: 'yearly' as const };
  deepStrictEqual(Array.from(eventOccurrences(regular, 'lunar', yearly, regular)).slice(0, 2), [regular, nextYear]);
  deepStrictEqual(Array.from(eventOccurrences(regular, 'lunar', { ...yearly, leapPolicy: 'both' }, regular)).slice(0, 3),
    [regular, leap, nextYear]);
  equal(eventOccurrences(regular, 'lunar', { ...yearly, leapPolicy: 'leap-only' }, regular).next().value?.day, leap.day);
  deepStrictEqual(eventOccurrences(leap, 'lunar', yearly, leap).next().value, nextYear);
  for (const leapPolicy of ['regular', 'both'] as const) {
    const monthly = { ...yearly, frequency: 'monthly' as const, leapPolicy };
    const dates = Array.from(eventOccurrences(regular, 'lunar', monthly, regular)).slice(0, 3);
    equal(dates.some((date) => julianDay(date) === julianDay(leap)), leapPolicy === 'both');
  }
});

test('lunar day 30 can fall back to day 29 and still anchor future full months to day 30', () => {
  const anchor = solar({ year: 2026, month: 11, day: 30, leap: false });
  const shortDay = solar({ year: 2026, month: 12, day: 29, leap: false });
  const fullDay = solar({ year: 2027, month: 1, day: 30, leap: false });
  const schedule = { ...defaultEventSchedule, frequency: 'monthly' as const };
  deepStrictEqual(Array.from(eventOccurrences(anchor, 'lunar', schedule, anchor)).slice(0, 3), [anchor, shortDay, fullDay]);
  deepStrictEqual(eventOccurrences(anchor, 'lunar', { ...schedule, shortMonth: 'skip' }, addDays(anchor, 1)).next().value, fullDay);

  const expected = new Set(Array.from(eventOccurrences(anchor, 'lunar', schedule, anchor)).slice(0, 6).map(formatDate));
  for (let index = 0; index < 120; index++) {
    const date = addDays(anchor, index);
    const lunar = solarToLunar(date);
    ok(lunar);
    equal(matchesOccurrence(anchor, 'lunar', schedule, date, lunar), expected.has(formatDate(date)));
  }
});

test('local reminders use the actual rolled-back occurrence, account for UTC+7, and skip elapsed times', () => {
  const anchor = solar({ year: 2026, month: 11, day: 30, leap: false });
  const note: DayNote = {
    id: 'event', dateKey: formatDate(anchor), personal: true, title: 'Giỗ', calendar: 'lunar',
    schedule: { ...defaultEventSchedule, frequency: 'monthly', reminder: { daysBefore: 3, time: '06:30' } },
  };
  const now = new Date('2027-01-08T08:00:00Z');
  const reminder = futureEventReminders(note, now).next().value;
  ok(reminder);
  equal(formatDate(reminder.occurrence), '05/02/2027');
  equal(formatDate(reminder.day), '02/02/2027');
  equal(new Date(reminder.timestamp).toISOString(), '2027-02-01T23:30:00.000Z');
  const passed = futureEventReminders(note, new Date(reminder.timestamp)).next().value;
  ok(passed && passed.timestamp > reminder.timestamp);
});

test('Gregorian dates use the same short-month policy and a legacy note stays on its stored date', () => {
  const anchor = { year: 2024, month: 2, day: 29 };
  const schedule = { ...defaultEventSchedule, frequency: 'yearly' as const };
  equal(formatDate(eventOccurrences(anchor, 'solar', schedule, { year: 2025, month: 1, day: 1 }).next().value!), '28/02/2025');
  equal(formatDate(eventOccurrences(anchor, 'solar', { ...schedule, shortMonth: 'skip' }, { year: 2025, month: 1, day: 1 }).next().value!), '29/02/2028');
  equal(restoreEventSchedule(undefined), undefined);
  equal(restoreEventSchedule({ frequency: 'monthly', reminder: { daysBefore: 7, time: '24:00' } })?.reminder, undefined);
  equal(parseEventDate('31/02/2026'), null);
  deepStrictEqual(Array.from(eventOccurrences(anchor, 'lunar', defaultEventSchedule, anchor)), [anchor]);
});

test('an overdue reminder remains eligible while its resolved occurrence is still valid', () => {
  const anchor = solar({ year: 2026, month: 11, day: 30, leap: false });
  const occurrence = solar({ year: 2026, month: 12, day: 29, leap: false });
  const schedule = {
    ...defaultEventSchedule, frequency: 'monthly' as const, reminder: { daysBefore: 3 as const, time: '06:30' },
  };
  const note: DayNote = { id: 'event', dateKey: formatDate(anchor), personal: true, title: 'Giỗ', calendar: 'lunar', schedule };
  const now = new Date('2027-02-01T23:40:00Z');
  equal(pendingEventReminder(note, occurrence, now)?.timestamp, Date.parse('2027-02-01T23:30:00Z'));
  equal(pendingEventReminder({ ...note, schedule: { ...schedule, shortMonth: 'skip' } }, occurrence, now), undefined);
  equal(pendingEventReminder(note, occurrence, new Date('2027-02-01T23:29:59Z')), undefined);
  equal(pendingEventReminder(note, occurrence, new Date('2027-02-05T17:00:00Z')), undefined);
});
