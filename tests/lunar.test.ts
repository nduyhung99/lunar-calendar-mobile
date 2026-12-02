/// <reference types="node" />

import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, daysInMonth, lunarToSolar, solarToLunar, todayInVietnam } from '../src/calendar/lunar.ts';

test('Vietnamese New Year, leap months and mid-autumn reference dates', () => {
  const references = [
    [2023, 1, 22, 2023, 1, 1, false],
    [2023, 3, 22, 2023, 2, 1, true],
    [2024, 2, 9, 2023, 12, 30, false],
    [2024, 2, 10, 2024, 1, 1, false],
    [2024, 9, 17, 2024, 8, 15, false],
    [2025, 1, 29, 2025, 1, 1, false],
    [2025, 7, 25, 2025, 6, 1, true],
    [2026, 2, 16, 2025, 12, 29, false],
    [2026, 2, 17, 2026, 1, 1, false],
    [1968, 1, 29, 1968, 1, 1, false],
  ] as const;
  for (const [year, month, day, lunarYear, lunarMonth, lunarDay, leap] of references) {
    const solar = { year, month, day };
    const lunar = { year: lunarYear, month: lunarMonth, day: lunarDay, leap };
    deepStrictEqual(solarToLunar(solar), lunar, JSON.stringify(solar));
    deepStrictEqual(lunarToSolar(lunar), solar);
  }
});

test('every supported day converts in both directions with contiguous lunar days', () => {
  let previous: ReturnType<typeof solarToLunar> = null;
  for (let year = 1900; year <= 2099; year++) {
    for (let month = 1; month <= 12; month++) {
      for (let day = 1; day <= daysInMonth(year, month); day++) {
        const date = { year, month, day };
        const lunar = solarToLunar(date);
        ok(lunar);
        deepStrictEqual(lunarToSolar(lunar), date);
        if (previous) {
          if (lunar.day === 1) ok(previous.day === 29 || previous.day === 30);
          else equal(lunar.day, previous.day + 1);
        }
        previous = lunar;
      }
    }
  }
});

test('invalid dates and nonexistent leap months are rejected', () => {
  equal(solarToLunar({ year: 2025, month: 2, day: 29 }), null);
  equal(solarToLunar({ year: 2100, month: 1, day: 1 }), null);
  equal(lunarToSolar({ year: 2024, month: 2, day: 1, leap: true }), null);
  equal(lunarToSolar({ year: 2025, month: 12, day: 30, leap: false }), null);
});

test('today changes at midnight in Vietnam, independently of the system time zone', () => {
  const endOfYear = { year: 2025, month: 12, day: 31 };
  deepStrictEqual(todayInVietnam(new Date('2025-12-31T16:59:59Z')), endOfYear);
  deepStrictEqual(todayInVietnam(new Date('2025-12-31T17:00:00Z')), addDays(endOfYear, 1));
});
