import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import {
  MAX_YEAR, MIN_YEAR, formatDate, isSupportedSolar, lunarToSolar, lunarYearName, solarToLunar,
  type LunarDate, type SolarDate,
} from '../calendar/lunar';
import { useCalendarSelection } from '../calendar/selection';
import { DateFields, dateValues } from '../ui/date-picker';
import { calendarLabel } from '../ui/language';
import { ActionButton, BrandHeader, Screen, Surface } from '../ui/primitives';
import { useAppTheme } from '../ui/theme';
import { radius } from '../ui/shape';

type Direction = 'solar' | 'lunar';
type Result = { solar: SolarDate; lunar: LunarDate };
type DateError = 'incomplete' | 'solar' | 'lunar';
const directions = [
  { value: 'solar', vi: 'Dương → Âm', en: 'Gregorian → Lunar', icon: 'sunny-outline' },
  { value: 'lunar', vi: 'Âm → Dương', en: 'Lunar → Gregorian', icon: 'moon-outline' },
] as const;

export default function ConvertScreen() {
  const router = useRouter();
  const { colors, t } = useAppTheme();
  const { selected, select } = useCalendarSelection();
  const [direction, setDirection] = useState<Direction>('solar');
  const [values, setValues] = useState(() => dateValues(selected));
  const [leap, setLeap] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<DateError | null>(null);
  const errorMessages: Record<DateError, string> = {
    incomplete: t('Nhập đủ ngày, tháng và năm gồm 4 chữ số.', 'Enter a day, a month and a four-digit year.'),
    solar: t(`Nhập một ngày dương lịch hợp lệ trong khoảng ${MIN_YEAR}–${MAX_YEAR}.`, `Enter a valid Gregorian date from ${MIN_YEAR} to ${MAX_YEAR}.`),
    lunar: t(`Ngày âm hoặc tháng nhuận không hợp lệ, hoặc nằm ngoài khoảng dương lịch ${MIN_YEAR}–${MAX_YEAR}.`,
      `Enter a valid lunar date and leap month within the Gregorian range ${MIN_YEAR}–${MAX_YEAR}.`),
  };

  function changeDirection(next: Direction) {
    if (next === direction) return;
    const source = next === 'solar' ? result?.solar : result?.lunar;
    if (source) setValues(dateValues(source));
    setDirection(next);
    setLeap(next === 'lunar' && !!result?.lunar.leap);
    setError(null);
    setResult(null);
  }

  function submit() {
    Keyboard.dismiss();
    const date = { day: Number(values.day), month: Number(values.month), year: Number(values.year) };
    if (!values.day || !values.month || values.year.length !== 4) {
      setError('incomplete');
      return;
    }

    if (direction === 'solar') {
      if (!isSupportedSolar(date)) {
        setError('solar');
        return;
      }
      const lunar = solarToLunar(date);
      if (lunar) {
        setResult({ solar: date, lunar });
        setError(null);
        return;
      }
    } else {
      const lunar = { ...date, leap };
      const solar = lunarToSolar(lunar);
      if (solar) {
        setResult({ solar, lunar });
        setError(null);
        return;
      }
    }
    setError(direction);
  }

  return (
    <Screen>
      <BrandHeader title={t('Đổi ngày', 'Convert date')} subtitle={t('Tra cứu âm lịch và dương lịch', 'Look up lunar and Gregorian dates')} icon="swap-horizontal" />
      <Surface style={styles.card}>
        <View style={[styles.segment, { backgroundColor: colors.field, borderColor: colors.border }]}>
          {directions.map(({ value, vi, en, icon }) => {
            const active = direction === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={t(vi, en)}
                aria-checked={active}
                onPress={() => changeDirection(value)}
                style={[styles.segmentButton, active && { backgroundColor: colors.soft }]}
              >
                <Ionicons name={icon} size={17} color={active ? colors.accent : colors.muted} />
                <Text style={[styles.segmentLabel, { color: active ? colors.accent : colors.muted }]}>{t(vi, en)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {direction === 'solar' ? t('Ngày dương lịch', 'Gregorian date') : t('Ngày âm lịch', 'Lunar date')}
        </Text>
        <DateFields key={direction} values={values} fallback={selected} lunar={direction === 'lunar'} leap={leap}
          onSubmit={submit} onChange={(next) => { setValues(next); setResult(null); setError(null); }} />
        {direction === 'lunar' && (
          <View style={styles.leapRow}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>{t('Tháng nhuận', 'Leap month')}</Text>
            <Switch
              accessibilityLabel={t('Tháng nhuận', 'Leap month')}
              value={leap}
              onValueChange={(value) => {
                setLeap(value);
                setError(null);
                setResult(null);
              }}
              trackColor={{ true: colors.solid, false: colors.border }}
            />
          </View>
        )}
        {error && <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>{errorMessages[error]}</Text>}
        <ActionButton primary label={t('Chuyển đổi', 'Convert')} onPress={submit} icon="swap-horizontal-outline" />
      </Surface>
      {result && (
        <Surface style={styles.card}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Kết quả', 'Result')}</Text>
          <View accessibilityLiveRegion="polite" style={[styles.result, { backgroundColor: colors.soft }]}>
            <Text style={[styles.resultLabel, { color: colors.muted }]}>{calendarLabel(direction === 'solar' ? 'lunar' : 'solar', t)}</Text>
            <Text style={[styles.resultTitle, { color: colors.accent }]}>
              {direction === 'solar' ? formatDate(result.lunar) : formatDate(result.solar)}
            </Text>
            <Text style={[styles.resultLabel, { color: colors.muted }]}>
              {lunarYearName(result.lunar.year)}{result.lunar.leap ? t(' · Tháng nhuận', ' · Leap month') : ''}
            </Text>
          </View>
          <ActionButton
            label={t('Xem trên lịch', 'View in calendar')}
            icon="calendar-outline"
            onPress={() => { select(result.solar); router.navigate('/'); }}
          />
        </Surface>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderWidth: 1, borderRadius: radius.control },
  segmentButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6, minHeight: 44, borderRadius: radius.control },
  segmentLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  fieldLabel: { fontSize: 13, fontWeight: '700' },
  leapRow: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  error: { fontSize: 13, fontWeight: '600' },
  result: { padding: 14, borderRadius: radius.control, gap: 3 },
  resultTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.9 },
  resultLabel: { fontSize: 13, fontWeight: '600' },
});
