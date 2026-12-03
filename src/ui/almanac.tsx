import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getSolarTermDetails, MAX_DAY_STARS, type DayAlmanac } from '../calendar/day-almanac';
import { formatDate, type LunarDate, type SolarDate } from '../calendar/lunar';
import { englishSeasons, observanceEnglish, ratingEnglish, solarTermEnglish } from './almanac-english';
import { useAppTheme } from './theme';
import { radius } from './shape';

export function DayRating({ rating, centered = false }: { rating: DayAlmanac['rating']; centered?: boolean }) {
  const { colors, t } = useAppTheme();
  const hue = rating.stars >= 3 ? colors.events.solar : colors.events.lunar;
  const score = t(String(rating.stars).replace('.', ','), String(rating.stars));
  const ratingLabel = t(rating.label, ratingEnglish[rating.label]);
  return (
    <View
      accessible
      accessibilityLabel={t(`${ratingLabel}, ${score} trên ${MAX_DAY_STARS} sao`, `${ratingLabel}, ${score} out of ${MAX_DAY_STARS} stars`)}
      style={[styles.rating, centered && styles.centeredRating, { backgroundColor: hue.background, borderColor: hue.border }]}
    >
      <View style={styles.stars} aria-hidden>
        {Array.from({ length: MAX_DAY_STARS }, (_, index) => {
          const fill = rating.stars - index;
          return <Ionicons key={index} name={fill >= 1 ? 'star' : fill === 0.5 ? 'star-half' : 'star-outline'} size={12} color={hue.text} />;
        })}
      </View>
      <Text style={[styles.ratingText, centered && styles.centeredRatingText, { color: hue.text }]}>{score}/{MAX_DAY_STARS} · {ratingLabel}</Text>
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
  const { colors, t } = useAppTheme();
  const { canChi, auspiciousHours } = almanac;
  const units = [
    { label: t('Ngày', 'Day'), number: lunar.day, name: canChi.day },
    { label: t('Tháng', 'Month'), number: lunar.leap ? t(`${lunar.month} nhuận`, `${lunar.month} (leap)`) : lunar.month, name: canChi.month },
    { label: t('Năm', 'Year'), number: lunar.year, name: canChi.year },
  ];
  return (
    <>
      <AlmanacSection title={t('Âm lịch và Can Chi', 'Lunar date and Can Chi')}>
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
      <AlmanacSection title={t('Giờ hoàng đạo', 'Auspicious hours')}>
        <View style={styles.facts}>
          {auspiciousHours.map(({ name, range }) => (
            <View key={name} style={[styles.fact, styles.hour, { backgroundColor: colors.surface }]}>
              <Text style={[styles.factLabel, { color: colors.text }]}>{name}</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{range}</Text>
            </View>
          ))}
        </View>
      </AlmanacSection>
      <AlmanacGuidance date={date} almanac={almanac} />
    </>
  );
}

export function AlmanacGuidance({ date, almanac }: { date: SolarDate; almanac: DayAlmanac }) {
  const { colors, t } = useAppTheme();
  const { solarTerm, truc, taboos, monthlyVirtue } = almanac;
  const termDetails = getSolarTermDetails(date);
  const translatedTerm = solarTermEnglish[solarTerm.name];
  const translatedTruc = observanceEnglish[truc.name];
  return (
    <>
      <AlmanacSection title={t('Tiết khí', 'Solar term')}>
        <Text style={[styles.value, { color: colors.accent }]}>{solarTerm.begins ? t('Bắt đầu ', 'Start of ') : ''}{t(solarTerm.name, translatedTerm.name)}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {t(`Mùa ${termDetails.season.toLowerCase()} · Bắt đầu ở kinh độ Mặt Trời ${termDetails.longitude}°`,
            `${englishSeasons[termDetails.season]} · Starts at solar longitude ${termDetails.longitude}°`)}
        </Text>
        <Text style={[styles.body, { color: colors.text }]}>{t(termDetails.meaning, translatedTerm.meaning)}</Text>
        <Text style={[styles.body, { color: colors.text }]}>{t('Bắt đầu', 'Starts')} {formatDate(termDetails.startsOn)}.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {t('Tiết tiếp theo', 'Next term')} {t(solarTerm.next, solarTermEnglish[solarTerm.next].name)} · {formatDate(termDetails.nextStartsOn)}. {t('Ngày giao tiết tính gần đúng theo UTC+7.', 'Transition dates are approximate and use UTC+7.')}
        </Text>
      </AlmanacSection>
      <AlmanacSection title={t(`Theo Thập nhị trực · Trực ${truc.name}`, `Twelve Day Officers · ${truc.name}`)}>
        <Text style={[styles.body, { color: colors.muted }]}>{t(truc.meaning, translatedTruc.meaning)}</Text>
        <View style={[styles.advice, { borderColor: colors.events.solar.border }]}>
          <Text style={[styles.bold, { color: colors.events.solar.text }]}>{t('Nên làm', 'Favorable activities')}</Text>
          <Text style={[styles.body, { color: colors.text }]}>{t(truc.favor, translatedTruc.favor)}.</Text>
        </View>
        <View style={[styles.advice, { borderColor: colors.events.lunar.border }]}>
          <Text style={[styles.bold, { color: colors.events.lunar.text }]}>{t('Nên kiêng', 'Activities to avoid')}</Text>
          <Text style={[styles.body, { color: colors.text }]}>{t(truc.avoid, translatedTruc.avoid)}.</Text>
        </View>
      </AlmanacSection>
      {taboos.length > 0 && (
        <AlmanacSection title={t('Ngày kỵ dân gian', 'Traditional taboo days')}>
          <Text style={[styles.body, { color: colors.text }]}>{taboos.join(' · ')}. {t('Theo tục lệ, nên cân nhắc khi khởi sự việc lớn.', 'Traditionally considered a time to be cautious about starting major undertakings.')}</Text>
        </AlmanacSection>
      )}
      {monthlyVirtue && (
        <AlmanacSection title="Ngọc Hạp Thông Thư">
          <Text style={[styles.body, { color: colors.text }]}>Nguyệt Đức Hợp · {t('Theo lệ xưa, thuận cho việc chung và kiêng kiện tụng.', 'Traditionally favorable for general activities, with litigation discouraged.')}</Text>
        </AlmanacSection>
      )}
    </>
  );
}

export function AlmanacRatingDetails({ almanac, showRating = true }: { almanac: DayAlmanac; showRating?: boolean }) {
  const { colors, t } = useAppTheme();
  const { guardian, truc, mansion, rating } = almanac;
  const trucStatus = truc.auspicious === null ? t('Tùy cách xét', 'Varies by tradition') : truc.auspicious ? t('Cát', 'Favorable') : t('Hung', 'Unfavorable');
  return (
    <AlmanacSection title={t('Đánh giá theo lịch dân gian', 'Traditional day rating')}>
      {showRating && <DayRating rating={rating} />}
      <Text style={[styles.body, { color: colors.text }]}>{guardian.auspicious ? t('Hoàng đạo', 'Auspicious day') : t('Hắc đạo', 'Inauspicious day')} · {guardian.name}</Text>
      <Text style={[styles.body, { color: colors.text }]}>{t('Trực', 'Day officer')} {truc.name} · {trucStatus}</Text>
      <Text style={[styles.body, { color: colors.text }]}>{t('Nhị thập bát tú · Sao', 'Lunar mansion')} {mansion.name} · {mansion.auspicious ? t('Cát tú', 'Favorable') : t('Hung tú', 'Unfavorable')}</Text>
      <Text style={[styles.body, { color: colors.muted }]}>
        {t('Hoàng đạo được 2 điểm, Trực cát và cát tú mỗi yếu tố được 1,5 điểm. Trực Nguy được 1 điểm do các lịch có cách xếp khác nhau. Điểm dùng để tham khảo phong tục.',
          'An auspicious day earns 2 points. A favorable day officer or lunar mansion earns 1.5 points each. Nguy earns 1 point because traditions differ. The rating reflects traditional customs.')}
      </Text>
    </AlmanacSection>
  );
}

const styles = StyleSheet.create({
  rating: { alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderRadius: radius.control },
  centeredRating: { alignSelf: 'center', justifyContent: 'center', maxWidth: '100%' },
  centeredRatingText: { textAlign: 'center', flexShrink: 1 },
  stars: { flexDirection: 'row', gap: 2 },
  ratingText: { fontSize: 12, fontWeight: '800' },
  section: { gap: 6, borderWidth: 1, borderRadius: radius.control, padding: 10 },
  heading: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13, lineHeight: 19 },
  bold: { fontWeight: '700' },
  advice: { borderLeftWidth: 3, borderRadius: 3, paddingLeft: 8, gap: 2 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 3, paddingVertical: 5, borderRadius: radius.small },
  hour: { flexBasis: '30%' },
  factLabel: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  value: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
});
