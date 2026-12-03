import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MIN_YEAR, MAX_YEAR, daysInMonth, isSupportedSolar, lunarToSolar, type SolarDate } from '../calendar/lunar';
import { CalendarDialog } from './calendar-dialog';
import { ActionButton } from './primitives';
import { useAppTheme } from './theme';
import { radius } from './shape';

const fields = [
  { key: 'day', vi: 'Ngày', en: 'Day', length: 2 },
  { key: 'month', vi: 'Tháng', en: 'Month', length: 2 },
  { key: 'year', vi: 'Năm', en: 'Year', length: 4 },
] as const;

type DateField = (typeof fields)[number]['key'];
export type DateValues = Record<DateField, string>;
const years = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, index) => MAX_YEAR - index);
const months = Array.from({ length: 12 }, (_, index) => index + 1);

const lunarYears = [...years, MIN_YEAR - 1];

export function dateValues(date: SolarDate): DateValues {
  return { day: String(date.day), month: String(date.month), year: String(date.year) };
}

function daysFor(values: DateValues, fallback: SolarDate, lunar: boolean, leap: boolean) {
  const inputYear = Number(values.year);
  const inputMonth = Number(values.month);
  const year = inputYear >= (lunar ? MIN_YEAR - 1 : MIN_YEAR) && inputYear <= MAX_YEAR ? inputYear : fallback.year;
  const month = inputMonth >= 1 && inputMonth <= 12 ? inputMonth : fallback.month;
  const count = lunar ? 30 : daysInMonth(year, month);
  const days = Array.from({ length: count }, (_, index) => index + 1);
  return lunar ? days.filter((day) => lunarToSolar({ day, month, year, leap })) : days;
}

export function DatePickerButton({ date, onPress }: { date: SolarDate; onPress: () => void }) {
  const { colors, t } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`Chọn ngày, tháng ${date.month} năm ${date.year}`, `Choose a date, month ${date.month} of ${date.year}`)}
      onPress={onPress}
      style={[styles.button, { backgroundColor: colors.field, borderColor: colors.border }]}
    >
      <View style={styles.buttonContent}>
        <Ionicons name="calendar-outline" size={16} color={colors.accent} />
        <Text accessibilityRole="header" style={[styles.buttonTitle, { color: colors.text }]}>
          {t(`Tháng ${date.month}`, `Month ${date.month}`)} <Text style={[styles.buttonYear, { color: colors.muted }]}>· {date.year}</Text>
        </Text>
        <Ionicons name="chevron-down" size={15} color={colors.accent} />
      </View>
    </Pressable>
  );
}

export function DatePicker({ date, onSelect, onClose }: {
  date: SolarDate;
  onSelect: (date: SolarDate) => void;
  onClose: () => void;
}) {
  const { colors, t } = useAppTheme();
  const [values, setValues] = useState(() => dateValues(date));
  const [invalid, setInvalid] = useState(false);

  function submit() {
    const selected = { day: Number(values.day), month: Number(values.month), year: Number(values.year) };
    if (!isSupportedSolar(selected)) {
      setInvalid(true);
      return;
    }
    Keyboard.dismiss();
    onSelect(selected);
  }

  return (
    <CalendarDialog title={t('Chọn ngày', 'Choose a date')} subtitle={t('Theo dương lịch', 'Gregorian date')}
      closeLabel={t('Đóng chọn ngày', 'Close date picker')} onClose={onClose}>
      <DateFields values={values} fallback={date} onChange={(next) => { setValues(next); setInvalid(false); }} onSubmit={submit} />
      {invalid && <Text accessibilityRole="alert" style={{ color: colors.error }}>
        {t(`Nhập ngày hợp lệ trong khoảng ${MIN_YEAR}–${MAX_YEAR}.`, `Enter a valid date from ${MIN_YEAR} to ${MAX_YEAR}.`)}
      </Text>}
      <ActionButton primary label={t('Xem ngày', 'View date')} onPress={submit} />
    </CalendarDialog>
  );
}

