/// <reference types="node" />

import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { getDayAlmanac, getSolarTermDetails, traditionalHours, vietnamClock } from '../src/calendar/day-almanac.ts';
import { solarToLunar, type SolarDate } from '../src/calendar/lunar.ts';

function almanacFor(date: SolarDate) {
  const lunar = solarToLunar(date);
  ok(lunar);
  return getDayAlmanac(date, lunar);
}

test('January 1, 2025 shows Can Chi, Sâm, Đông chí and the six Ngọ-day hours', () => {
  const day = almanacFor({ day: 1, month: 1, year: 2025 });
  deepStrictEqual(day.canChi, { day: 'Canh Ngọ', month: 'Đinh Sửu', year: 'Giáp Thìn' });
  deepStrictEqual(day.guardian, { auspicious: false, name: 'Thiên Lao' });
  equal(day.truc.name, 'Phá');
  equal(day.mansion.name, 'Sâm');
  deepStrictEqual(day.solarTerm, { name: 'Đông chí', next: 'Tiểu hàn', begins: false });
  deepStrictEqual(day.auspiciousHours, [
    { name: 'Tý', range: '23:00–01:00' },
    { name: 'Sửu', range: '01:00–03:00' },
    { name: 'Mão', range: '05:00–07:00' },
    { name: 'Ngọ', range: '11:00–13:00' },
    { name: 'Thân', range: '15:00–17:00' },
    { name: 'Dậu', range: '17:00–19:00' },
  ]);
});

test('July 12, 2023 matches Bích, Trực Kiến, Câu Trần and Nguyệt Đức Hợp', () => {
  const day = almanacFor({ day: 12, month: 7, year: 2023 });
  deepStrictEqual(day.canChi, { day: 'Tân Mùi', month: 'Mậu Ngọ', year: 'Quý Mão' });
  equal(day.mansion.name, 'Bích');
  equal(day.truc.name, 'Kiến');
  equal(day.guardian.name, 'Câu Trần');
  equal(day.monthlyVirtue, true);
  deepStrictEqual(day.rating, { label: 'Khá xấu', stars: 1.5 });
  deepStrictEqual(day.auspiciousHours.map(({ name }) => name), ['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi']);
});

test('solar terms change on the Vietnamese civil day of the boundary', () => {
  const february = { month: 2, year: 2025 };
  equal(almanacFor({ ...february, day: 2 }).solarTerm.name, 'Đại hàn');
  deepStrictEqual(almanacFor({ ...february, day: 3 }).solarTerm, { name: 'Lập xuân', next: 'Vũ thủy', begins: true });
  deepStrictEqual(almanacFor({ ...february, day: 4 }).solarTerm, { name: 'Lập xuân', next: 'Vũ thủy', begins: false });
  deepStrictEqual(almanacFor({ day: 20, month: 3, year: 2025 }).solarTerm, { name: 'Xuân phân', next: 'Thanh minh', begins: true });
  deepStrictEqual(almanacFor({ day: 23, month: 9, year: 2025 }).solarTerm, { name: 'Thu phân', next: 'Hàn lộ', begins: true });
});

test('the Vietnamese clock changes branches at 23:00 and 01:00 local time', () => {
  deepStrictEqual(vietnamClock(new Date('2025-01-01T15:59:00Z')), { time: '22:59', branch: 'Hợi' });
  deepStrictEqual(vietnamClock(new Date('2025-01-01T16:00:00Z')), { time: '23:00', branch: 'Tý' });
  deepStrictEqual(vietnamClock(new Date('2025-01-01T17:00:00Z')), { time: '00:00', branch: 'Tý' });
  deepStrictEqual(vietnamClock(new Date('2025-01-01T18:00:00Z')), { time: '01:00', branch: 'Sửu' });
});

test('all twelve hour ranges follow the same branch boundaries as the clock', () => {
  equal(traditionalHours.length, 12);
  equal(new Set(traditionalHours.map(({ name }) => name)).size, 12);
  for (const [index, { name, range }] of traditionalHours.entries()) {
    const [start, end] = range.split('–');
    const next: (typeof traditionalHours)[number] = traditionalHours[(index + 1) % traditionalHours.length];
    equal(end, next.range.split('–')[0]);
    equal(vietnamClock(new Date(`2025-01-01T${start}:00+07:00`)).branch, name);
    equal(vietnamClock(new Date(`2025-01-01T${end}:00+07:00`)).branch, next.name);
  }
});

test('the solar-term interval spans calendar years and advances on the next civil boundary', () => {
  const winter = getSolarTermDetails({ day: 1, month: 1, year: 2025 });
  equal(winter.longitude, 270);
  equal(winter.season, 'Đông');
  deepStrictEqual(winter.startsOn, { day: 21, month: 12, year: 2024 });
  deepStrictEqual(winter.nextStartsOn, { day: 5, month: 1, year: 2025 });

  const minorCold = getSolarTermDetails(winter.nextStartsOn);
  equal(minorCold.longitude, 285);
  deepStrictEqual(minorCold.startsOn, winter.nextStartsOn);
  deepStrictEqual(minorCold.nextStartsOn, { day: 20, month: 1, year: 2025 });
});

test('the five-star scale produces half-star ratings and has a maximum of five', () => {
  const january = { month: 1, year: 2025 };
  deepStrictEqual(almanacFor({ day: 3, ...january }).rating, { stars: 3.5, label: 'Khá tốt' });
  deepStrictEqual(almanacFor({ day: 6, ...january }).rating, { stars: 5, label: 'Rất tốt' });
  deepStrictEqual(almanacFor({ day: 15, ...january }).rating, { stars: 4.5, label: 'Rất tốt' });
});
