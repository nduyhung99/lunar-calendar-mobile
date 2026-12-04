import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getDayAlmanac } from '../src/calendar/day-almanac.ts';
import { MAX_YEAR, MIN_YEAR, addDays, solarToLunar } from '../src/calendar/lunar.ts';
import { restoreWidgetPreferences, widgetAppearance } from '../src/widget/appearance.ts';
import { widgetDate, widgetTimeline } from '../src/widget/date.ts';

const gradient = ['#1742CD', '#235DE8'] as const;

test('saved widget options are independent of the app theme and restore old defaults', () => {
  const defaults = restoreWidgetPreferences(undefined);
  deepStrictEqual(defaults, { background: 'theme', text: 'white', themeHex: null });
  deepStrictEqual(widgetAppearance(defaults, gradient, 'vi'), {
    backgroundStart: gradient[0], backgroundEnd: gradient[1], textColor: '#FFFFFF', language: 'vi', decorated: true,
  });
  const custom = restoreWidgetPreferences({ background: 'theme', text: 'black', themeHex: '#7c4' });
  const customAppearance = widgetAppearance(custom, gradient, 'en');
  equal(custom.themeHex, '#77CC44');
  equal(customAppearance.textColor, '#000000');
  equal(customAppearance.decorated, true);
  equal(widgetAppearance({ ...custom, background: 'transparent' }, gradient, 'en').decorated, false);
  ok(customAppearance.backgroundStart !== gradient[0]);
  equal(widgetAppearance({ ...custom, background: 'transparent' }, gradient, 'en').backgroundStart, '#00000000');
  equal(widgetAppearance({ ...custom, background: 'white' }, gradient, 'en').backgroundStart, '#FFFFFF');
  equal(widgetAppearance({ ...custom, background: 'black' }, gradient, 'en').backgroundStart, '#000000');
});

test('widget shows a lunar year and rating, changing at midnight in Vietnam', () => {
  const now = new Date('2026-12-31T16:59:00.000Z');
  const entries = widgetTimeline(widgetAppearance(restoreWidgetPreferences(null), gradient, 'vi'), now);
  equal(entries[0].props.solarDay, '31');
  equal(entries[1].props.solarDay, '1');
  equal(entries[1].props.solarYear, '2027');
  equal(entries[1].date.toISOString(), '2026-12-31T17:00:00.000Z');
  const reference = widgetDate({ day: 4, month: 12, year: 2026 }, 'vi');
  equal(reference.lunarDay, '26');
  equal(reference.lunarYear, 'Năm Bính Ngọ · 2026');
  equal(reference.compactLunarMonth, 'Âm · 10');
  equal(reference.compactLunarYear, 'Bính Ngọ · 2026');
  equal(reference.rating, 'Kém tốt');
  equal(reference.ratingScore, '★ 1,5/5');
});

test('Android widget data matches lunar dates and ratings for the full supported calendar', () => {
  const table = readFileSync(new URL('../modules/lunar-android/android/src/main/res/raw/lunar_widget_days.bin', import.meta.url));
  const first = Date.UTC(MIN_YEAR, 0, 1) / 86_400_000;
  equal(table.readInt32LE(0), first);
  equal(table.length, 4 + (Date.UTC(MAX_YEAR + 1, 0, 1) / 86_400_000 - first) * 2);
  let date = { year: MIN_YEAR, month: 1, day: 1 };
  for (let offset = 4; offset < table.length; offset += 2) {
    const value = table.readUInt16LE(offset);
    const lunar = solarToLunar(date);
    ok(lunar);
    equal(value & 31, lunar.day);
    equal((value >> 5) & 15, lunar.month);
    equal(Boolean(value & (1 << 9)), lunar.leap);
    equal(date.year - ((value >> 10) & 1), lunar.year);
    equal(((value >> 11) & 15) / 2, getDayAlmanac(date, lunar).rating.stars);
    date = addDays(date, 1);
  }
});
