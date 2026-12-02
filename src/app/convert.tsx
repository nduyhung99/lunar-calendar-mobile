import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  MAX_YEAR, MIN_YEAR, formatDate, isSupportedSolar, lunarToSolar, lunarYearName, solarToLunar,
  type LunarDate, type SolarDate,
} from '../calendar/lunar';
import { useCalendarSelection } from '../calendar/selection';
import { ActionButton, BrandHeader, Screen, Surface } from '../ui/primitives';
import { useAppTheme } from '../ui/theme';

type Direction = 'solar' | 'lunar';
type DateFields = { day: string; month: string; year: string };
type Result = { solar: SolarDate; lunar: LunarDate };
const fields = [
  { key: 'day', label: 'Ngày', placeholder: 'DD', maxLength: 2 },
  { key: 'month', label: 'Tháng', placeholder: 'MM', maxLength: 2 },
  { key: 'year', label: 'Năm', placeholder: 'YYYY', maxLength: 4 },
] as const;
const directions = [
  { value: 'solar', label: 'Dương → Âm', icon: 'sunny-outline' },
  { value: 'lunar', label: 'Âm → Dương', icon: 'moon-outline' },
] as const;

function toFields(date: SolarDate): DateFields {
  return { day: String(date.day), month: String(date.month), year: String(date.year) };
}

export default function ConvertScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { selected, select } = useCalendarSelection();
  const [direction, setDirection] = useState<Direction>('solar');
  const [values, setValues] = useState(() => toFields(selected));
  const [leap, setLeap] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  function changeDirection(next: Direction) {
    if (next === direction) return;
    const source = next === 'solar' ? result?.solar : result?.lunar;
    if (source) setValues(toFields(source));
    setDirection(next);
    setLeap(next === 'lunar' && !!result?.lunar.leap);
    setError('');
    setResult(null);
  }

  function updateField(key: keyof DateFields, value: string) {
    setValues((prior) => ({ ...prior, [key]: value.replace(/[^0-9]/g, '') }));
    setResult(null);
    setError('');
  }

  function submit() {
    Keyboard.dismiss();
    const date = { day: Number(values.day), month: Number(values.month), year: Number(values.year) };
    if (!values.day || !values.month || values.year.length !== 4) {
      setError('Nhập đủ ngày, tháng và năm gồm 4 chữ số.');
      return;
    }

    if (direction === 'solar') {
      if (!isSupportedSolar(date)) {
        setError(`Nhập một ngày dương lịch hợp lệ trong khoảng ${MIN_YEAR}–${MAX_YEAR}.`);
        return;
      }
      const lunar = solarToLunar(date);
      if (lunar) {
        setResult({ solar: date, lunar });
        setError('');
        return;
      }
    } else {
      const lunar = { ...date, leap };
      const solar = lunarToSolar(lunar);
      if (solar) {
        setResult({ solar, lunar });
        setError('');
        return;
      }
    }
    setError(`Ngày âm hoặc tháng nhuận không hợp lệ, hoặc nằm ngoài khoảng dương lịch ${MIN_YEAR}–${MAX_YEAR}.`);
  }

  return (
    <Screen>
      <BrandHeader title="Đổi ngày" subtitle="Tra cứu âm lịch và dương lịch" icon="swap-horizontal" />
      <Surface style={styles.card}>
        <View style={[styles.segment, { backgroundColor: colors.field, borderColor: colors.border }]}>
          {directions.map(({ value, label, icon }) => {
            const active = direction === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={label}
                aria-checked={active}
                onPress={() => changeDirection(value)}
                style={[styles.segmentButton, active && { backgroundColor: colors.soft }]}
              >
                <Ionicons name={icon} size={17} color={active ? colors.accent : colors.muted} />
                <Text style={[styles.segmentLabel, { color: active ? colors.accent : colors.muted }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {direction === 'solar' ? 'Ngày dương lịch' : 'Ngày âm lịch'}
        </Text>
        <View style={styles.fields}>
          {fields.map(({ key, label, placeholder, maxLength }) => (
            <View key={key} style={key === 'year' ? styles.yearField : styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>
              <TextInput
                accessibilityLabel={label}
                maxLength={maxLength}
                inputMode="numeric"
                placeholder={placeholder}
                placeholderTextColor={colors.faint}
                keyboardAppearance={colors.dark ? 'dark' : 'light'}
                returnKeyType="done"
                onSubmitEditing={submit}
                style={[styles.input, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }]}
                value={values[key]}
                onChangeText={(value) => updateField(key, value)}
              />
            </View>
          ))}
        </View>
        {direction === 'lunar' && (
          <View style={styles.leapRow}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Tháng nhuận</Text>
            <Switch
              accessibilityLabel="Tháng nhuận"
              value={leap}
              onValueChange={(value) => {
                setLeap(value);
                setError('');
                setResult(null);
              }}
              trackColor={{ true: colors.solid, false: colors.border }}
            />
          </View>
        )}
        {error !== '' && <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>{error}</Text>}
        <ActionButton primary label="Chuyển đổi" onPress={submit} icon="swap-horizontal-outline" />
      </Surface>
      {result && (
        <Surface style={styles.card}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Kết quả</Text>
          <View accessibilityLiveRegion="polite" style={[styles.result, { backgroundColor: colors.soft }]}>
            <Text style={[styles.resultLabel, { color: colors.muted }]}>{direction === 'solar' ? 'Âm lịch' : 'Dương lịch'}</Text>
            <Text style={[styles.resultTitle, { color: colors.accent }]}>
              {direction === 'solar' ? formatDate(result.lunar) : formatDate(result.solar)}
            </Text>
            <Text style={[styles.resultLabel, { color: colors.muted }]}>
              {lunarYearName(result.lunar.year)}{result.lunar.leap ? ' · Tháng nhuận' : ''}
            </Text>
          </View>
          <ActionButton
            label="Xem trên lịch"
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
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderWidth: 1, borderRadius: 14 },
  segmentButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6, minHeight: 44, borderRadius: 10 },
  segmentLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  fields: { flexDirection: 'row', gap: 9 },
  field: { flex: 1 },
  yearField: { flex: 1.5 },
  fieldLabel: { fontSize: 13, fontWeight: '700' },
  input: { marginTop: 6, borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 10, fontWeight: '700', fontSize: 16, minHeight: 46 },
  leapRow: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  error: { fontSize: 13, fontWeight: '600' },
  result: { padding: 14, borderRadius: 14, gap: 3 },
  resultTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.9 },
  resultLabel: { fontSize: 13, fontWeight: '600' },
});
