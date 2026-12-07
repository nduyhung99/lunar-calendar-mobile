import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { activeBackdrop, restoreBackdrop } from '../src/backdrop/scopes.ts';
import { getDayAlmanac } from '../src/calendar/day-almanac.ts';
import { MAX_YEAR, MIN_YEAR, addDays, solarToLunar } from '../src/calendar/lunar.ts';
import { restoreCalendarWidgets, restoreWidgetPreferences, widgetAppearance, widgetContentLayout } from '../src/widget/appearance.ts';
import { parseWidgetEventDay, restoreAgendaSelection, widgetAgenda, widgetAgendaRows } from '../src/widget/agenda.ts';
import { defaultEventSchedule, matchesOccurrence } from '../src/calendar/event-schedule.ts';
import type { DayNote } from '../src/calendar/events';
import { widgetDate, widgetTimeline } from '../src/widget/date.ts';

const gradient = ['#1742CD', '#235DE8'] as const;

test('calendar widgets inherit old settings and retain independent appearance after a reload', () => {
  const legacy = { text: 'black', frameSize: 84, transparency: 23 };
  const migrated = restoreCalendarWidgets(legacy);
  deepStrictEqual(migrated.calendarWide, restoreWidgetPreferences(legacy));
  deepStrictEqual(migrated.calendarCompact, migrated.calendarWide);
  equal(migrated.lunarClock.frameWidth, 100);
  equal(migrated.todayHorizontal.text, 'white');
  equal(migrated.todayVertical.transparency, 0);
  const updated = {
    ...migrated,
    calendarWide: { ...migrated.calendarWide, text: 'white' as const, frameWidth: 61 },
  };
  const restored = restoreCalendarWidgets(JSON.parse(JSON.stringify(updated)));
  equal(restored.calendarCompact.text, 'black');
  equal(restored.calendarCompact.frameWidth, 84);
  equal(restored.calendarWide.text, 'white');
  equal(restored.calendarWide.frameWidth, 61);
});

test('saved widget options are independent of the app theme and restore old defaults', () => {
  const defaults = restoreWidgetPreferences(undefined);
  deepStrictEqual(defaults, {
    background: 'theme', text: 'white', themeHex: null, transparency: 0, fontSize: 100,
    frameWidth: 100, frameHeight: 100, contentSize: 100,
  });
  deepStrictEqual(widgetAppearance(defaults, gradient, 'vi'), {
    backgroundStart: gradient[0], backgroundEnd: gradient[1], textColor: '#FFFFFF', language: 'vi', decorated: true,
    transparency: 0, fontSize: 100, frameWidth: 100, frameHeight: 100, contentSize: 100,
  });
  const custom = restoreWidgetPreferences({ background: 'theme', text: 'black', themeHex: '#7c4' });
  const customAppearance = widgetAppearance(custom, gradient, 'en');
  equal(custom.themeHex, '#77CC44');
  equal(customAppearance.textColor, '#000000');
  equal(customAppearance.decorated, true);
  ok(customAppearance.backgroundStart !== gradient[0]);
  const adjusted = restoreWidgetPreferences({ background: 'white', transparency: 54, fontSize: 115, frameSize: 85 });
  for (const [background, color] of [['white', '#FFFFFF'], ['black', '#000000'], ['theme', gradient[0]]] as const) {
    const appearance = widgetAppearance({ ...adjusted, background }, gradient, 'en');
    equal(appearance.backgroundStart, color);
    equal(appearance.transparency, 54);
    equal(appearance.fontSize, 115);
    equal(appearance.frameWidth, 85);
    equal(appearance.frameHeight, 85);
    equal(appearance.decorated, background === 'theme');
  }
  const legacy = restoreWidgetPreferences({ background: 'transparent', fontSize: 80, frameSize: 10 });
  equal(legacy.background, 'theme');
  equal(legacy.transparency, 100);
  equal(legacy.fontSize, 80);
  equal(legacy.frameWidth, 80);
  equal(legacy.frameHeight, 80);
  const resized = restoreWidgetPreferences({ frameWidth: 40, frameHeight: 91 });
  equal(resized.frameWidth, 60);
  equal(resized.frameHeight, 91);
  equal(restoreWidgetPreferences({ frameSize: 85, frameHeight: 120 }).frameHeight, 100);
});

