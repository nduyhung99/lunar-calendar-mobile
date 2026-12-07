import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BackupSettings } from '../backup/settings';
import { CalendarPhotoSettings } from '../backdrop/settings';
import { CalendarTextSettings } from '../ui/calendar-text-settings';
import { HolidayReminderSettings } from '../ui/holiday-reminder-settings';
import { ColorPicker } from '../ui/color-picker';
import { ActionButton, BrandHeader, IconButton, Screen, Surface, type IconName } from '../ui/primitives';
import { accents, DEFAULT_ACCENT, useAppTheme, type Accent, type Appearance } from '../ui/theme';
import { addSavedColor, COLOR_NAME_LIMIT, MAX_SAVED_COLORS } from '../ui/saved-colors';
import { coloredSurfaces, contrastRatio, customPalette, normalizeHex } from '../ui/theme-colors';
import { WidgetSettings } from '../widget/widget-settings';
import { radius } from '../ui/shape';

const appearances: { key: Appearance; vi: string; en: string; icon: IconName }[] = [
  { key: 'system', vi: 'Theo hệ thống', en: 'System', icon: 'phone-portrait-outline' },
  { key: 'light', vi: 'Sáng', en: 'Light', icon: 'sunny-outline' },
  { key: 'dark', vi: 'Tối', en: 'Dark', icon: 'moon-outline' },
];

