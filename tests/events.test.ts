/// <reference types="node" />

import { deepStrictEqual, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { eventsForDay, type DayNote } from '../src/calendar/events.ts';
import { lunarToSolar, solarToLunar } from '../src/calendar/lunar.ts';

test('built-in observances follow their respective calendars', () => {
  const christmas = { day: 25, month: 12, year: 2026 };
  const christmasLunar = solarToLunar(christmas);
  ok(christmasLunar);
  deepStrictEqual(eventsForDay(christmas, christmasLunar, []).map(({ title, calendar }) => [title, calendar]),
    [['Giáng sinh', 'solar']]);

  const newYear = { day: 17, month: 2, year: 2026 };
  const newYearLunar = solarToLunar(newYear);
  ok(newYearLunar);
  deepStrictEqual(eventsForDay(newYear, newYearLunar, []).map(({ title, calendar }) => [title, calendar]),
    [['Tết Nguyên đán · Mùng 1', 'lunar']]);
});

test('regular lunar observances do not repeat in a leap month', () => {
  const regular = { day: 15, month: 7, year: 2006, leap: false };
  const leap = { ...regular, leap: true };
  const regularSolar = lunarToSolar(regular);
  const leapSolar = lunarToSolar(leap);
  ok(regularSolar && leapSolar);
  ok(eventsForDay(regularSolar, regular, []).some(({ title }) => title === 'Lễ Vu Lan'));
  ok(!eventsForDay(leapSolar, leap, []).some(({ title }) => title === 'Lễ Vu Lan'));
});

test('the full day keeps personal events of both calendar types alongside observances', () => {
  const solar = { day: 25, month: 12, year: 2026 };
  const lunar = solarToLunar(solar);
  ok(lunar);
  const notes: DayNote[] = [
    { id: 'note-1', title: 'Họp nhóm', calendar: 'solar', personal: true, dateKey: '25/12/2026' },
    { id: 'note-2', title: 'Giỗ gia đình', calendar: 'lunar', personal: true, dateKey: '25/12/2026' },
  ];
  deepStrictEqual(eventsForDay(solar, lunar, notes).map(({ title, calendar }) => [title, calendar]),
    [['Giáng sinh', 'solar'], ['Họp nhóm', 'solar'], ['Giỗ gia đình', 'lunar']]);
});

test('English localizes built-in events and preserves personal names', () => {
  const date = { day: 25, month: 12, year: 2026 };
  const lunar = solarToLunar(date);
  ok(lunar);
  const note: DayNote = { id: 'note', calendar: 'solar', title: 'Họp nhóm', dateKey: '25/12/2026', personal: true };
  deepStrictEqual(eventsForDay(date, lunar, [note], 'en').map(({ title }) => title), ['Christmas', 'Họp nhóm']);
});
