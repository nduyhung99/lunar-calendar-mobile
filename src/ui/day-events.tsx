import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { calendarLabels, EVENT_TITLE_LIMIT, type CalendarEvent, type CalendarType } from '../calendar/events';
import { formatDate, type LunarDate, type SolarDate } from '../calendar/lunar';
import { EventChip } from './event-chip';
import { ActionButton, IconButton } from './primitives';
import { useAppTheme } from './theme';

export function DayEvents({ date, lunar, events, status, saving, onAdd, onRemove, onClose }: {
  date: SolarDate;
  lunar: LunarDate;
  events: readonly CalendarEvent[];
  status: 'loading' | 'ready' | 'unavailable';
  saving: boolean;
  onAdd: (title: string, calendar: CalendarType) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [calendar, setCalendar] = useState<CalendarType>('solar');
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState('');

  function close() {
    if (!saving) onClose();
  }

  async function submit() {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setError('');
    if (await onAdd(trimmed, calendar)) {
      Keyboard.dismiss();
      setTitle('');
      setCalendar('solar');
      setAdding(false);
    } else {
      setError('Không thể lưu sự kiện. Vui lòng thử lại.');
    }
  }

  async function remove(id: string) {
    setError('');
    if (await onRemove(id)) setRemoving(null);
    else setError('Không thể xóa sự kiện. Vui lòng thử lại.');
  }

  return (
    <Modal visible transparent aria-label="Sự kiện trong ngày" animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12 }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} focusable={false} importantForAccessibility="no" />
        <View
          accessibilityViewIsModal
          style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                Sự kiện ngày {formatDate(date)}
              </Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                {formatDate(lunar)} âm lịch{lunar.leap ? ' · Tháng nhuận' : ''}
              </Text>
            </View>
            <IconButton icon="close" label="Đóng sự kiện" onPress={close} disabled={saving} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.body}>
            {events.length === 0 && status !== 'loading' && (
              <Text style={[styles.subtitle, { color: colors.muted }]}>Ngày này chưa có sự kiện.</Text>
            )}
            {events.map((event) => (
              <View key={event.id} style={[styles.eventRow, { borderColor: colors.border, backgroundColor: colors.field }]}>
                <View style={styles.eventText}>
                  <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>
                  <EventChip title={calendarLabels[event.calendar]} calendar={event.calendar} />
                </View>
                {event.personal && removing !== event.id && (
                  <IconButton icon="trash-outline" label={`Xóa ${event.title}`} disabled={saving}
                    onPress={() => { setRemoving(event.id); setError(''); }} />
                )}
                {removing === event.id && (
                  <View style={styles.confirm}>
                    <ActionButton label="Hủy" disabled={saving} onPress={() => { setRemoving(null); setError(''); }} />
                    <ActionButton label="Xóa sự kiện" primary disabled={saving} onPress={() => { void remove(event.id); }} />
                  </View>
                )}
              </View>
            ))}
            {status === 'loading' && <Text style={{ color: colors.muted }}>Đang tải sự kiện…</Text>}
            {status === 'unavailable' && (
              <Text accessibilityRole="alert" style={{ color: colors.error }}>Không thể đọc sự kiện đã lưu trên thiết bị.</Text>
            )}
            {status === 'ready' && !adding && (
              <ActionButton label="Thêm sự kiện" icon="add" onPress={() => { setAdding(true); setError(''); }} />
            )}
            {adding && (
              <View style={[styles.form, { borderTopColor: colors.border }]}>
                <Text accessibilityRole="header" style={[styles.eventTitle, { color: colors.text }]}>Thêm sự kiện</Text>
                <TextInput
                  accessibilityLabel="Tên sự kiện"
                  placeholder="Tên sự kiện"
                  placeholderTextColor={colors.faint}
                  keyboardAppearance={colors.dark ? 'dark' : 'light'}
                  maxLength={EVENT_TITLE_LIMIT}
                  returnKeyType="done"
                  value={title}
                  editable={!saving}
                  onChangeText={setTitle}
                  onSubmitEditing={() => { void submit(); }}
                  style={[styles.input, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }]}
                />
                <View accessibilityLabel="Loại lịch" role="radiogroup" style={styles.options}>
                  {(['solar', 'lunar'] as const).map((option) => (
                    <Pressable
                      key={option}
                      role="radio"
                      accessibilityLabel={calendarLabels[option]}
                      aria-checked={calendar === option}
                      disabled={saving}
                      onPress={() => setCalendar(option)}
                      style={[
                        styles.option,
                        { backgroundColor: colors.events[option].background, borderColor: calendar === option ? colors.events[option].text : colors.events[option].border },
                      ]}
                    >
                      <Text style={[styles.optionText, { color: colors.events[option].text }]}>
                        {calendar === option ? '✓ ' : ''}{calendarLabels[option]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.confirm}>
                  <ActionButton label="Hủy" disabled={saving} onPress={() => { setAdding(false); setError(''); }} />
                  <ActionButton label="Lưu sự kiện" primary disabled={saving || !title.trim()} onPress={() => { void submit(); }} />
                </View>
              </View>
            )}
            {error !== '' && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#0B142D91', justifyContent: 'flex-end', paddingHorizontal: 12 },
  panel: { width: '100%', maxWidth: 490, maxHeight: '90%', alignSelf: 'center', borderWidth: 1, borderRadius: 22, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 10 },
  headerText: { flex: 1, gap: 3 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 13 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { padding: 16, paddingTop: 4, gap: 10 },
  eventRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 9 },
  eventText: { flex: 1, gap: 5 },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  form: { paddingTop: 10, borderTopWidth: 1, gap: 8 },
  input: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderRadius: 10, fontSize: 16 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, paddingHorizontal: 8, paddingVertical: 8, minHeight: 44, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 13, fontWeight: '700' },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', width: '100%', gap: 6 },
});
