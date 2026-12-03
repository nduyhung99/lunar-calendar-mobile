import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ColorPicker } from '../ui/color-picker';
import { ActionButton, BrandHeader, Screen, Surface, type IconName } from '../ui/primitives';
import { accents, useAppTheme, type Accent, type Appearance } from '../ui/theme';
import { customPalette, normalizeHex } from '../ui/theme-colors';

const appearances: { key: Appearance; title: string; icon: IconName }[] = [
  { key: 'system', title: 'Theo hệ thống', icon: 'phone-portrait-outline' },
  { key: 'light', title: 'Sáng', icon: 'sunny-outline' },
  { key: 'dark', title: 'Tối', icon: 'moon-outline' },
];

export default function SettingsScreen() {
  const { appearance, accent, customHex, colors, update, storageError } = useAppTheme();
  const [hex, setHex] = useState(customHex ?? '');
  const candidate = normalizeHex(hex);
  const preview = candidate ? customPalette(candidate) : null;
  const currentCustom = accent === 'custom' && candidate === customHex;
  const invalid = hex.trim().length > 0 && !candidate;

  function applyColor() {
    if (!candidate) return;
    Keyboard.dismiss();
    setHex(candidate);
    update({ accent: 'custom', customHex: candidate });
  }

  return (
    <Screen>
      <BrandHeader title="Giao diện" subtitle="Chế độ hiển thị và màu nhấn" icon="color-palette-outline" />
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Chế độ hiển thị</Text>
        <View style={styles.options}>
          {appearances.map(({ key, title, icon }) => {
            const active = key === appearance;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={title}
                aria-checked={active}
                onPress={() => update({ appearance: key })}
                style={[styles.row, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <Ionicons name={icon} size={20} color={active ? colors.accent : colors.muted} />
                <Text style={[styles.rowLabel, { color: colors.text }]}>{title}</Text>
                <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={active ? colors.accent : colors.faint} />
              </Pressable>
            );
          })}
        </View>
      </Surface>
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Màu nhấn</Text>
        <View style={styles.swatchGrid}>
          {(Object.keys(accents) as Accent[]).map((key) => {
            const active = key === accent;
            const option = accents[key];
            const sample = 'sample' in option ? option.sample : null;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                aria-checked={active}
                onPress={() => update({ accent: key })}
                style={[styles.swatchButton, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <View style={[styles.swatch, { backgroundColor: sample ?? option.main }]}>
                  {active && <Ionicons name="checkmark" color={sample ? '#16223C' : '#FFFFFF'} size={15} />}
                </View>
                <Text style={[styles.swatchLabel, { color: colors.text }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Surface>
      <Surface style={styles.card}>
        <View style={styles.customHeading}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Màu tự chọn</Text>
          {accent === 'custom' && <Text style={[styles.active, { color: colors.accent }]}>Đang dùng {customHex}</Text>}
        </View>
        <ColorPicker value={candidate ?? customHex ?? accents.blue.main} onChange={setHex} />
        <View style={styles.customRow}>
          <View accessibilityLabel={candidate ? `Xem trước màu ${candidate}` : undefined}
            style={[styles.colorSample, { backgroundColor: candidate ?? colors.field, borderColor: colors.border }]} />
          <TextInput
            accessibilityLabel="Mã màu HEX"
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
          <ActionButton label="Áp dụng" primary onPress={applyColor} disabled={!candidate || currentCustom} />
        </View>
        {invalid ? (
          <Text accessibilityRole="alert" style={[styles.helper, { color: colors.error }]}>Nhập mã HEX 3 hoặc 6 ký tự, ví dụ #5268D8.</Text>
        ) : (
          <Text style={[styles.helper, { color: colors.muted }]}>Kéo để chọn màu hoặc nhập mã HEX. App điều chỉnh sắc độ để chữ dễ đọc.</Text>
        )}
        {preview && (
          <View accessibilityLabel="Xem trước màu trên giao diện" style={[styles.preview, { backgroundColor: preview.solid }]}>
            <Ionicons name="moon" size={15} color="#FFFFFF" />
            <Text style={styles.previewText}>Xem trước</Text>
          </View>
        )}
      </Surface>
      {storageError && <Text accessibilityRole="alert" style={[styles.warning, { color: colors.error }]}>Không thể truy cập cài đặt đã lưu trên thiết bị.</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  options: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 13, minHeight: 48, paddingVertical: 9, paddingHorizontal: 12, gap: 10 },
  rowLabel: { fontSize: 14, fontWeight: '700', flex: 1 },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchButton: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 13, minHeight: 48, paddingHorizontal: 9, paddingVertical: 8, gap: 7 },
  swatch: { width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  swatchLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  customHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  active: { fontSize: 12, fontWeight: '700' },
  customRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  colorSample: { width: 32, height: 32, borderRadius: 9, borderWidth: 1 },
  hexInput: { flex: 1, minWidth: 92, minHeight: 44, borderRadius: 10, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 6, fontSize: 16 },
  helper: { fontSize: 12 },
  preview: { alignSelf: 'flex-start', borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7 },
  previewText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  warning: { fontSize: 13, fontWeight: '600' },
});
