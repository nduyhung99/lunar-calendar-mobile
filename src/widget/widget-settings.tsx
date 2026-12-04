import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useCalendarSelection } from '../calendar/selection';
import { ColorPicker } from '../ui/color-picker';
import { ActionButton, Surface } from '../ui/primitives';
import { radius } from '../ui/shape';
import { normalizeHex } from '../ui/theme-colors';
import { useAppTheme } from '../ui/theme';
import { widgetAppearance, widgetBackgrounds, type WidgetBackground } from './appearance';
import { widgetDate } from './date';

const backgrounds: Record<WidgetBackground, readonly [string, string]> = {
  theme: ['Theo màu ứng dụng', 'App theme'],
  black: ['Đen', 'Black'],
  white: ['Trắng', 'White'],
  transparent: ['Trong suốt', 'Transparent'],
};

export function WidgetSettings() {
  const { colors, t, widget, update, language } = useAppTheme();
  const { today } = useCalendarSelection();
  const [size, setSize] = useState<'4×2' | '2×2'>('4×2');
  const [editingColor, setEditingColor] = useState(false);
  const [hex, setHex] = useState('');
  const candidate = normalizeHex(hex);
  const preview = widgetAppearance(editingColor && candidate ? { ...widget, themeHex: candidate } : widget, colors.gradient, language);
  const date = widgetDate(today, language);
  const ink = { color: preview.textColor };
  const compact = size === '2×2';
  const divider = preview.textColor === '#FFFFFF' ? '#FFFFFF65' : '#00000060';
  const orbitFill = preview.textColor === '#FFFFFF' ? '#FFFFFF24' : '#00000012';
  const guide = Platform.OS === 'ios'
    ? t('Nhấn giữ màn hình chính, chọn Sửa → Thêm tiện ích rồi tìm Lịch Âm.',
      'Touch and hold the Home Screen, choose Edit → Add Widget, then find Lunar Calendar.')
    : t('Trên Android, nhấn giữ màn hình chính, mở Tiện ích rồi tìm Lịch Âm.',
      'On Android, touch and hold the home screen, open Widgets, then find Lunar Calendar.');

  function applyColor() {
    if (!candidate) return;
    update((previous) => ({ widget: { ...previous.widget, themeHex: candidate } }));
    Keyboard.dismiss();
    setEditingColor(false);
  }

  return (
    <Surface style={styles.card}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Widget màn hình chính', 'Home screen widget')}</Text>
      <View style={styles.previewHeader}>
        <Text style={[styles.label, { color: colors.muted }]}>{t('Xem trước', 'Preview')}</Text>
        <View role="radiogroup" accessibilityLabel={t('Kích thước xem trước', 'Preview size')} style={styles.sizeOptions}>
          {(['4×2', '2×2'] as const).map((option) => (
            <Pressable key={option} role="radio" accessibilityLabel={option} aria-checked={option === size}
              onPress={() => setSize(option)} style={[styles.option, { backgroundColor: option === size ? colors.soft : colors.field,
                borderColor: option === size ? colors.accent : colors.border }]}>
              <Text style={[styles.label, { color: colors.text }]}>{option}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={[styles.backdrop, compact && styles.compactBackdrop]}>
        <LinearGradient colors={[preview.backgroundStart, preview.backgroundEnd]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.preview, compact && styles.compactPreview]}>
          {preview.decorated && (
            <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={[styles.orbit, styles.outerOrbit, { borderColor: orbitFill }]} />
              <View style={[styles.orbit, styles.innerOrbit, { borderColor: orbitFill, backgroundColor: orbitFill }]} />
              <Ionicons name="moon-outline" color={preview.textColor} size={26} style={styles.moon} />
            </View>
          )}
          <View style={styles.dateColumn}>
            <Text style={[styles.dateText, compact && styles.compactText, ink]}>{date.solarMonth}</Text>
            <Text style={[styles.solarDay, compact && styles.compactSolarDay, ink]}>{date.solarDay}</Text>
            <Text style={[styles.weekday, compact && styles.compactWeekday, ink]}>{date.weekday}</Text>
            <Text style={[styles.dateText, compact && styles.compactText, ink]}>{date.solarYear}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: divider }]} />
          <View style={styles.dateColumn}>
            <Text style={[styles.dateText, compact && styles.compactText, ink]}>{compact ? date.compactLunarMonth : date.lunarMonth}</Text>
            <Text style={[styles.lunarDay, compact && styles.compactLunarDay, ink]}>{date.lunarDay}</Text>
            <Text style={[styles.dateText, compact && styles.compactText, ink]}>{compact ? date.compactLunarYear : date.lunarYear}</Text>
            <Text style={[styles.rating, compact && styles.compactText, ink]}>{date.rating}</Text>
            <Text style={[styles.dateText, compact && styles.compactText, ink]}>{date.ratingScore}</Text>
          </View>
        </LinearGradient>
      </View>
      <View>
        <Text style={[styles.label, { color: colors.text }]}>{t('Màu chữ widget', 'Widget text color')}</Text>
        <View role="radiogroup" accessibilityLabel={t('Màu chữ widget', 'Widget text color')} style={styles.options}>
          {(['black', 'white'] as const).map((text) => {
            const checked = text === widget.text;
            const label = text === 'black' ? t('Chữ đen', 'Black text') : t('Chữ trắng', 'White text');
            return (
              <Pressable key={text} role="radio" accessibilityLabel={label} aria-checked={checked}
                onPress={() => update((previous) => ({ widget: { ...previous.widget, text } }))}
                style={[styles.option, { backgroundColor: checked ? colors.soft : colors.field, borderColor: checked ? colors.accent : colors.border }]}>
                <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
                {checked && <Ionicons aria-hidden name="checkmark" size={15} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      </View>
      <View>
        <Text style={[styles.label, { color: colors.text }]}>{t('Nền widget', 'Widget background')}</Text>
        <View role="radiogroup" accessibilityLabel={t('Nền widget', 'Widget background')} style={styles.options}>
          {widgetBackgrounds.map((background) => {
            const checked = background === widget.background;
            const label = t(...backgrounds[background]);
            return (
              <Pressable key={background} role="radio" accessibilityLabel={label} aria-checked={checked}
                onPress={() => {
                  setEditingColor(false);
                  update((previous) => ({ widget: { ...previous.widget, background } }));
                }}
                style={[styles.option, { backgroundColor: checked ? colors.soft : colors.field, borderColor: checked ? colors.accent : colors.border }]}>
                <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
                {checked && <Ionicons aria-hidden name="checkmark" size={15} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      </View>
      {widget.background === 'theme' && (
        <>
          <View style={styles.buttons}>
            <ActionButton icon="color-palette-outline" label={t('Chọn màu nền riêng', 'Choose a custom background color')} onPress={() => {
              setHex(widget.themeHex ?? colors.solid);
              setEditingColor(true);
            }} />
            {widget.themeHex && (
              <ActionButton label={t('Dùng màu ứng dụng', 'Use app color')} onPress={() => {
                setEditingColor(false);
                update((previous) => ({ widget: { ...previous.widget, themeHex: null } }));
              }} />
            )}
          </View>
          {editingColor && (
            <>
              <ColorPicker value={candidate ?? widget.themeHex ?? colors.solid} onChange={setHex} />
              <View style={styles.buttons}>
                <TextInput accessibilityLabel={t('Mã màu nền widget', 'Widget background HEX color')}
                  value={hex} onChangeText={setHex} onSubmitEditing={applyColor} autoCapitalize="characters"
                  autoCorrect={false} maxLength={7} returnKeyType="done"
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.field }]} />
                <ActionButton primary label={t('Áp dụng màu', 'Apply color')} disabled={!candidate} onPress={applyColor} />
                <ActionButton label={t('Hủy', 'Cancel')} onPress={() => { Keyboard.dismiss(); setEditingColor(false); }} />
              </View>
            </>
          )}
        </>
      )}
      {preview.backgroundStart === preview.textColor && preview.backgroundEnd === preview.textColor && (
        <Text style={[styles.guide, { color: colors.error }]}>{t('Chữ đang trùng màu nền. Chọn màu chữ còn lại để dễ đọc.', 'The text matches the background. Choose the other text color for readability.')}</Text>
      )}
      <Text style={[styles.guide, { color: colors.muted }]}>{guide}</Text>
      {Platform.OS === 'web' && (
        <Text style={[styles.guide, { color: colors.muted }]}>{t('Widget màn hình chính dùng bản cài trên điện thoại.', 'The home screen widget is available in the installed mobile app.')}</Text>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '800' },
  previewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  sizeOptions: { flexDirection: 'row', gap: 6 },
  backdrop: { backgroundColor: '#73839C', borderRadius: radius.panel, alignSelf: 'center', width: '100%', maxWidth: 360, overflow: 'hidden' },
  compactBackdrop: { maxWidth: 156 },
  preview: { flexDirection: 'row', alignItems: 'center', minHeight: 140, paddingHorizontal: 8, paddingVertical: 8, gap: 6 },
  compactPreview: { minHeight: 156, paddingHorizontal: 5, gap: 4 },
  orbit: { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  outerOrbit: { width: 160, height: 160, top: -57, right: -54 },
  innerOrbit: { width: 110, height: 110, top: -32, right: -29 },
  moon: { position: 'absolute', top: 11, right: 14, opacity: 0.3, transform: [{ rotate: '-17deg' }] },
  dateColumn: { flex: 1, minWidth: 0, alignItems: 'center', gap: 1 },
  divider: { width: 1, height: 86 },
  dateText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  solarDay: { fontSize: 48, lineHeight: 52, fontWeight: '900', fontVariant: ['tabular-nums'] },
  weekday: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  lunarDay: { fontSize: 27, lineHeight: 31, fontWeight: '900', fontVariant: ['tabular-nums'] },
  rating: { fontSize: 12, fontWeight: '800', marginTop: 2, textAlign: 'center' },
  compactText: { fontSize: 10 },
  compactSolarDay: { fontSize: 36, lineHeight: 40 },
  compactWeekday: { fontSize: 12 },
  compactLunarDay: { fontSize: 23, lineHeight: 26 },
  label: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 8, paddingVertical: 4 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  input: { flex: 1, minWidth: 92, minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 8, fontSize: 16 },
  guide: { fontSize: 12 },
});