test('widget content scales separately from the background and stacks lunar labels when narrowed', () => {
  const defaults = restoreWidgetPreferences(null);
  deepStrictEqual(widgetContentLayout(defaults), { contentScale: 1, spacingScale: 1, stackLunar: false });
  const smallerBackground = restoreWidgetPreferences({ frameWidth: 60, frameHeight: 74 });
  deepStrictEqual(widgetContentLayout(smallerBackground), widgetContentLayout(defaults));
  const adjusted = restoreWidgetPreferences({ frameWidth: 70, frameHeight: 90, contentSize: 75, fontSize: 80 });
  const layout = widgetContentLayout(adjusted);
  equal(layout.contentScale, 0.75);
  equal(layout.spacingScale, 0.8);
  equal(layout.stackLunar, true);
  equal(restoreWidgetPreferences({ contentSize: 35 }).contentSize, 65);
  const date = widgetDate({ day: 4, month: 12, year: 2026 }, 'vi');
  equal(date.stackedLunarMonth, 'Âm lịch\nTháng 10');
  equal(date.stackedLunarYear, 'Năm Bính Ngọ\n2026');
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
  equal(reference.shortWeekday, 'T6');
  equal(reference.shortSolarMonth, 'thg 12');
  equal(reference.shortLunarDate, '26/10');
  equal(reference.solarDateLine, 'Thứ sáu · 4/12/2026');
  equal(reference.lunarDateLine, 'Âm lịch · 26/10/2026 · Bính Ngọ');
  equal(reference.rating, 'Khá xấu · ★ 1,5/5');
  equal(widgetDate({ day: 6, month: 12, year: 2026 }, 'vi').rating, 'Xấu · ★ 0/5');
});

test('the iOS clock starts a new native timer at midnight in Vietnam', () => {
  const appearance = widgetAppearance(restoreWidgetPreferences(null), gradient, 'vi');
  const timeline = widgetTimeline(appearance, new Date('2026-12-03T17:10:00Z'), 'lunarClock');
  const [opening, firstHour, nextDay] = timeline;
  equal(opening.date.toISOString(), '2026-12-03T17:10:00.000Z');
  equal(opening.props.clockStart, Date.parse('2026-12-03T17:00:00Z'));
  equal(opening.props.clockPrefix, '00:');
  equal(firstHour.date.toISOString(), '2026-12-03T18:00:00.000Z');
  equal(firstHour.props.clockPrefix, '');
  equal(nextDay.date.toISOString(), '2026-12-04T17:00:00.000Z');
  equal(nextDay.props.clockStart, nextDay.date.getTime());
  equal(nextDay.props.clockPrefix, '00:0');
  equal(nextDay.props.solarDay, '5');
});

test('legacy photos keep their enabled state and can use the original colors', () => {
  const old = 'widget-example.jpg';
  deepStrictEqual(restoreBackdrop(old, true), { photo: old, enabled: true, primary: true });
  deepStrictEqual(restoreBackdrop(old, false), { photo: old, enabled: false, primary: true });
  const persisted = restoreBackdrop(JSON.stringify({ photo: old, enabled: true, primary: false }), false);
  deepStrictEqual(activeBackdrop({ uri: old, ...persisted }), { uri: old, primary: false });
  equal(activeBackdrop({ uri: old, ...persisted, enabled: false }), null);
});

