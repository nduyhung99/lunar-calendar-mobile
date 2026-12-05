import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { defaultEventSchedule, matchesOccurrence } from '../src/calendar/event-schedule.ts';
import type { DayNote } from '../src/calendar/events.ts';
import { formatDate, lunarToSolar } from '../src/calendar/lunar.ts';
import { upcomingEventDays } from '../src/calendar/upcoming-events.ts';

const december = {
  today: { day: 5, month: 12, year: 2026 },
  range: 7 as const,
  language: 'vi' as const,
  source: 'all' as const,
  query: '',
  notesFor: () => [] as DayNote[],
};

test('upcoming windows include today and keep dates ordered across New Year', () => {
  const notes: DayNote[] = [
    { id: 'last-week', dateKey: '04/12/2026', title: 'Hôm qua', calendar: 'solar', personal: true },
    { id: 'today', dateKey: '05/12/2026', title: 'Hôm nay', calendar: 'solar', personal: true },
    { id: 'last', dateKey: '11/12/2026', title: 'Ngày thứ bảy', calendar: 'solar', personal: true },
    { id: 'outside', dateKey: '12/12/2026', title: 'Ngày thứ tám', calendar: 'solar', personal: true },
    { id: 'last-month', dateKey: '03/01/2027', title: 'Ngày thứ ba mươi', calendar: 'solar', personal: true },
    { id: 'outside-month', dateKey: '04/01/2027', title: 'Ngày thứ ba mươi mốt', calendar: 'solar', personal: true },
  ];
  const input = { ...december, notesFor: (date: Parameters<typeof formatDate>[0]) => notes.filter((note) => note.dateKey === formatDate(date)) };
  deepStrictEqual(upcomingEventDays(input).map(({ date }) => formatDate(date)), ['05/12/2026', '11/12/2026']);
  deepStrictEqual(upcomingEventDays({ ...input, range: 30 }).map(({ date }) => formatDate(date)),
    ['05/12/2026', '11/12/2026', '12/12/2026', '25/12/2026', '01/01/2027', '03/01/2027']);
});

test('search folds Vietnamese marks and Đ, matches localized aliases, and respects source filters', () => {
  const personal: DayNote = { id: 'personal', dateKey: '25/12/2026', title: 'Đón ông dịp Giáng Sinh', calendar: 'solar', personal: true };
  const input = { ...december, range: 30 as const, notesFor: (date: Parameters<typeof formatDate>[0]) =>
    formatDate(date) === personal.dateKey ? [personal] : [] };
  const ids = (options: Partial<Parameters<typeof upcomingEventDays>[0]>) =>
    upcomingEventDays({ ...input, ...options }).flatMap(({ events }) => events.map((event) => event.id));
  deepStrictEqual(ids({ query: '  giang   SINH ' }), ['solar-25/12', 'personal']);
  deepStrictEqual(ids({ query: 'ong don', source: 'personal' }), ['personal']);
  deepStrictEqual(ids({ query: 'giang sinh', source: 'observance' }), ['solar-25/12']);
  deepStrictEqual(ids({ query: 'noel' }), ['solar-25/12']);
  deepStrictEqual(ids({ query: 'christmas', language: 'en' }), ['solar-25/12']);
  deepStrictEqual(ids({ query: 'giang sinh', range: 7 }), []);
});

test('agenda uses the resolved occurrence date of a recurring lunar note', () => {
  const anchor = lunarToSolar({ year: 2026, month: 11, day: 30, leap: false });
  ok(anchor);
  const schedule = { ...defaultEventSchedule, frequency: 'monthly' as const };
  const note: DayNote = { id: 'series', title: 'Ngày giỗ', dateKey: formatDate(anchor), calendar: 'lunar', personal: true, schedule };
  const days = upcomingEventDays({
    ...december, today: { day: 1, month: 2, year: 2027 }, query: 'ngay gio', source: 'personal',
    notesFor: (date, lunar) => matchesOccurrence(anchor, 'lunar', schedule, date, lunar) ? [note] : [],
  });
  ok(days.length === 1);
  equal(formatDate(days[0].date), '05/02/2027');
  equal(days[0].lunar.day, 29);
  equal(days[0].events[0].id, note.id);
});
