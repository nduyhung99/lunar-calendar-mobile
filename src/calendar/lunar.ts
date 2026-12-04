// Vietnamese civil calendar at UTC+7. The new-moon and solar-longitude
// approximations follow the Meeus-based algorithm documented by Hồ Ngọc Đức.
export type SolarDate = { day: number; month: number; year: number };
export type LunarDate = SolarDate & { leap: boolean };

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2099;
const VIETNAM_OFFSET = 7 / 24;
const SYNODIC_MONTH = 29.530588853;
const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;

type LunarMonth = Omit<LunarDate, 'day'> & { start: number; end: number };

function newMoon(k: number) {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  const sin = (degrees: number) => Math.sin(degrees * RAD);
  const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3
    + 0.00033 * sin(166.56 + 132.87 * t - 0.009173 * t2);
  const sun = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
  const moon = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
  const latitude = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
  const correction = (0.1734 - 0.000393 * t) * sin(sun)
    + 0.0021 * sin(2 * sun) - 0.4068 * sin(moon) + 0.0161 * sin(2 * moon)
    - 0.0004 * sin(3 * moon) + 0.0104 * sin(2 * latitude) - 0.0051 * sin(sun + moon)
    - 0.0074 * sin(sun - moon) + 0.0004 * sin(2 * latitude + sun)
    - 0.0004 * sin(2 * latitude - sun) - 0.0006 * sin(2 * latitude + moon)
    + 0.0010 * sin(2 * latitude - moon) + 0.0005 * sin(2 * moon + sun);
  const deltaT = t < -11
    ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
    : -0.000278 + 0.000265 * t + 0.000262 * t2;
  return Math.floor(mean + correction - deltaT + 0.5 + VIETNAM_OFFSET);
}

function solarLongitude(t: number) {
  const t2 = t * t;
  const anomaly = (357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2) * RAD;
  const mean = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  const center = (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(anomaly)
    + (0.019993 - 0.000101 * t) * Math.sin(2 * anomaly) + 0.000290 * Math.sin(3 * anomaly);
  return (mean + center) % 360;
}

function solarSector(day: number) {
  const t = (day - 0.5 - VIETNAM_OFFSET - 2451545) / 36525;
  return Math.floor((solarLongitude(t) + 360) % 360 / 30);
}

export function solarTermIndex(day: number) {
  const t = (day - 0.5 - VIETNAM_OFFSET - 2451545) / 36525;
  const apparent = solarLongitude(t) - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD);
  return Math.floor((apparent + 360) % 360 / 15);
}

export function julianDay({ year, month, day }: SolarDate) {
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS) + 2440588;
}

function fromJulianDay(day: number): SolarDate {
  const date = new Date((day - 2440588) * DAY_MS);
  return { day: date.getUTCDate(), month: date.getUTCMonth() + 1, year: date.getUTCFullYear() };
}

// The month containing the winter solstice is always lunar month 11.
function solsticeMonth(year: number) {
  const k = Math.floor((julianDay({ year, month: 12, day: 31 }) - 2415021) / SYNODIC_MONTH);
  return solarSector(newMoon(k)) >= 9 ? k - 1 : k;
}

const monthsByYear = new Map<number, LunarMonth[]>();

function lunationsFromSolstice(year: number): LunarMonth[] {
  const first = solsticeMonth(year);
  const count = solsticeMonth(year + 1) - first;
  const starts = Array.from({ length: count + 1 }, (_, index) => newMoon(first + index));
  // In a 13-month interval, the first month without a major solar term repeats its predecessor.
  const leapIndex = count === 13
    ? starts.findIndex((start, index) => index > 0 && index < count && solarSector(start) === solarSector(starts[index + 1]))
    : -1;
  let month = 11;
  let lunarYear = year;
  return starts.slice(0, count).map((start, index) => {
    const leap = index === leapIndex;
    if (index > 0 && !leap) {
      month = month % 12 + 1;
      if (month === 1) lunarYear++;
    }
    return { start, end: starts[index + 1], month, year: lunarYear, leap };
  });
}

function lunarMonths(year: number) {
  const cached = monthsByYear.get(year);
  if (cached) return cached;
  const months = [...lunationsFromSolstice(year - 1), ...lunationsFromSolstice(year)]
    .filter((month) => month.year === year);
  monthsByYear.set(year, months);
  return months;
}

export function isSupportedSolar(date: SolarDate) {
  if (![date.year, date.month, date.day].every(Number.isInteger)) return false;
  if (date.year < MIN_YEAR || date.year > MAX_YEAR || date.month < 1 || date.month > 12 || date.day < 1) return false;
  return date.day <= daysInMonth(date.year, date.month);
}

export function solarToLunar(date: SolarDate): LunarDate | null {
  if (!isSupportedSolar(date)) return null;
  const day = julianDay(date);
  const month = [...lunarMonths(date.year - 1), ...lunarMonths(date.year)]
    .find((entry) => entry.start <= day && day < entry.end);
  return month ? { day: day - month.start + 1, month: month.month, year: month.year, leap: month.leap } : null;
}

export function lunarToSolar(date: LunarDate): SolarDate | null {
  if (![date.year, date.month, date.day].every(Number.isInteger)) return null;
  if (date.year < MIN_YEAR - 1 || date.year > MAX_YEAR || date.day < 1) return null;
  const month = lunarMonths(date.year).find((entry) => entry.month === date.month && entry.leap === date.leap);
  if (!month || date.day > month.end - month.start) return null;
  const solar = fromJulianDay(month.start + date.day - 1);
  return isSupportedSolar(solar) ? solar : null;
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function lunarMonthLength({ year, month, leap }: Omit<LunarDate, 'day'>) {
  const entry = lunarMonths(year).find((candidate) => candidate.month === month && candidate.leap === leap);
  return entry ? entry.end - entry.start : 0;
}

export function addDays(date: SolarDate, days: number) {
  return fromJulianDay(julianDay(date) + days);
}

export function weekday({ year, month, day }: SolarDate) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function vietnamLocalTime(now = new Date()) {
  return new Date(now.getTime() + VIETNAM_OFFSET * DAY_MS);
}

export function todayInVietnam(now = new Date()): SolarDate {
  const local = vietnamLocalTime(now);
  return { day: local.getUTCDate(), month: local.getUTCMonth() + 1, year: local.getUTCFullYear() };
}

export function sameDate(a: SolarDate, b: SolarDate) {
  return a.day === b.day && a.month === b.month && a.year === b.year;
}

export function formatDate({ day, month, year }: SolarDate) {
  return [String(day).padStart(2, '0'), String(month).padStart(2, '0'), year].join('/');
}

export const heavenlyStems = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const earthlyBranches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

export function lunarYearName(year: number) {
  return heavenlyStems[(year + 6) % 10] + ' ' + earthlyBranches[(year + 8) % 12];
}

export const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
