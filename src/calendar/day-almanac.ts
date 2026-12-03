import { addDays, earthlyBranches, heavenlyStems, julianDay, lunarYearName, solarTermIndex, vietnamLocalTime, type LunarDate, type SolarDate } from './lunar.ts';

const solarTerms = [
  'Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng',
  'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
  'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết',
  'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập',
];

const termMeanings = [
  'Mốc ngày và đêm dài gần bằng nhau vào mùa xuân ở Bắc bán cầu.',
  'Tên gọi gợi trời sáng và trong vào giữa xuân. Tiết này cũng gắn với tục tảo mộ.',
  'Tên gọi gợi những trận mưa cuối xuân nuôi cây lương thực.',
  'Mốc mở đầu mùa hạ theo lịch tiết khí.',
  'Tên gọi gợi hạt ngũ cốc đang vào chắc nhưng chưa chín hẳn.',
  'Tên gọi gắn với thời vụ gieo trồng và thu hoạch các loại ngũ cốc có râu.',
  'Mốc ngày dài nhất và đêm ngắn nhất trong năm ở Bắc bán cầu.',
  'Tên gọi gợi giai đoạn nóng đầu mùa trước Đại thử.',
  'Tên gọi chỉ giai đoạn nóng cao điểm trong cách gọi mùa truyền thống.',
  'Mốc mở đầu mùa thu theo lịch tiết khí.',
  'Tên gọi gợi giai đoạn nắng nóng bắt đầu dịu đi sau Lập thu.',
  'Tên gọi nghĩa là sương trắng, gợi giọt sương xuất hiện vào sáng sớm.',
  'Mốc ngày và đêm dài gần bằng nhau vào mùa thu ở Bắc bán cầu.',
  'Tên gọi nghĩa là sương lạnh, gợi thời điểm không khí lạnh hơn về cuối thu.',
  'Tên gọi gợi hiện tượng sương giá cuối thu ở vùng ôn đới.',
  'Mốc mở đầu mùa đông theo lịch tiết khí.',
  'Tên gọi nghĩa là tuyết nhẹ, gắn với dấu hiệu đầu đông ở vùng ôn đới.',
  'Tên gọi nghĩa là tuyết nhiều, gợi giai đoạn mùa đông lạnh sâu hơn ở vùng ôn đới.',
  'Mốc đêm dài nhất và ngày ngắn nhất trong năm ở Bắc bán cầu.',
  'Tên gọi nghĩa là rét nhẹ, chỉ giai đoạn trước Đại hàn trong lịch truyền thống.',
  'Tên gọi nghĩa là rét lớn, tiết cuối của mùa đông theo lịch tiết khí.',
  'Mốc mở đầu mùa xuân theo lịch tiết khí.',
  'Tên gọi nghĩa là nước mưa, gợi thời điểm mưa tăng dần vào đầu xuân.',
  'Tên gọi gợi côn trùng thức dậy sau thời gian trú đông.',
];
const seasons = ['Xuân', 'Hạ', 'Thu', 'Đông'];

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
  { name: 'Kiến', meaning: 'Gắn với việc bắt đầu và gặp gỡ. Lịch dân gian phân biệt khởi sự thông thường với việc đào xới đất.', auspicious: false, favor: 'Gặp gỡ, xuất hành, trồng cây', avoid: 'Động thổ, đào giếng' },
  { name: 'Trừ', meaning: 'Trọng tâm là dọn bỏ cái cũ. Các nghi lễ mở đầu như cưới hỏi và mở cửa hàng thường được xét riêng.', auspicious: true, favor: 'Dọn dẹp, bỏ đồ cũ', avoid: 'Cưới hỏi, khai trương' },
  { name: 'Mãn', meaning: 'Tên gọi chỉ sự đầy đủ. Theo tục lệ, ngày này thường gắn với tế lễ hoặc cầu tài.', auspicious: false, favor: 'Cầu tài, tế lễ', avoid: 'Kiện tụng, an táng' },
  { name: 'Bình', meaning: 'Tên gọi gợi sự bằng phẳng, hợp với việc sắp xếp và sửa sang thường ngày.', auspicious: false, favor: 'Sửa sang, dọn nhà', avoid: 'Khai trương lớn, kiện tụng' },
  { name: 'Định', meaning: 'Gắn với việc ổn định hoặc chốt một thỏa thuận, như ký kết hay về nhà mới.', auspicious: true, favor: 'Cưới hỏi, ký kết, về nhà mới', avoid: 'Đi xa, tranh chấp' },
  { name: 'Chấp', meaning: 'Tên gọi gợi việc nắm giữ và tiếp tục công việc đang làm, chẳng hạn chăm nom công trình.', auspicious: true, favor: 'Tuyển người, sửa sang công trình', avoid: 'Chuyển nhà, đi xa' },
  { name: 'Phá', meaning: 'Gắn với việc tháo dỡ hoặc bỏ đi cái cũ. Việc mở đầu công trình mới được xếp vào nhóm kiêng.', auspicious: false, favor: 'Tháo dỡ công trình cũ', avoid: 'Khai trương, cưới hỏi, động thổ' },
  { name: 'Nguy', meaning: 'Gắn với sự thận trọng. Ví dụ dân gian thường thiên về việc nhỏ hoặc nghỉ ngơi.', auspicious: null, favor: 'Nghỉ ngơi, giao dịch nhỏ', avoid: 'Đi xa, động thổ' },
  { name: 'Thành', meaning: 'Gắn với việc hoàn thành và đánh dấu một cột mốc như khai trương hoặc nhập học.', auspicious: true, favor: 'Khai trương, cưới hỏi, nhập học', avoid: 'Kiện tụng, tranh chấp' },
  { name: 'Thu', meaning: 'Tên gọi gợi việc thu gom, thu hoạch và đưa vật phẩm vào kho.', auspicious: false, favor: 'Thu hoạch, nhập kho', avoid: 'Khai trương, đi xa' },
  { name: 'Khai', meaning: 'Tên gọi gợi sự mở đầu, chẳng hạn mở cửa hàng, nhập học hoặc bắt đầu chuyến đi.', auspicious: true, favor: 'Khai trương, nhập học, xuất hành', avoid: 'Phá dỡ, an táng' },
  { name: 'Bế', meaning: 'Tên gọi gợi việc khép lại hoặc che chắn, như lấp hố hoặc xây tường.', auspicious: false, favor: 'Xây tường, lấp hố', avoid: 'Khai trương, cưới hỏi, đi xa' },
] as const;

