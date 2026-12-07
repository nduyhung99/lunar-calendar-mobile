import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BackdropPhoto } from '../backdrop/photo-layer';
import { useBackdrops } from '../backdrop/provider';
import { activeBackdrop } from '../backdrop/scopes';
import { PhotoBackgroundControls } from '../backdrop/settings';
import { useDayNotes } from '../calendar/day-notes';
import { useCalendarSelection } from '../calendar/selection';
import { ColorPicker } from '../ui/color-picker';
import { EventChip } from '../ui/event-chip';
import { ActionButton, Surface } from '../ui/primitives';
import { radius } from '../ui/shape';
import { normalizeHex } from '../ui/theme-colors';
import { useAppTheme } from '../ui/theme';
import { UpcomingEvents } from '../ui/upcoming-events';
import { AdjustmentSlider } from './adjustment-slider';
import { widgetAdjustments, widgetAppearance, widgetBackgrounds, widgetContentLayout, type WidgetAdjustment, type WidgetBackground, type WidgetPreferences } from './appearance';
import { widgetDate } from './date';
import { agendaCalendarMarks, agendaLimit, widgetAgenda, widgetAgendaRows, type AgendaOccurrence } from './agenda';
import { SmallWidgetContent, WidgetClock } from './widget-preview-content';
import { calendarWidgetIds, calendarWidgets, type CalendarWidget } from './variants';

const backgrounds: Record<WidgetBackground, readonly [string, string]> = {
  theme: ['Theo màu ứng dụng', 'App theme'],
  black: ['Đen', 'Black'],
  white: ['Trắng', 'White'],
};

const adjustments = [
  { key: 'transparency', vi: 'Độ trong suốt của nền', en: 'Background transparency' },
  { key: 'fontSize', vi: 'Cỡ chữ widget', en: 'Widget text size' },
  { key: 'frameWidth', vi: 'Chiều ngang khung nền', en: 'Background frame width' },
  { key: 'frameHeight', vi: 'Chiều dọc khung nền', en: 'Background frame height' },
  { key: 'contentSize', vi: 'Kích cỡ bố cục chữ', en: 'Content layout size' },
] as const;

