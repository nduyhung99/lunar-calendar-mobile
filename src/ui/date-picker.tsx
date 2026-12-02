import { useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { MIN_YEAR, MAX_YEAR, isSupportedSolar, type SolarDate } from '../calendar/lunar';
import { CalendarDialog } from './calendar-dialog';
import { ActionButton } from './primitives';
import { useAppTheme } from './theme';

const fields = [
  { key: 'day', label: 'Ngày', length: 2 },
  { key: 'month', label: 'Tháng', length: 2 },
  { key: 'year', label: 'Năm', length: 4 },
] as const;

export function DatePicker({ date, onSelect, onClose }: {
  date: SolarDate;
  onSelect: (date: SolarDate) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const [values, setValues] = useState({ day: String(date.day), month: String(date.month), year: String(date.year) });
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
    <CalendarDialog title="Chọn ngày" subtitle="Theo dương lịch" closeLabel="Đóng chọn ngày" onClose={onClose}>
      <View style={styles.fields}>
        {fields.map(({ key, label, length }) => (
          <View key={key} style={key === 'year' ? styles.year : styles.field}>
            <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
            <TextInput
              accessibilityLabel={label}
              inputMode="numeric"
              maxLength={length}
              keyboardAppearance={colors.dark ? 'dark' : 'light'}
              returnKeyType="done"
              onSubmitEditing={submit}
              value={values[key]}
              onChangeText={(value) => {
                setValues((previous) => ({ ...previous, [key]: value.replace(/[^0-9]/g, '') }));
                setInvalid(false);
              }}
              style={[styles.input, { backgroundColor: colors.field, borderColor: colors.border, color: colors.text }]}
            />
          </View>
        ))}
      </View>
      {invalid && <Text accessibilityRole="alert" style={{ color: colors.error }}>Nhập ngày hợp lệ trong khoảng {MIN_YEAR}–{MAX_YEAR}.</Text>}
      <ActionButton primary label="Xem ngày" onPress={submit} />
    </CalendarDialog>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', gap: 8 },
  field: { flex: 1, gap: 5 },
  year: { flex: 1.4, gap: 5 },
  label: { fontSize: 13, fontWeight: '600' },
  input: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderRadius: 10, fontSize: 16 },
});
