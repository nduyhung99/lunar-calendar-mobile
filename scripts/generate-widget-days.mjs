// The Android widget reads these calendar results with the app process closed.
// Regenerate after changing lunar conversion or day-rating rules.
import { writeFileSync } from 'node:fs';
import { getDayAlmanac } from '../src/calendar/day-almanac.ts';
import { MAX_YEAR, MIN_YEAR, addDays, solarToLunar } from '../src/calendar/lunar.ts';

const millisecondsPerDay = 86_400_000;
const first = Date.UTC(MIN_YEAR, 0, 1) / millisecondsPerDay;
const count = Date.UTC(MAX_YEAR + 1, 0, 1) / millisecondsPerDay - first;
const table = Buffer.alloc(4 + count * 2);
table.writeInt32LE(first);
let date = { year: MIN_YEAR, month: 1, day: 1 };
for (let index = 0; index < count; index++) {
  const lunar = solarToLunar(date);
  if (!lunar || (lunar.year !== date.year && lunar.year !== date.year - 1)) {
    throw new Error(`Cannot encode widget date ${JSON.stringify(date)}`);
  }
  const rating = getDayAlmanac(date, lunar).rating.stars * 2;
  // Bits 0–4 day, 5–8 month, 9 leap, 10 previous year, 11–14 half-stars.
  const value = lunar.day | (lunar.month << 5) | (Number(lunar.leap) << 9)
    | (Number(lunar.year < date.year) << 10) | (rating << 11);
  table.writeUInt16LE(value, 4 + index * 2);
  date = addDays(date, 1);
}
writeFileSync(new URL('../modules/lunar-android/android/src/main/res/raw/lunar_widget_days.bin', import.meta.url), table);
