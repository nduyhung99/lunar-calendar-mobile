import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { futureEventReminders, pendingEventReminder } from '../src/calendar/event-schedule.ts';
import { builtInObservances, eventsForDay } from '../src/calendar/events.ts';
import { holidayReminderEvents, restoreHolidayReminders } from '../src/calendar/holiday-reminders.ts';
import { formatDate, solarToLunar } from '../src/calendar/lunar.ts';

test('holiday reminders use the calendar source and fire before each actual date in UTC+7', () => {
  const time = { daysBefore: 3 as const, time: '06:30' };
  const now = new Date('2026-12-07T00:00:00Z');
  const reminders = holidayReminderEvents({ 'solar-1/1': time, 'lunar-1/1': time }, 'vi');
  deepStrictEqual(reminders.map(({ id }) => id), ['solar-1/1', 'lunar-1/1']);
  const next = reminders.map((event) => futureEventReminders(event, now).next().value);
  deepStrictEqual(next.map((item) => item && [
    formatDate(item.occurrence), formatDate(item.day), new Date(item.timestamp).toISOString(),
  ]), [
    ['01/01/2027', '29/12/2026', '2026-12-28T23:30:00.000Z'],
    ['06/02/2027', '03/02/2027', '2027-02-02T23:30:00.000Z'],
  ]);
  const lunar = next[1];
  ok(lunar);
  const passed = new Date(lunar.timestamp + 60_000);
  equal(pendingEventReminder(reminders[1], lunar.occurrence, passed)?.timestamp, lunar.timestamp);
  equal(futureEventReminders(reminders[1], passed).next().value?.occurrence.year, 2028);
});

test('the supported holiday list yields the same dates as calendar cells, including lunar leap years', () => {
  const holidays = builtInObservances('en');
  const settings = Object.fromEntries(holidays.map(({ id }) => [id, { daysBefore: 0, time: '09:00' }]));
  const reminders = holidayReminderEvents(restoreHolidayReminders(settings), 'en');
  equal(reminders.length, holidays.length);
  for (const note of reminders) {
    const occurrence = futureEventReminders(note, new Date('2025-01-01T00:00:00Z')).next().value?.occurrence;
    ok(occurrence);
    const lunar = solarToLunar(occurrence);
    ok(lunar);
    equal(eventsForDay(occurrence, lunar, [], 'en').find(({ id }) => id === note.id)?.title, note.title);
    if (note.calendar === 'lunar') equal(lunar.leap, false);
  }
  deepStrictEqual(restoreHolidayReminders({ 'solar-1/1': { daysBefore: 1, time: '09:00' },
    'lunar-1/1': { daysBefore: 7, time: '27:00' }, unknown: { daysBefore: 0, time: '09:00' } }),
    { 'solar-1/1': { daysBefore: 1, time: '09:00' } });
  equal(restoreHolidayReminders({}), undefined);
});
