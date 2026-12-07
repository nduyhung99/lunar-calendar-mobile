import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { defaultEventSchedule, matchesOccurrence } from '../src/calendar/event-schedule.ts';
import type { DayNote } from '../src/calendar/events.ts';
import { formatDate, lunarToSolar } from '../src/calendar/lunar.ts';
import { eventSearchBounds, eventSearchDays } from '../src/calendar/upcoming-events.ts';

const december = {
  today: { day: 5, month: 12, year: 2026 },
  range: 7 as const,
  direction: 'upcoming' as const,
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
  deepStrictEqual(eventSearchDays(input).map(({ date }) => formatDate(date)), ['05/12/2026', '11/12/2026']);
  deepStrictEqual(eventSearchDays({ ...input, range: 30 }).map(({ date }) => formatDate(date)),
    ['05/12/2026', '11/12/2026', '12/12/2026', '25/12/2026', '01/01/2027', '03/01/2027']);
});

test('search folds Vietnamese marks and Đ, matches localized aliases, and respects source filters', () => {
  const personal: DayNote = { id: 'personal', dateKey: '25/12/2026', title: 'Đón ông dịp Giáng Sinh', calendar: 'solar', personal: true };
  const input = { ...december, range: 30 as const, notesFor: (date: Parameters<typeof formatDate>[0]) =>
    formatDate(date) === personal.dateKey ? [personal] : [] };
  const ids = (options: Partial<Parameters<typeof eventSearchDays>[0]>) =>
    eventSearchDays({ ...input, ...options }).flatMap(({ events }) => events.map((event) => event.id));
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
  const days = eventSearchDays({
    ...december, today: { day: 1, month: 2, year: 2027 }, query: 'ngay gio', source: 'personal',
    notesFor: (date, lunar) => matchesOccurrence(anchor, 'lunar', schedule, date, lunar) ? [note] : [],
  });
  ok(days.length === 1);
  equal(formatDate(days[0].date), '05/02/2027');
  equal(days[0].lunar.day, 29);
  equal(days[0].events[0].id, note.id);
});

test('past search excludes today and orders matching dates newest first', () => {
  const notes: DayNote[] = [
    { id: 'today', dateKey: '05/12/2026', title: 'Đón ông', calendar: 'solar', personal: true },
    { id: 'yesterday', dateKey: '04/12/2026', title: 'Đón ông', calendar: 'solar', personal: true },
    { id: 'seventh', dateKey: '28/11/2026', title: 'Đón ông', calendar: 'lunar', personal: true },
    { id: 'eighth', dateKey: '27/11/2026', title: 'Đón ông', calendar: 'lunar', personal: true },
  ];
  const input = {
    ...december, direction: 'past' as const, source: 'personal' as const, query: 'don ong',
    notesFor: (date: Parameters<typeof formatDate>[0]) => notes.filter((note) => note.dateKey === formatDate(date)),
  };
  deepStrictEqual(eventSearchDays(input).map(({ date }) => formatDate(date)), ['04/12/2026', '28/11/2026']);
  deepStrictEqual(eventSearchDays({ ...input, range: { months: 2 } }).map(({ date }) => formatDate(date)),
    ['04/12/2026', '28/11/2026', '27/11/2026']);
});

test('month ranges cross years, clamp short months and include the displayed bounds', () => {
  const span = (today: Parameters<typeof formatDate>[0], months: 1 | 2 | 12, direction: 'upcoming' | 'past') => {
    const bounds = eventSearchBounds(today, { months }, direction);
    return bounds && [formatDate(bounds.first), formatDate(bounds.last)];
  };
  deepStrictEqual(span(december.today, 2, 'upcoming'), ['05/12/2026', '05/02/2027']);
  deepStrictEqual(span(december.today, 12, 'past'), ['05/12/2025', '04/12/2026']);
  deepStrictEqual(span({ year: 2028, month: 1, day: 31 }, 1, 'upcoming'), ['31/01/2028', '29/02/2028']);
  deepStrictEqual(span({ year: 2027, month: 3, day: 31 }, 1, 'past'), ['28/02/2027', '30/03/2027']);
  deepStrictEqual(span({ year: 2099, month: 12, day: 30 }, 12, 'upcoming'), ['30/12/2099', '31/12/2099']);
  equal(span({ year: 1900, month: 1, day: 1 }, 12, 'past'), null);
  const note: DayNote = { id: 'last', dateKey: '05/02/2027', title: 'Giỗ', calendar: 'lunar', personal: true };
  const results = eventSearchDays({
    ...december, range: { months: 2 }, query: 'gio', source: 'personal',
    notesFor: (date) => formatDate(date) === note.dateKey ? [note] : [],
  });
  deepStrictEqual(results.map(({ date }) => formatDate(date)), ['05/02/2027']);
});

test('widget search includes the exact ten-year boundary and excludes later events', () => {
  const notes: DayNote[] = [
    { id: 'last', dateKey: '05/12/2036', title: 'Đổi hộ chiếu', calendar: 'solar', personal: true },
    { id: 'outside', dateKey: '06/12/2036', title: 'Đổi hộ chiếu', calendar: 'solar', personal: true },
  ];
  const days = eventSearchDays({
    ...december, range: { years: 10 }, query: 'doi ho chieu', source: 'personal',
    notesFor: (date) => notes.filter(({ dateKey }) => formatDate(date) === dateKey),
  });
  deepStrictEqual(days.map(({ date }) => formatDate(date)), ['05/12/2036']);
});

test('custom widget dates include both endpoints and distinguish recurring holiday dates', () => {
  const from = { year: 2028, month: 12, day: 25 };
  const to = { year: 2029, month: 12, day: 25 };
  const days = eventSearchDays({
    ...december, range: { from, to }, query: 'noel', source: 'observance',
  });
  deepStrictEqual(days.map(({ date }) => formatDate(date)), ['25/12/2028', '25/12/2029']);
  deepStrictEqual(eventSearchBounds(december.today, { from, to: from }, 'upcoming'), { first: from, last: from });
  equal(eventSearchBounds(december.today, { from: to, to: from }, 'upcoming'), null);
  deepStrictEqual(eventSearchBounds(december.today, {
    from: { year: 2026, month: 11, day: 1 }, to: { year: 2040, month: 1, day: 1 },
  }, 'upcoming'), { first: december.today, last: { year: 2036, month: 12, day: 5 } });
});

test('past custom search includes both dates, sorts newest first and clips at yesterday', () => {
  const range = { from: { year: 2024, month: 12, day: 25 }, to: { year: 2025, month: 12, day: 25 } };
  const days = eventSearchDays({ ...december, direction: 'past', range, source: 'observance', query: 'noel' });
  deepStrictEqual(days.map(({ date }) => formatDate(date)), ['25/12/2025', '25/12/2024']);
  deepStrictEqual(eventSearchBounds(december.today, {
    from: { year: 2000, month: 1, day: 1 }, to: december.today,
  }, 'past'), { first: { year: 2016, month: 12, day: 5 }, last: { year: 2026, month: 12, day: 4 } });
  equal(eventSearchBounds(december.today, { from: december.today, to: december.today }, 'past'), null);
});