export default function SettingsScreen() {
  const { appearance, accent, customHex, savedColorName, language, savedColors, colors, t, update, storageError } = useAppTheme();
  const [hex, setHex] = useState(customHex ?? '');
  const [name, setName] = useState('');
  const duplicateName = savedColors.some((color) => color.name.toLowerCase() === name.trim().toLowerCase());
  const atLimit = savedColors.length === MAX_SAVED_COLORS;
  const candidate = normalizeHex(hex);
  const preview = candidate ? coloredSurfaces(customPalette(candidate), candidate) : null;
  const currentCustom = accent === 'custom' && candidate === customHex;
  const invalid = hex.trim().length > 0 && !candidate;

  function applyColor() {
    if (!candidate) return;
    Keyboard.dismiss();
    setHex(candidate);
    update({ accent: 'custom', customHex: candidate, savedColorName: null });
  }

  function saveColor() {
    if (!candidate) return;
    const entry = { name, hex: candidate };
    update((previous) => ({ savedColors: addSavedColor(previous.savedColors, entry) ?? previous.savedColors }));
    setName('');
    Keyboard.dismiss();
  }

  return (
    <Screen>
      <BrandHeader title={t('Cài đặt', 'Settings')} subtitle={t('Ngôn ngữ và giao diện', 'Language and appearance')} icon="color-palette-outline" />
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Ngôn ngữ', 'Language')}</Text>
        <View style={styles.swatchGrid} accessibilityLabel={t('Ngôn ngữ', 'Language')} role="radiogroup">
          {([{ key: 'vi', label: 'Tiếng Việt' }, { key: 'en', label: 'English' }] as const).map(({ key, label }) => (
            <Pressable key={key} accessibilityRole="radio" accessibilityLabel={label} aria-checked={language === key}
              onPress={() => update({ language: key })}
              style={[styles.swatchButton, { borderColor: language === key ? colors.accent : colors.border,
                backgroundColor: language === key ? colors.soft : colors.field }]}>
              <Text style={[styles.swatchLabel, { color: colors.text }]}>{label}</Text>
              {language === key && <Ionicons name="checkmark" size={16} color={colors.accent} />}
            </Pressable>
          ))}
        </View>
      </Surface>
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Chế độ hiển thị', 'Appearance')}</Text>
        <View style={styles.options}>
          {appearances.map(({ key, vi, en, icon }) => {
            const active = key === appearance;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={t(vi, en)}
                aria-checked={active}
                onPress={() => update({ appearance: key })}
                style={[styles.row, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <Ionicons name={icon} size={20} color={active ? colors.accent : colors.muted} />
                <Text style={[styles.rowLabel, { color: colors.text }]}>{t(vi, en)}</Text>
                <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={active ? colors.accent : colors.faint} />
              </Pressable>
            );
          })}
        </View>
      </Surface>
      <CalendarTextSettings />
      <CalendarPhotoSettings />
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Màu nhấn', 'Accent color')}</Text>
        <View style={styles.swatchGrid}>
          {(Object.keys(accents) as Accent[]).map((key) => {
            const active = key === accent;
            const option = accents[key];
            const sample = 'sample' in option ? option.sample : null;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={t(option.label, option.english)}
                aria-checked={active}
                onPress={() => update({ accent: key, savedColorName: null })}
                style={[styles.swatchButton, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <View style={[styles.swatch, { backgroundColor: sample ?? option.main }]}>
                  {active && <Ionicons name="checkmark" color={sample ? '#16223C' : '#FFFFFF'} size={15} />}
                </View>
                <Text style={[styles.swatchLabel, { color: colors.text }]}>{t(option.label, option.english)}</Text>
              </Pressable>
            );
          })}
        </View>
      </Surface>
      <Surface style={styles.card}>
        <View style={styles.customHeading}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Màu đã lưu', 'Saved colors')}</Text>
          <Text style={[styles.helper, { color: colors.muted }]}>{savedColors.length}/{MAX_SAVED_COLORS}</Text>
        </View>
        <View accessibilityLabel={t('Màu đã lưu', 'Saved colors')} role="radiogroup" style={styles.savedGrid}>
          {savedColors.map((entry, index) => {
            const active = accent === 'saved' && savedColorName === entry.name;
            const checkColor = contrastRatio(entry.hex, '#FFFFFF') >= contrastRatio(entry.hex, '#16223C') ? '#FFFFFF' : '#16223C';
            return (
              <View key={entry.name} style={[styles.savedSlot, index % 2 === 0 ? styles.leftSlot : styles.rightSlot]}>
                <View style={[styles.savedCell, {
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.soft : colors.surface,
                }]}>
                  <Pressable accessibilityRole="radio" accessibilityLabel={t(`Dùng màu ${entry.name}`, `Use color ${entry.name}`)}
                    aria-checked={active} onPress={() => update({ accent: 'saved', savedColorName: entry.name })}
                    style={styles.savedChoice}>
                    <View style={[styles.swatch, { backgroundColor: entry.hex, borderWidth: 1, borderColor: colors.border }]}>
                      {active && <Ionicons name="checkmark" color={checkColor} size={15} />}
                    </View>
                    <View style={styles.savedText}>
                      <Text numberOfLines={2} style={[styles.swatchLabel, { color: colors.text }]}>{entry.name}</Text>
                      <Text style={[styles.helper, { color: colors.muted }]}>{entry.hex}</Text>
                    </View>
                  </Pressable>
                  <IconButton icon="trash-outline" label={t(`Xóa màu ${entry.name}`, `Delete color ${entry.name}`)}
                    onPress={() => update((previous) => ({
                      savedColors: previous.savedColors.filter((color) => color.name !== entry.name),
                      ...(previous.accent === 'saved' && previous.savedColorName === entry.name
                        ? { accent: DEFAULT_ACCENT, savedColorName: null } : {}),
                    }))} />
                </View>
              </View>
            );
          })}
        </View>
        {atLimit ? (
          <Text style={[styles.helper, { color: colors.muted }]}>
            {t('Đã lưu đủ 4 màu. Xóa một màu để lưu thêm.', 'You have 4 saved colors. Delete one to save another.')}
          </Text>
        ) : (
          <View style={styles.customRow}>
            <TextInput accessibilityLabel={t('Tên màu', 'Color name')} placeholder={t('Tên màu', 'Color name')}
              placeholderTextColor={colors.faint} value={name} onChangeText={setName} maxLength={COLOR_NAME_LIMIT}
              keyboardAppearance={colors.dark ? 'dark' : 'light'}
              style={[styles.hexInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.field }]} />
            <ActionButton label={t('Lưu màu', 'Save color')} onPress={saveColor} disabled={!candidate || !name.trim() || duplicateName} />
          </View>
        )}
        {!atLimit && duplicateName && <Text accessibilityRole="alert" style={[styles.helper, { color: colors.error }]}>
          {t('Tên màu đã được sử dụng.', 'This color name is already in use.')}
        </Text>}
      </Surface>
      <Surface style={styles.card}>
        <View style={styles.customHeading}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Màu tự chọn', 'Custom color')}</Text>
          {accent === 'custom' && <Text style={[styles.active, { color: colors.accent }]}>{t('Đang dùng', 'Active')} {customHex}</Text>}
        </View>
        <ColorPicker value={candidate ?? customHex ?? accents.blue.main} onChange={setHex} />
        <View style={styles.customRow}>
          <View accessibilityLabel={candidate ? t(`Xem trước màu ${candidate}`, `Preview color ${candidate}`) : undefined}
            style={[styles.colorSample, { backgroundColor: candidate ?? colors.field, borderColor: colors.border }]} />
          <TextInput
            accessibilityLabel={t('Mã màu HEX', 'HEX color code')}
            placeholder="#5268D8"
            placeholderTextColor={colors.faint}
            autoCapitalize="characters"
            autoCorrect={false}
            keyboardAppearance={colors.dark ? 'dark' : 'light'}
            returnKeyType="done"
            onSubmitEditing={applyColor}
            value={hex}
            onChangeText={setHex}
            style={[styles.hexInput, { color: colors.text, backgroundColor: colors.field, borderColor: invalid ? colors.error : colors.border }]}
          />
          <ActionButton label={t('Áp dụng', 'Apply')} primary onPress={applyColor} disabled={!candidate || currentCustom} />
        </View>
        {invalid ? (
          <Text accessibilityRole="alert" style={[styles.helper, { color: colors.error }]}>{t('Nhập mã HEX 3 hoặc 6 ký tự, ví dụ #5268D8.', 'Enter a 3- or 6-digit HEX code, such as #5268D8.')}</Text>
        ) : (
          <Text style={[styles.helper, { color: colors.muted }]}>{t('Kéo để chọn màu hoặc nhập mã HEX.', 'Drag to choose a color, or enter a HEX code.')}</Text>
        )}
        {preview && (
          <View accessibilityLabel={t('Xem trước màu trên giao diện', 'Preview theme color')} style={[styles.preview, { backgroundColor: preview.solid }]}>
            <Ionicons name="moon" size={15} color={preview.ink} />
            <Text style={[styles.previewText, { color: preview.ink }]}>{t('Xem trước', 'Preview')}</Text>
          </View>
        )}
      </Surface>
      {storageError && <Text accessibilityRole="alert" style={[styles.warning, { color: colors.error }]}>{t('Không thể truy cập cài đặt đã lưu trên thiết bị.', 'Could not access settings stored on this device.')}</Text>}
      <HolidayReminderSettings />
      <BackupSettings />
      <WidgetSettings />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  options: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.control, minHeight: 48, paddingVertical: 9, paddingHorizontal: 12, gap: 10 },
  rowLabel: { fontSize: 14, fontWeight: '700', flex: 1 },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchButton: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.control, minHeight: 48, paddingHorizontal: 9, paddingVertical: 8, gap: 7 },
  swatch: { width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  swatchLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  customHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  active: { fontSize: 12, fontWeight: '700' },
  customRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  colorSample: { width: 32, height: 32, borderRadius: radius.control, borderWidth: 1 },
  hexInput: { flex: 1, minWidth: 92, minHeight: 44, borderRadius: radius.control, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 6, fontSize: 16 },
  helper: { fontSize: 12 },
  preview: { alignSelf: 'flex-start', borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
  savedGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  savedSlot: { width: '50%' },
  leftSlot: { paddingRight: 4 },
  rightSlot: { paddingLeft: 4 },
  savedCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 5, paddingVertical: 3 },
  savedChoice: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 5 },
  savedText: { flex: 1, minWidth: 0 },
  previewText: { fontSize: 12, fontWeight: '700' },
  warning: { fontSize: 13, fontWeight: '600' },
});
