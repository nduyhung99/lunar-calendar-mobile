import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { countdownDetails, restoreCountdownPin } from '../src/calendar/countdown.ts';
import { todayInVietnam } from '../src/calendar/lunar.ts';

test('a lunar countdown follows Vietnamese midnight and keeps its leap-month date', () => {
  const pin = restoreCountdownPin({ kind: 'date', title: 'Ngày giỗ', date: '25/07/2025', calendar: 'lunar' });
  ok(pin);
  const before = todayInVietnam(new Date('2025-07-24T16:59:59Z'));
  const midnight = todayInVietnam(new Date('2025-07-24T17:00:00Z'));
  const after = todayInVietnam(new Date('2025-07-25T17:00:00Z'));
  equal(countdownDetails(pin, before, 'vi', () => [])?.days, 1);
  const details = countdownDetails(pin, midnight, 'vi', () => []);
  equal(details?.days, 0);
  deepStrictEqual(details?.lunar, { day: 1, month: 6, year: 2025, leap: true });
  equal(countdownDetails(pin, after, 'vi', () => [])?.days, -1);
});

test('a pinned event keeps the chosen occurrence and uses its current title', () => {
  const pin = restoreCountdownPin({ kind: 'event', occurrence: { date: '2027-02-06', id: 'series', personal: true } });
  ok(pin);
  const today = { day: 7, month: 12, year: 2026 };
  equal(countdownDetails(pin, today, 'vi', () => []), null);
  const details = countdownDetails(pin, today, 'vi', (date) => date.year === 2027 && date.month === 2 && date.day === 6
    ? [{ id: 'series', title: 'Bản sửa', dateKey: '06/02/2027', calendar: 'lunar', personal: true }] : []);
  equal(details?.title, 'Bản sửa');
  equal(details?.days, 61);
  equal(restoreCountdownPin({ kind: 'date', date: '31/02/2027', title: 'Sai', calendar: 'solar' }), undefined);
});