export function WidgetSettings() {
  const { colors, t } = useAppTheme();
  const [variant, setVariant] = useState<CalendarWidget>('calendarWide');

  return (
    <Surface style={styles.card}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Widget màn hình chính', 'Home screen widgets')}</Text>
      <View role="radiogroup" accessibilityLabel={t('Chọn widget để chỉnh', 'Choose a widget to configure')} style={styles.options}>
        {calendarWidgetIds.map((option) => {
          const { vi, en } = calendarWidgets[option];
          const label = t(vi, en);
          const selected = option === variant;
          return (
            <Pressable key={option} role="radio" accessibilityLabel={label} aria-checked={selected}
              onPress={() => setVariant(option)} style={[styles.option, {
                backgroundColor: selected ? colors.soft : colors.field,
                borderColor: selected ? colors.accent : colors.border,
              }]}>
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <CalendarWidgetSettings key={variant} variant={variant} />
    </Surface>
  );
}

function CalendarWidgetSettings({ variant }: { variant: CalendarWidget }) {
  const { colors, t, widget: widgets, update, language, loaded, agendaSelection, agendaCalendarStyle } = useAppTheme();
  const agendaColorLabels = agendaCalendarStyle === 'color';
  const { today } = useCalendarSelection();
  const { notesFor, status } = useDayNotes();
  const agendaRows = useMemo(() => variant === 'agenda'
    ? widgetAgendaRows(widgetAgenda(today, language, notesFor, agendaSelection), today, language)
    : [], [variant, today, language, notesFor, agendaSelection]);
  const [agendaDraft, setAgendaDraft] = useState<AgendaOccurrence[] | null>(null);
  const { backdrops } = useBackdrops();
  const widget = widgets[variant];
  const [editingColor, setEditingColor] = useState(false);
  const [hex, setHex] = useState('');
  const [draft, setDraft] = useState<{ key: WidgetAdjustment; value: number } | null>(null);
  const candidate = normalizeHex(hex);
  const preview = widgetAppearance({
    ...widget,
    ...(editingColor && candidate ? { themeHex: candidate } : {}),
    ...(draft ? { [draft.key]: draft.value } : {}),
  }, colors.gradient, language, activeBackdrop(backdrops[variant]));
  const date = widgetDate(today, language);
  const { contentScale, spacingScale, stackLunar } = widgetContentLayout(preview);
  const ink = { color: preview.textColor };
  const compact = variant === 'calendarCompact';
  const horizontal = variant === 'todayHorizontal';
  const vertical = variant === 'todayVertical';
  const clock = variant === 'lunarClock';
  const short = horizontal || vertical;
  const lunarLabel = t('Âm lịch', 'Lunar');
  const previewSize = horizontal ? styles.shortBackdrop : vertical ? styles.tallBackdrop : compact && styles.compactBackdrop;
  const scale = preview.fontSize / 100;
  const font = (size: number, small: number) => ({ fontSize: (compact ? small : size) * scale });
  const dayFont = (size: number, small: number) => {
    const { fontSize } = font(size, small);
    return { fontSize, lineHeight: fontSize * 1.1 };
  };
  const lunarMonth = stackLunar ? date.stackedLunarMonth : compact ? date.compactLunarMonth : date.lunarMonth;
  const lunarYear = stackLunar ? date.stackedLunarYear : compact ? date.compactLunarYear : date.lunarYear;
  const divider = preview.textColor === '#FFFFFF' ? '#FFFFFF65' : '#00000060';
  const orbitFill = preview.textColor === '#FFFFFF' ? '#FFFFFF24' : '#00000012';
  const guide = Platform.OS === 'ios'
    ? t('Nhấn giữ màn hình chính, chọn Sửa → Thêm tiện ích rồi tìm Lịch Âm.',
      'Touch and hold the Home Screen, choose Edit → Add Widget, then find Lunar Calendar.')
    : t('Trên Android, nhấn giữ màn hình chính, mở Tiện ích rồi tìm Lịch Âm.',
      'On Android, touch and hold the home screen, open Widgets, then find Lunar Calendar.');

  function updateWidget(settings: Partial<WidgetPreferences>) {
    if (!loaded) return;
    update((previous) => ({
      widget: { ...previous.widget, [variant]: { ...previous.widget[variant], ...settings } },
    }));
  }

  function applyColor() {
    if (!candidate) return;
    updateWidget({ themeHex: candidate });
    Keyboard.dismiss();
    setEditingColor(false);
  }

  return (
    <>
      <Text style={[styles.label, { color: colors.muted }]}>{t('Xem trước', 'Preview')}</Text>
      <View style={[styles.backdrop, previewSize]}>
        <View style={[styles.preview, compact && styles.compactPreview, horizontal && styles.shortPreview, vertical && styles.tallPreview]}>
          <LinearGradient aria-hidden pointerEvents="none" colors={[preview.backgroundStart, preview.backgroundEnd]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.previewBackground, {
              opacity: 1 - preview.transparency / 100,
              transform: [{ scaleX: preview.frameWidth / 100 }, { scaleY: preview.frameHeight / 100 }],
            }]}>
            {preview.photoUri && <BackdropPhoto uri={preview.photoUri}
              overlay={preview.photoOverlayOpacity ? [preview.backgroundStart, preview.backgroundEnd] : undefined} />}
            {preview.decorated && (
              <>
                <View style={[styles.orbit, styles.outerOrbit, { borderColor: orbitFill }]} />
                <View style={[styles.orbit, styles.innerOrbit, { borderColor: orbitFill, backgroundColor: orbitFill }]} />
                <Ionicons name="moon-outline" color={preview.textColor} size={26} style={styles.moon} />
              </>
            )}
          </LinearGradient>
          <View style={{ gap: 4 * spacingScale, transform: [{ scale: contentScale }] }}>
            {variant === 'agenda' ? (
              <View style={styles.agenda}>
                <Text style={[styles.label, { color: ink.color, fontSize: 15 * scale }]}>{t('Sự kiện sắp tới', 'Upcoming events')}</Text>
                {agendaRows.length === 0 && <Text style={[font(12, 12), ink]}>{t('Chưa có sự kiện sắp tới', 'No upcoming events')}</Text>}
                {agendaRows.map((item) => (
                  <View key={`${item.date}:${item.id}`} style={[styles.agendaRow, { borderColor: orbitFill }]}>
                    <View style={styles.agendaIdentity}>
                      {!agendaColorLabels && <Text accessibilityLabel={item.calendarLabel}
                        style={[styles.agendaMark, { width: 14 * scale }, font(13, 13), ink]}>{item.calendarMark}</Text>}
                      <Text numberOfLines={1} accessibilityLabel={agendaColorLabels ? `${item.title} · ${item.calendarLabel}` : item.title}
                        style={[styles.agendaTitle, font(13, 13), ink, agendaColorLabels && {
                          ...styles.agendaChip,
                          color: item.calendarPalette.text, backgroundColor: item.calendarPalette.background, borderColor: item.calendarPalette.border,
                        }]}>{item.title}</Text>
                      <Text numberOfLines={1} style={[styles.agendaFixed, font(10, 10), ink]}>· {item.dateLabel}</Text>
                    </View>
                    <Text numberOfLines={1} style={[styles.label, styles.agendaFixed, font(11, 11), ink]}>{item.label}</Text>
                  </View>
                ))}
              </View>
            ) : clock ? (
              <WidgetClock date={date} ink={ink.color} scale={scale} />
            ) : short ? (
              <SmallWidgetContent date={date} vertical={vertical} lunarLabel={lunarLabel} ink={ink.color} scale={scale} />
            ) : (
              <>
                <View style={[styles.dateRow, { gap: (compact ? 4 : 6) * spacingScale }]}>
                  <View style={[styles.dateColumn, { gap: spacingScale }]}>
                    <Text style={[styles.dateText, font(12, 10), ink]}>{date.solarMonth}</Text>
                    <Text style={[styles.day, dayFont(48, 36), ink]}>{date.solarDay}</Text>
                    <Text style={[styles.weekday, font(16, 12), ink]}>{date.weekday}</Text>
                    <Text style={[styles.dateText, font(12, 10), ink]}>{date.solarYear}</Text>
                  </View>
                  <View style={[styles.divider, { backgroundColor: divider }]} />
                  <View style={[styles.dateColumn, { gap: spacingScale }]}>
                    <Text style={[styles.dateText, font(12, 10), ink]}>{lunarMonth}</Text>
                    <Text style={[styles.day, dayFont(27, 23), ink]}>{date.lunarDay}</Text>
                    <Text style={[styles.dateText, font(12, 10), ink]}>{lunarYear}</Text>
                  </View>
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}
                  style={[styles.rating, font(12, 10), ink]}>{date.rating}</Text>
              </>
            )}
          </View>
        </View>
      </View>
      {variant === 'agenda' && (
        <View style={styles.agendaSettings}>
          <Text style={[styles.label, { color: colors.text }]}>{t('Phân biệt âm lịch và dương lịch', 'Calendar markers')}</Text>
          <View role="radiogroup" accessibilityLabel={t('Phân biệt âm lịch và dương lịch', 'Calendar markers')} style={styles.options}>
            {([false, true] as const).map((colored) => {
              const checked = agendaColorLabels === colored;
              const label = colored ? t('Nhãn màu', 'Color labels') : t('Biểu tượng', 'Icons');
              return (
                <Pressable key={label} role="radio" accessibilityLabel={label} aria-checked={checked} disabled={!loaded}
                  onPress={() => update({ agendaCalendarStyle: colored ? 'color' : undefined })}
                  style={[styles.option, { backgroundColor: checked ? colors.soft : colors.field, borderColor: checked ? colors.accent : colors.border }]}>
                  <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
                  {checked && <Ionicons aria-hidden name="checkmark" size={15} color={colors.accent} />}
                </Pressable>
              );
            })}
          </View>
          {agendaColorLabels ? (
            <View style={styles.options}>
              <EventChip calendar="lunar" title={t('Âm lịch', 'Lunar')} />
              <EventChip calendar="solar" title={t('Dương lịch', 'Gregorian')} />
            </View>
          ) : (
            <Text style={[styles.guide, { color: colors.muted }]}>{t(
              `${agendaCalendarMarks.lunar} Âm lịch · ${agendaCalendarMarks.solar} Dương lịch`,
              `${agendaCalendarMarks.lunar} Lunar · ${agendaCalendarMarks.solar} Gregorian`,
            )}</Text>
          )}
          <Text style={[styles.guide, { color: colors.muted }]}>{t('Ngày hiển thị theo dương lịch.', 'Displayed dates are Gregorian.')}</Text>
          <Text style={[styles.label, { color: colors.text }]}>{t('Sự kiện hiển thị', 'Events to display')}</Text>
          <View role="radiogroup" accessibilityLabel={t('Sự kiện hiển thị', 'Events to display')} style={styles.options}>
            {(['auto', 'manual'] as const).map((mode) => {
              const checked = agendaSelection.mode === mode;
              const label = mode === 'auto' ? t('3 sự kiện gần nhất', '3 nearest events') : t('Tự chọn', 'Choose events');
              return (
                <Pressable key={mode} role="radio" aria-checked={checked} accessibilityLabel={label} disabled={!loaded}
                  onPress={() => update((previous) => ({ agendaSelection: { ...previous.agendaSelection, mode } }))}
                  style={[styles.option, { backgroundColor: checked ? colors.soft : colors.field, borderColor: checked ? colors.accent : colors.border }]}>
                  <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
                  {checked && <Ionicons aria-hidden name="checkmark" size={15} color={colors.accent} />}
                </Pressable>
              );
            })}
          </View>
          {agendaSelection.mode === 'manual' && (
            <>
              <ActionButton icon="list-outline" label={t(`Chọn sự kiện (${agendaSelection.events.length}/${agendaLimit})`,
                `Select events (${agendaSelection.events.length}/${agendaLimit})`)}
                onPress={() => setAgendaDraft(agendaSelection.events)} />
              {agendaSelection.events.length > agendaRows.length && status === 'ready' && (
                <Text style={[styles.guide, { color: colors.muted }]}>{t('Một số sự kiện đã qua hoặc đã thay đổi. Mở bộ chọn để thay thế.',
                  'Some events have passed or changed. Open the picker to replace them.')}</Text>
              )}
            </>
          )}
          {agendaDraft && (
            <UpcomingEvents visible today={today} status={status} notesFor={notesFor} onClose={() => setAgendaDraft(null)}
              picker={{ selected: agendaDraft, onChange: setAgendaDraft, onSave: () => {
                update({ agendaSelection: { mode: 'manual', events: agendaDraft } });
                setAgendaDraft(null);
              } }} />
          )}
        </View>
      )}
      <View>
        <Text style={[styles.label, { color: colors.text }]}>{t('Màu chữ widget', 'Widget text color')}</Text>
        <View role="radiogroup" accessibilityLabel={t('Màu chữ widget', 'Widget text color')} style={styles.options}>
          {(['black', 'white'] as const).map((text) => {
            const checked = text === widget.text;
            const label = text === 'black' ? t('Chữ đen', 'Black text') : t('Chữ trắng', 'White text');
            return (
              <Pressable key={text} role="radio" accessibilityLabel={label} aria-checked={checked}
                onPress={() => updateWidget({ text })}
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
                  updateWidget({ background });
                }}
                style={[styles.option, { backgroundColor: checked ? colors.soft : colors.field, borderColor: checked ? colors.accent : colors.border }]}>
                <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
                {checked && <Ionicons aria-hidden name="checkmark" size={15} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      </View>
      <PhotoBackgroundControls scope={variant} />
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
                updateWidget({ themeHex: null });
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
      {adjustments.map(({ key, vi, en }) => {
        const label = t(vi, en);
        const value = draft?.key === key ? draft.value : widget[key];
        return (
          <View key={key}>
            <View style={styles.adjustmentHeader}>
              <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
              <Text style={[styles.percent, { color: colors.accent }]}>{value}%</Text>
            </View>
            <AdjustmentSlider label={label} {...widgetAdjustments[key]} value={widget[key]}
              onPreview={(next) => setDraft({ key, value: next })}
              onCommit={(next) => {
                setDraft(null);
                updateWidget({ [key]: next });
              }} />
          </View>
        );
      })}
      {!preview.photoUri && preview.transparency === 0 && preview.backgroundStart === preview.textColor && preview.backgroundEnd === preview.textColor && (
        <Text style={[styles.guide, { color: colors.error }]}>{t('Chữ đang trùng màu nền. Chọn màu chữ còn lại để dễ đọc.', 'The text matches the background. Choose the other text color for readability.')}</Text>
      )}
      <Text style={[styles.guide, { color: colors.muted }]}>{guide}</Text>
      {Platform.OS === 'web' && (
        <Text style={[styles.guide, { color: colors.muted }]}>{t('Widget màn hình chính dùng bản cài trên điện thoại.', 'The home screen widget is available in the installed mobile app.')}</Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  agendaSettings: { gap: 8 },
  title: { fontSize: 20, fontWeight: '800' },
  backdrop: { backgroundColor: '#73839C', borderRadius: radius.panel, alignSelf: 'center', width: '100%', maxWidth: 360, overflow: 'hidden' },
  compactBackdrop: { maxWidth: 156 },
  shortBackdrop: { maxWidth: 168 },
  tallBackdrop: { maxWidth: 84 },
  preview: { justifyContent: 'center', minHeight: 140, paddingHorizontal: 8, paddingVertical: 8 },
  agenda: { paddingHorizontal: 7, gap: 7 },
  agendaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4, borderTopWidth: 1 },
  agendaIdentity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  agendaTitle: { flexShrink: 1, minWidth: 0, fontWeight: '700' },
  agendaFixed: { flexShrink: 0 },
  agendaMark: { flexShrink: 0, textAlign: 'center' },
  agendaChip: { borderWidth: 1, borderRadius: radius.small, paddingHorizontal: 4 },
  compactPreview: { minHeight: 156, paddingHorizontal: 5 },
  shortPreview: { minHeight: 75, paddingHorizontal: 6, paddingVertical: 3 },
  tallPreview: { minHeight: 156, paddingHorizontal: 4, paddingVertical: 4 },
  previewBackground: { borderRadius: radius.panel, overflow: 'hidden' },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  orbit: { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  outerOrbit: { width: 160, height: 160, top: -57, right: -54 },
  innerOrbit: { width: 110, height: 110, top: -32, right: -29 },
  moon: { position: 'absolute', top: 11, right: 14, opacity: 0.3, transform: [{ rotate: '-17deg' }] },
  dateColumn: { flex: 1, minWidth: 0, alignItems: 'center' },
  divider: { width: 1, alignSelf: 'stretch' },
  dateText: { fontWeight: '600', textAlign: 'center' },
  day: { fontWeight: '900', fontVariant: ['tabular-nums'] },
  weekday: { fontWeight: '800', textAlign: 'center' },
  rating: { fontWeight: '800', textAlign: 'center' },
  adjustmentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  percent: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 8, paddingVertical: 4 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  input: { flex: 1, minWidth: 92, minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 8, fontSize: 16 },
  guide: { fontSize: 12 },
});