export function DateFields({ values, fallback, lunar = false, leap = false, onChange, onSubmit }: {
  values: DateValues;
  fallback: SolarDate;
  lunar?: boolean;
  leap?: boolean;
  onChange: (values: DateValues) => void;
  onSubmit: () => void;
}) {
  const { colors, t } = useAppTheme();
  const [active, setActive] = useState<{ key: DateField; filter: boolean } | null>(null);

  const activeField = fields.find(({ key }) => key === active?.key);
  let options: number[] = [];
  if (active) {
    const { key, filter } = active;
    const available = key === 'year' ? lunar ? lunarYears : years : key === 'month' ? months : daysFor(values, fallback, lunar, leap);
    const prefix = values[key];
    options = filter && prefix ? available.filter((number) => String(number).startsWith(prefix)
      || (key !== 'year' && String(number).padStart(2, '0').startsWith(prefix))) : available;
  }

  function pick(key: DateField, number: number) {
    const next = { ...values, [key]: String(number) };
    if (key !== 'day' && Number(next.day) > 0) {
      const days = daysFor(next, fallback, lunar, leap);
      if (days.length) next.day = String(Math.max(days[0], Math.min(Number(next.day), days[days.length - 1])));
    }
    onChange(next);
    setActive(null);
    Keyboard.dismiss();
  }

  return (
    <>
      <View style={styles.fields}>
        {fields.map(({ key, vi, en, length }) => (
          <View key={key} style={key === 'year' ? styles.year : styles.field}>
            <Text style={[styles.label, { color: colors.muted }]}>{t(vi, en)}</Text>
            <View style={[styles.inputGroup, { backgroundColor: colors.field, borderColor: active?.key === key ? colors.accent : colors.border }]}>
              <TextInput
                accessibilityLabel={t(vi, en)}
                inputMode="numeric"
                selectTextOnFocus
                onFocus={() => setActive((previous) => previous?.key === key ? previous : { key, filter: false })}
                maxLength={length}
                keyboardAppearance={colors.dark ? 'dark' : 'light'}
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                value={values[key]}
                onChangeText={(value) => {
                  onChange({ ...values, [key]: value.replace(/[^0-9]/g, '') });
                  setActive({ key, filter: true });
                }}
                style={[styles.input, { color: colors.text }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(`Danh sách ${vi.toLowerCase()}`, `${en} list`)}
                aria-expanded={active?.key === key}
                onPress={() => {
                  Keyboard.dismiss();
                  setActive((previous) => previous?.key === key && !previous.filter ? null : { key, filter: false });
                }}
                style={styles.expand}
              >
                <Ionicons name={active?.key === key ? 'chevron-up' : 'chevron-down'} size={15} color={colors.accent} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
      {active && activeField && (
        <View style={[styles.options, { borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.label, { color: colors.muted }]}>{t(`Chọn ${activeField.vi.toLowerCase()}`, `Choose ${activeField.en.toLowerCase()}`)}</Text>
          {options.length > 0 ? (
            <ScrollView key={`${active.key}-${active.filter ? values[active.key] : ''}`}
              nestedScrollEnabled keyboardShouldPersistTaps="always" style={styles.optionScroller} contentContainerStyle={styles.optionGrid}>
              {options.map((number) => {
                const selected = Number(values[active.key]) === number;
                return (
                  <Pressable
                    key={number}
                    accessibilityRole="button"
                    accessibilityLabel={String(number)}
                    accessibilityState={{ selected }}
                    onPress={() => pick(active.key, number)}
                    style={[styles.option, { backgroundColor: selected ? colors.soft : colors.field, borderColor: selected ? colors.accent : colors.border }]}
                  >
                    <Text style={[styles.optionLabel, { color: selected ? colors.accent : colors.text }]}>{number}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : <Text style={[styles.label, { color: colors.muted }]}>{t('Không có kết quả phù hợp.', 'No matching values.')}</Text>}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', padding: 6 },
  buttonContent: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  buttonTitle: { flexShrink: 1, textAlign: 'center', fontSize: 14, fontWeight: '800' },
  buttonYear: { fontSize: 13, fontWeight: '700' },
  fields: { flexDirection: 'row', gap: 8 },
  field: { flex: 1, gap: 5 },
  year: { flex: 1.4, gap: 5 },
  label: { fontSize: 13, fontWeight: '600' },
  inputGroup: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.control },
  input: { flex: 1, minWidth: 0, minHeight: 44, paddingLeft: 7, paddingVertical: 8, fontSize: 16 },
  expand: { width: 28, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  options: { padding: 6, borderWidth: 1, borderRadius: radius.control, gap: 4 },
  optionScroller: { maxHeight: 128, flexGrow: 0 },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingRight: 4 },
  option: { minWidth: 48, minHeight: 40, borderWidth: 1, borderRadius: radius.small, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 5 },
  optionLabel: { fontSize: 13, fontWeight: '700' },
});
