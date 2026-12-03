import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MIN_YEAR, MAX_YEAR, daysInMonth, isSupportedSolar, type SolarDate } from '../calendar/lunar';
import { CalendarDialog } from './calendar-dialog';
import { ActionButton } from './primitives';
import { useAppTheme } from './theme';

const fields = [
  { key: 'day', label: 'Ngày', length: 2 },
  { key: 'month', label: 'Tháng', length: 2 },
  { key: 'year', label: 'Năm', length: 4 },
] as const;

type DateField = (typeof fields)[number]['key'];
type DateValues = Record<DateField, string>;
const years = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, index) => MAX_YEAR - index);
const months = Array.from({ length: 12 }, (_, index) => index + 1);

function limitForDay(values: DateValues, fallback: SolarDate) {
  const year = Number(values.year);
  const month = Number(values.month);
  return daysInMonth(year >= MIN_YEAR && year <= MAX_YEAR ? year : fallback.year,
    month >= 1 && month <= 12 ? month : fallback.month);
}

export function DatePickerButton({ date, onPress }: { date: SolarDate; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chọn ngày, tháng ${date.month} năm ${date.year}`}
      onPress={onPress}
      style={[styles.button, { backgroundColor: colors.field, borderColor: colors.border }]}
    >
      <Ionicons name="calendar-outline" size={16} color={colors.accent} />
      <Text accessibilityRole="header" style={[styles.buttonTitle, { color: colors.text }]}>Tháng {date.month}</Text>
      <Text style={[styles.buttonYear, { color: colors.muted }]}>· {date.year}</Text>
      <Ionicons name="chevron-down" size={15} color={colors.accent} />
    </Pressable>
  );
}

export function DatePicker({ date, onSelect, onClose }: {
  date: SolarDate;
  onSelect: (date: SolarDate) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const [values, setValues] = useState({ day: String(date.day), month: String(date.month), year: String(date.year) });
  const [invalid, setInvalid] = useState(false);
  const [active, setActive] = useState<{ key: DateField; filter: boolean } | null>(null);

  const activeField = fields.find(({ key }) => key === active?.key);
  let options: number[] = [];
  if (active) {
    const { key, filter } = active;
    const available = key === 'year' ? years : key === 'month' ? months :
      Array.from({ length: limitForDay(values, date) }, (_, index) => index + 1);
    const prefix = values[key];
    options = filter && prefix ? available.filter((number) => String(number).startsWith(prefix)
      || (key !== 'year' && String(number).padStart(2, '0').startsWith(prefix))) : available;
  }

  function pick(key: DateField, number: number) {
    setValues((previous) => {
      const next = { ...previous, [key]: String(number) };
      if (key !== 'day' && Number(next.day) > limitForDay(next, date)) {
        next.day = String(limitForDay(next, date));
      }
      return next;
    });
    setActive(null);
    setInvalid(false);
    Keyboard.dismiss();
  }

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
    <CalendarDialog title="Chọn ngày" subtitle="Theo dương lịch" closeLabel="Đóng chọn ngày" onClose={onClose}>
      <View style={styles.fields}>
        {fields.map(({ key, label, length }) => (
          <View key={key} style={key === 'year' ? styles.year : styles.field}>
            <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
            <View style={[styles.inputGroup, { backgroundColor: colors.field, borderColor: active?.key === key ? colors.accent : colors.border }]}>
              <TextInput
                accessibilityLabel={label}
                inputMode="numeric"
                selectTextOnFocus
                onFocus={() => setActive((previous) => previous?.key === key ? previous : { key, filter: false })}
                maxLength={length}
                keyboardAppearance={colors.dark ? 'dark' : 'light'}
                returnKeyType="done"
                onSubmitEditing={submit}
                value={values[key]}
                onChangeText={(value) => {
                  setValues((previous) => ({ ...previous, [key]: value.replace(/[^0-9]/g, '') }));
                  setInvalid(false);
                  setActive({ key, filter: true });
                }}
                style={[styles.input, { color: colors.text }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Danh sách ${label.toLowerCase()}`}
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
          <Text accessibilityRole="header" style={[styles.label, { color: colors.muted }]}>Chọn {activeField.label.toLowerCase()}</Text>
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
          ) : <Text style={[styles.label, { color: colors.muted }]}>Không có kết quả phù hợp.</Text>}
        </View>
      )}
      {invalid && <Text accessibilityRole="alert" style={{ color: colors.error }}>Nhập ngày hợp lệ trong khoảng {MIN_YEAR}–{MAX_YEAR}.</Text>}
      <ActionButton primary label="Xem ngày" onPress={submit} />
    </CalendarDialog>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 13, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6 },
  buttonTitle: { fontSize: 14, fontWeight: '800' },
  buttonYear: { fontSize: 13, fontWeight: '700' },
  fields: { flexDirection: 'row', gap: 8 },
  field: { flex: 1, gap: 5 },
  year: { flex: 1.4, gap: 5 },
  label: { fontSize: 13, fontWeight: '600' },
  inputGroup: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10 },
  input: { flex: 1, minWidth: 0, minHeight: 44, paddingLeft: 7, paddingVertical: 8, fontSize: 16 },
  expand: { width: 28, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  options: { padding: 6, borderWidth: 1, borderRadius: 10, gap: 4 },
  optionScroller: { maxHeight: 128, flexGrow: 0 },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingRight: 4 },
  option: { minWidth: 48, minHeight: 40, borderWidth: 1, borderRadius: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 5 },
  optionLabel: { fontSize: 13, fontWeight: '700' },
});