export const MAX_DAY_STARS = 5;
const hourText = (hour: number) => String(hour).padStart(2, '0') + ':00';
const wrap = (value: number, modulus: number) => ((value % modulus) + modulus) % modulus;

export const traditionalHours = earthlyBranches.map((name, index) => ({
  name,
  range: `${hourText((index * 2 + 23) % 24)}–${hourText((index * 2 + 1) % 24)}`,
}));

// Use the term at the close of a Vietnamese civil date to assign a
// transition to the local calendar day on which it occurs.
function termForCivilDay(julian: number) {
  return solarTermIndex(julian + 1 - 1 / 86400);
}

export function getSolarTermDetails(date: SolarDate) {
  const julian = julianDay(date);
  const term = termForCivilDay(julian);
  let startOffset = 0;
  let nextOffset = 1;
  while (termForCivilDay(julian + startOffset - 1) === term) startOffset--;
  while (termForCivilDay(julian + nextOffset) === term) nextOffset++;

  return {
    season: seasons[Math.floor(wrap(term - 21, 24) / 6)],
    meaning: termMeanings[term],
    longitude: term * 15,
    startsOn: addDays(date, startOffset),
    nextStartsOn: addDays(date, nextOffset),
  };
}

export function getDayAlmanac(date: SolarDate, lunar: LunarDate) {
  const julian = julianDay(date);
  const dayStem = (julian + 9) % 10;
  const dayBranch = (julian + 1) % 12;
  const monthStem = (lunar.year * 12 + lunar.month + 3) % 10;
  const monthBranch = (lunar.month + 1) % 12;
  const guardianIndex = wrap(dayBranch - (lunar.month - 1) * 2, 12);
  const auspiciousDay = auspiciousGuardians.includes(guardianIndex);
  const hourStart = (dayBranch * 2 + 8) % 12;
  const auspiciousHours = traditionalHours.filter((_, index) => auspiciousGuardians.includes(wrap(index - hourStart, 12)));

  const term = termForCivilDay(julian);
  const monthOfTerm = Math.floor(wrap(term - 21, 24) / 2);
  const truc = observances[wrap(dayBranch - (monthOfTerm + 2), 12)];
  const mansionName = mansions[wrap(julian - mansionAnchor, mansions.length)];
  const auspiciousMansion = auspiciousMansions.has(mansionName);
  const trucStars = truc.auspicious === null ? 1 : truc.auspicious ? 1.5 : 0;
  const stars = Number(auspiciousDay) * 2 + trucStars + Number(auspiciousMansion) * 1.5;
  const label = stars >= 4.5 ? 'Rất tốt' : stars >= 3 ? 'Khá tốt' : stars > 0 ? 'Kém tốt' : 'Không tốt';

  const taboos = [];
  if ([3, 7, 13, 18, 22, 27].includes(lunar.day)) taboos.push('Tam Nương');
  if ([5, 14, 23].includes(lunar.day)) taboos.push('Nguyệt Kỵ');

  return {
    canChi: {
      day: `${heavenlyStems[dayStem]} ${earthlyBranches[dayBranch]}`,
      month: `${heavenlyStems[monthStem]} ${earthlyBranches[monthBranch]}`,
      year: lunarYearName(lunar.year),
    },
    solarTerm: { name: solarTerms[term], next: solarTerms[(term + 1) % solarTerms.length], begins: termForCivilDay(julian - 1) !== term },
    guardian: { name: dayGuardians[guardianIndex], auspicious: auspiciousDay },
    auspiciousHours,
    truc,
    mansion: { name: mansionName, auspicious: auspiciousMansion },
    taboos,
    monthlyVirtue: dayStem === [7, 5, 3, 1][(lunar.month - 1) % 4],
    rating: { stars, label },
  };
}

export type DayAlmanac = ReturnType<typeof getDayAlmanac>;

export function vietnamClock(now = new Date()) {
  const local = vietnamLocalTime(now);
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  const branch = traditionalHours[Math.floor((hour + 1) / 2) % 12].name;
  return { time: [hour, minute].map((value) => String(value).padStart(2, '0')).join(':'), branch };
}
