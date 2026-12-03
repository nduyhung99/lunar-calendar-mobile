import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ColorPicker } from './color-picker';
import { ActionButton, Surface } from './primitives';
import { radius } from './shape';
import { useAppTheme, type CalendarTextMode } from './theme';
import { normalizeHex } from './theme-colors';

const choices: { key: CalendarTextMode; vi: string; en: string }[] = [
  { key: 'auto', vi: 'Tự động', en: 'Automatic' },
  { key: 'white', vi: 'Trắng', en: 'White' },
  { key: 'black', vi: 'Đen', en: 'Black' },
  { key: 'custom', vi: 'Chọn màu', en: 'Color picker' },
];

export function CalendarTextSettings() {
  const { colors, calendarTextMode, calendarTextHex, t, update } = useAppTheme();
  const [draft, setDraft] = useState(calendarTextHex);
  const hex = normalizeHex(draft);
  const title = t('Màu chữ trên lịch', 'Calendar text color');

  function apply() {
    if (!hex) return;
    Keyboard.dismiss();
    setDraft(hex);
    update({ calendarTextHex: hex });
  }

  return (
    <Surface style={styles.card}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.muted }]}>
        {t('Áp dụng cho khung ngày phía trên và ô ngày đang chọn.', 'Applies to the date overview and selected day.')}
      </Text>
      <View role="radiogroup" accessibilityLabel={title} style={styles.grid}>
        {choices.map(({ key, vi, en }) => {
          const active = key === calendarTextMode;
          return (
            <Pressable key={key} accessibilityRole="radio" accessibilityLabel={t(vi, en)} aria-checked={active}
              onPress={() => update({ calendarTextMode: key })}
              style={[styles.option, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}>
              <Text style={[styles.label, { color: colors.text }]}>{t(vi, en)}</Text>
              {active && <Ionicons name="checkmark" color={colors.accent} size={16} />}
            </Pressable>
          );
        })}
      </View>
      {calendarTextMode === 'custom' && (
        <>
          <ColorPicker value={hex ?? calendarTextHex} onChange={setDraft} />
          <View style={styles.inputRow}>
            <TextInput accessibilityLabel={t('Mã HEX màu chữ', 'Text color HEX code')} autoCapitalize="characters" autoCorrect={false}
              value={draft} onChangeText={setDraft} onSubmitEditing={apply} returnKeyType="done"
              keyboardAppearance={colors.dark ? 'dark' : 'light'}
              style={[styles.input, { backgroundColor: colors.field, borderColor: hex ? colors.border : colors.error, color: colors.text }]} />
            <ActionButton label={t('Áp dụng màu chữ', 'Apply text color')} onPress={apply} disabled={!hex || hex === calendarTextHex} primary />
          </View>
          {!hex && <Text accessibilityRole="alert" style={[styles.body, { color: colors.error }]}>
            {t('Nhập mã HEX hợp lệ.', 'Enter a valid HEX color.')}
          </Text>}
        </>
      )}
      <View style={[styles.preview, { backgroundColor: colors.solid }]}>
        <Text style={[styles.label, { color: calendarTextMode === 'custom' ? hex ?? colors.onCalendarSelection : colors.onCalendarSelection }]}>
          {t('Xem trước màu chữ', 'Text color preview')}
        </Text>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  heading: { fontSize: 20, fontWeight: '800' },
  body: { fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { width: '48%', flexGrow: 1, flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 44, borderWidth: 1, borderRadius: radius.control, padding: 8 },
  label: { flexShrink: 1, fontSize: 13, fontWeight: '700' },
  inputRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 90, minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 9, fontSize: 16 },
  preview: { alignSelf: 'flex-start', borderRadius: radius.control, paddingHorizontal: 10, paddingVertical: 7 },
});
