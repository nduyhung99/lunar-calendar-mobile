import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getSolarTermDetails, type DayAlmanac } from '../calendar/day-almanac';
import { formatDate, type LunarDate, type SolarDate } from '../calendar/lunar';
import { useAppTheme } from './theme';

export function DayRating({ rating }: { rating: DayAlmanac['rating'] }) {
  const { colors } = useAppTheme();
  const hue = rating.stars >= 2 ? colors.events.solar : colors.events.lunar;
  return (
    <View
      accessible
      accessibilityLabel={`${rating.label}, ${rating.stars} trên 3 sao`}
      style={[styles.rating, { backgroundColor: hue.background, borderColor: hue.border }]}
    >
      <View style={styles.stars} aria-hidden>
        {[1, 2, 3].map((level) => <Ionicons key={level} name={level <= rating.stars ? 'star' : 'star-outline'} size={14} color={hue.text} />)}
      </View>
      <Text style={[styles.ratingText, { color: hue.text }]}>{rating.label}</Text>
    </View>
  );
}

export function AlmanacSection({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.field, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

export function AlmanacFacts({ date, almanac, lunar }: { date: SolarDate; almanac: DayAlmanac; lunar: LunarDate }) {
  const { colors } = useAppTheme();
  const { canChi, solarTerm, auspiciousHours, truc, taboos, monthlyVirtue } = almanac;
  const termDetails = getSolarTermDetails(date);
  const units = [
    { label: 'Ngày', number: lunar.day, name: canChi.day },
    { label: 'Tháng', number: lunar.leap ? `${lunar.month} nhuận` : lunar.month, name: canChi.month },
    { label: 'Năm', number: lunar.year, name: canChi.year },
  ];
  return (
    <>
      <AlmanacSection title="Âm lịch và Can Chi">
        <View style={styles.facts}>
          {units.map((unit) => (
            <View key={unit.label} style={[styles.fact, { backgroundColor: colors.surface }]}>
              <Text style={[styles.body, { color: colors.muted }]}>{unit.label}</Text>
              <Text style={[styles.value, { color: colors.accent }]}>{unit.number}</Text>
              <Text style={[styles.factLabel, { color: colors.text }]}>{unit.name}</Text>
            </View>
          ))}
        </View>
      </AlmanacSection>
      <AlmanacSection title="Giờ hoàng đạo">
        <View style={styles.facts}>
          {auspiciousHours.map(({ name, range }) => (
            <View key={name} style={[styles.fact, styles.hour, { backgroundColor: colors.surface }]}>
              <Text style={[styles.factLabel, { color: colors.text }]}>{name}</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{range}</Text>
            </View>
          ))}
        </View>
      </AlmanacSection>
      <AlmanacSection title="Tiết khí">
        <Text style={[styles.value, { color: colors.accent }]}>{solarTerm.begins ? 'Bắt đầu ' : ''}{solarTerm.name}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Mùa {termDetails.season.toLowerCase()} · Bắt đầu ở kinh độ Mặt Trời {termDetails.longitude}°
        </Text>
        <Text style={[styles.body, { color: colors.text }]}>{termDetails.meaning}</Text>
        <Text style={[styles.body, { color: colors.text }]}>Bắt đầu {formatDate(termDetails.startsOn)}.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Tiết tiếp theo {solarTerm.next} · {formatDate(termDetails.nextStartsOn)}. Ngày giao tiết tính gần đúng theo UTC+7.
        </Text>
      </AlmanacSection>
      <AlmanacSection title={`Theo Thập nhị trực · Trực ${truc.name}`}>
        <Text style={[styles.body, { color: colors.muted }]}>{truc.meaning}</Text>
        <View style={[styles.advice, { borderColor: colors.events.solar.border }]}>
          <Text style={[styles.bold, { color: colors.events.solar.text }]}>Nên làm</Text>
          <Text style={[styles.body, { color: colors.text }]}>{truc.favor}.</Text>
        </View>
        <View style={[styles.advice, { borderColor: colors.events.lunar.border }]}>
          <Text style={[styles.bold, { color: colors.events.lunar.text }]}>Nên kiêng</Text>
          <Text style={[styles.body, { color: colors.text }]}>{truc.avoid}.</Text>
        </View>
      </AlmanacSection>
      {taboos.length > 0 && (
        <AlmanacSection title="Ngày kỵ dân gian">
          <Text style={[styles.body, { color: colors.text }]}>{taboos.join(' · ')}. Theo tục lệ, nên cân nhắc khi khởi sự việc lớn.</Text>
        </AlmanacSection>
      )}
      {monthlyVirtue && (
        <AlmanacSection title="Ngọc Hạp Thông Thư">
          <Text style={[styles.body, { color: colors.text }]}>Nguyệt Đức Hợp · Theo lệ xưa, thuận cho việc chung và kiêng kiện tụng.</Text>
        </AlmanacSection>
      )}
    </>
  );
}

export function AlmanacRatingDetails({ almanac }: { almanac: DayAlmanac }) {
  const { colors } = useAppTheme();
  const { guardian, truc, mansion, rating } = almanac;
  const trucStatus = truc.auspicious === null ? 'Tùy cách xét' : truc.auspicious ? 'Cát' : 'Hung';
  return (
    <AlmanacSection title="Đánh giá theo lịch dân gian">
      <DayRating rating={rating} />
      <Text style={[styles.body, { color: colors.text }]}>{guardian.auspicious ? 'Hoàng đạo' : 'Hắc đạo'} · {guardian.name}</Text>
      <Text style={[styles.body, { color: colors.text }]}>Trực {truc.name} · {trucStatus}</Text>
      <Text style={[styles.body, { color: colors.text }]}>Nhị thập bát tú · Sao {mansion.name} · {mansion.auspicious ? 'Cát tú' : 'Hung tú'}</Text>
      <Text style={[styles.body, { color: colors.muted }]}>Mỗi yếu tố thuận được tính một sao. Điểm và gợi ý dùng để tham khảo phong tục.</Text>
    </AlmanacSection>
  );
}

const styles = StyleSheet.create({
  rating: { alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderRadius: 9 },
  stars: { flexDirection: 'row', gap: 2 },
  ratingText: { fontSize: 12, fontWeight: '800' },
  section: { gap: 6, borderWidth: 1, borderRadius: 12, padding: 10 },
  heading: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13, lineHeight: 19 },
  bold: { fontWeight: '700' },
  advice: { borderLeftWidth: 3, borderRadius: 3, paddingLeft: 8, gap: 2 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 3, paddingVertical: 5, borderRadius: 8 },
  hour: { flexBasis: '30%' },
  factLabel: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  value: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
});
