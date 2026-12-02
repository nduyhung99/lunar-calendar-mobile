import { earthlyBranches, heavenlyStems, julianDay, lunarYearName, solarTermIndex, vietnamLocalTime, type LunarDate, type SolarDate } from './lunar.ts';

const solarTerms = [
  'Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
  'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
  'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
  'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập',
];

const dayGuardians = [
  'Thanh Long', 'Minh Đường', 'Thiên Hình', 'Chu Tước', 'Kim Quỹ', 'Thiên Đức',
  'Bạch Hổ', 'Ngọc Đường', 'Thiên Lao', 'Huyền Vũ', 'Tư Mệnh', 'Câu Trần',
];
const auspiciousGuardians = [0, 1, 4, 5, 7, 10];

// Order and cycle from the Institute of Hán-Nôm Studies. The auspicious
// classifications follow Hoàn Thông's Nghi lễ and the anchor matches Lịch 2023.
const mansions = [
  'Giác', 'Cang', 'Đê', 'Phòng', 'Tâm', 'Vĩ', 'Cơ', 'Đẩu', 'Ngưu', 'Nữ', 'Hư', 'Nguy', 'Thất', 'Bích',
  'Khuê', 'Lâu', 'Vị', 'Mão', 'Tất', 'Chủy', 'Sâm', 'Tỉnh', 'Quỷ', 'Liễu', 'Tinh', 'Trương', 'Dực', 'Chẩn',
];
const mansionAnchor = julianDay({ day: 12, month: 7, year: 2023 }) - mansions.indexOf('Bích');
const auspiciousMansions = new Set(['Giác', 'Phòng', 'Vĩ', 'Cơ', 'Đẩu', 'Thất', 'Bích', 'Lâu', 'Vị', 'Tất', 'Sâm', 'Tỉnh', 'Trương', 'Chẩn']);

// Traditional activity examples. Overall Trực classification follows the
// Khảo nguyên quoted in Hiệp kỷ biện phương thư. Activity suitability varies.
const observances = [
  { name: 'Kiến', auspicious: false, favor: 'Gặp gỡ, xuất hành, trồng cây', avoid: 'Động thổ, đào giếng' },
  { name: 'Trừ', auspicious: true, favor: 'Dọn dẹp, bỏ đồ cũ', avoid: 'Cưới hỏi, khai trương' },
  { name: 'Mãn', auspicious: false, favor: 'Cầu tài, tế lễ', avoid: 'Kiện tụng, an táng' },
  { name: 'Bình', auspicious: false, favor: 'Sửa sang, dọn nhà', avoid: 'Khai trương lớn, kiện tụng' },
  { name: 'Định', auspicious: true, favor: 'Cưới hỏi, ký kết, về nhà mới', avoid: 'Đi xa, tranh chấp' },
  { name: 'Chấp', auspicious: true, favor: 'Tuyển người, sửa sang công trình', avoid: 'Chuyển nhà, đi xa' },
  { name: 'Phá', auspicious: false, favor: 'Tháo dỡ công trình cũ', avoid: 'Khai trương, cưới hỏi, động thổ' },
  { name: 'Nguy', auspicious: null, favor: 'Nghỉ ngơi, giao dịch nhỏ', avoid: 'Đi xa, động thổ' },
  { name: 'Thành', auspicious: true, favor: 'Khai trương, cưới hỏi, nhập học', avoid: 'Kiện tụng, tranh chấp' },
  { name: 'Thu', auspicious: false, favor: 'Thu hoạch, nhập kho', avoid: 'Khai trương, đi xa' },
  { name: 'Khai', auspicious: true, favor: 'Khai trương, nhập học, xuất hành', avoid: 'Phá dỡ, an táng' },
  { name: 'Bế', auspicious: false, favor: 'Xây tường, lấp hố', avoid: 'Khai trương, cưới hỏi, đi xa' },
] as const;

const ratingLabels = ['Không thuận', 'Kém thuận', 'Khá thuận', 'Thuận lợi'] as const;
const hourText = (hour: number) => String(hour).padStart(2, '0') + ':00';
const wrap = (value: number, modulus: number) => ((value % modulus) + modulus) % modulus;

export function getDayAlmanac(date: SolarDate, lunar: LunarDate) {
  const julian = julianDay(date);
  const dayStem = (julian + 9) % 10;
  const dayBranch = (julian + 1) % 12;
  const monthStem = (lunar.year * 12 + lunar.month + 3) % 10;
  const monthBranch = (lunar.month + 1) % 12;
  const guardianIndex = wrap(dayBranch - (lunar.month - 1) * 2, 12);
  const auspiciousDay = auspiciousGuardians.includes(guardianIndex);
  const hourStart = (dayBranch * 2 + 8) % 12;
  const auspiciousHours = earthlyBranches.flatMap((name, index) =>
    auspiciousGuardians.includes(wrap(index - hourStart, 12))
      ? [{ name, range: `${hourText((index * 2 + 23) % 24)}–${hourText((index * 2 + 1) % 24)}` }]
      : []);

  // Use the term at the close of the Vietnamese civil date, so a boundary
  // falling anytime during the day is shown as starting on that date.
  const openingTerm = solarTermIndex(julian);
  const term = solarTermIndex(julian + 1 - 1 / 86400);
  const monthOfTerm = Math.floor(wrap(term - 21, 24) / 2);
  const truc = observances[wrap(dayBranch - (monthOfTerm + 2), 12)];
  const mansionName = mansions[wrap(julian - mansionAnchor, mansions.length)];
  const auspiciousMansion = auspiciousMansions.has(mansionName);
  const stars = Number(auspiciousDay) + Number(truc.auspicious === true) + Number(auspiciousMansion);

  const taboos = [];
  if ([3, 7, 13, 18, 22, 27].includes(lunar.day)) taboos.push('Tam Nương');
  if ([5, 14, 23].includes(lunar.day)) taboos.push('Nguyệt Kỵ');

  return {
    canChi: {
      day: `${heavenlyStems[dayStem]} ${earthlyBranches[dayBranch]}`,
      month: `${heavenlyStems[monthStem]} ${earthlyBranches[monthBranch]}`,
      year: lunarYearName(lunar.year),
    },
    solarTerm: { name: solarTerms[term], next: solarTerms[(term + 1) % solarTerms.length], begins: openingTerm !== term },
    guardian: { name: dayGuardians[guardianIndex], auspicious: auspiciousDay },
    auspiciousHours,
    truc,
    mansion: { name: mansionName, auspicious: auspiciousMansion },
    taboos,
    monthlyVirtue: dayStem === [7, 5, 3, 1][(lunar.month - 1) % 4],
    rating: { stars, label: ratingLabels[stars] },
  };
}

export type DayAlmanac = ReturnType<typeof getDayAlmanac>;

export function vietnamClock(now = new Date()) {
  const local = vietnamLocalTime(now);
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  const branch = earthlyBranches[Math.floor((hour + 1) / 2) % 12];
  return { time: [hour, minute].map((value) => String(value).padStart(2, '0')).join(':'), branch };
}