test('a widget photo can replace the background or sit under its selected color', () => {
  const photo = 'file:///calendar-backgrounds/widget-example.jpg';
  const settings = restoreWidgetPreferences({ background: 'black', transparency: 25 });
  const main = widgetAppearance(settings, gradient, 'vi', { uri: photo, primary: true });
  equal(main.photoUri, photo);
  equal(main.photoOverlayOpacity, 0);
  equal(main.decorated, false);
  equal(main.transparency, 25);
  const layered = widgetAppearance(settings, gradient, 'vi', { uri: photo, primary: false });
  equal(layered.backgroundStart, '#000000');
  equal(layered.photoOverlayOpacity, 0.55);
  equal(widgetAppearance(settings, gradient, 'vi').photoUri, undefined);
  equal(widgetTimeline(main)[1].props.photoUri, photo);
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


test('agenda shows personal occurrences and holidays in date order and advances at midnight', () => {
  const anchor = { year: 2027, month: 1, day: 7 };
  const today = { year: 2027, month: 2, day: 4 };
  const schedule = { ...defaultEventSchedule, frequency: 'monthly' as const };
  const note: DayNote = { id: 'anniversary', dateKey: '07/01/2027', title: 'Ngày giỗ', calendar: 'lunar', personal: true, schedule };
  const agenda = widgetAgenda(today, 'vi', (date, lunar) => matchesOccurrence(anchor, 'lunar', schedule, date, lunar) ? [note] : []);
  const rows = widgetAgendaRows(agenda, today, 'vi');
  equal(rows.length, 3);
  deepStrictEqual(rows.map(({ calendarLabel, calendarMark }) => [calendarLabel, calendarMark]), [
    ['Âm lịch', '☾'], ['Âm lịch', '☾'], ['Âm lịch', '☾'],
  ]);
  deepStrictEqual(rows.map(({ id, date, label }) => [id, date, label]), [
    ['anniversary', '2027-02-05', 'Ngày mai'],
    ['lunar-1/1', '2027-02-06', 'Còn 2 ngày'],
    ['lunar-2/1', '2027-02-07', 'Còn 3 ngày'],
  ]);
  deepStrictEqual(parseWidgetEventDay(rows[0].date), { year: 2027, month: 2, day: 5 });
  equal(parseWidgetEventDay('2027-02-29'), null);

  const appearance = widgetAppearance(restoreWidgetPreferences(null), gradient, 'vi');
  const timeline = widgetTimeline(appearance, new Date('2027-02-04T15:00:00Z'), 'agenda', agenda);
  equal(timeline[1].date.toISOString(), '2027-02-04T17:00:00.000Z');
  equal(timeline[1].props.agenda?.[0].label, 'Hôm nay');
  equal(timeline[2].props.agenda?.[0].id, 'lunar-1/1');
});

test('the manual agenda keeps only selected occurrences and resolves changes to event titles', () => {
  const today = { year: 2026, month: 12, day: 7 };
  const christmas = { id: 'solar-25/12', date: '2036-12-25', personal: false };
  const later = { ...christmas, date: '2035-12-25' };
  const selectedNote = { id: 'series', date: '2028-12-07', personal: true };
  const note: DayNote = { id: 'series', title: 'Tên đã sửa', dateKey: '07/12/2026', calendar: 'solar', personal: true };
  const selection = restoreAgendaSelection({ mode: 'manual', events: [
    { ...selectedNote, date: '2028-02-31' }, christmas, selectedNote, { ...christmas }, later,
    { ...selectedNote, date: '2029-12-07' },
  ] });
  deepStrictEqual(selection.events, [christmas, selectedNote, later]);

  const notesFor = ({ day, month }: typeof today) => day === 7 && month === 12 ? [note] : [];
  const active = widgetAgenda(today, 'vi', notesFor, selection);
  deepStrictEqual(active.map(({ title, date }) => [title, date]), [
    ['Tên đã sửa', '2028-12-07'], ['Giáng sinh', '2035-12-25'], ['Giáng sinh', '2036-12-25'],
  ]);
  deepStrictEqual(widgetAgendaRows(active, today, 'vi').map(({ dateLabel }) => dateLabel),
    ['07/12/2028', '25/12/2035', '25/12/2036']);
  deepStrictEqual(widgetAgendaRows(active, today, 'en').map(({ calendarLabel, calendarMark }) => [calendarLabel, calendarMark]),
    Array.from({ length: 3 }, () => ['Gregorian calendar', '☀︎']));
  deepStrictEqual(widgetAgendaRows(active, { year: 2028, month: 12, day: 8 }, 'vi').map(({ date }) => date),
    ['2035-12-25', '2036-12-25']);
  equal(widgetAgenda(today, 'vi', () => [], selection).length, 2);
  deepStrictEqual(widgetAgenda(today, 'vi', notesFor, { mode: 'manual', events: [] }), []);
});
