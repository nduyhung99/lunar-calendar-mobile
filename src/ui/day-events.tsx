import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import { EVENT_TITLE_LIMIT, type CalendarEvent, type CalendarType } from '../calendar/events';
import { formatDate, type LunarDate, type SolarDate } from '../calendar/lunar';
import { AlmanacFacts, AlmanacRatingDetails } from './almanac';
import { CalendarDialog } from './calendar-dialog';
import { EventChip } from './event-chip';
import { calendarLabel } from './language';
import { ActionButton, IconButton } from './primitives';
import { useAppTheme } from './theme';
import { radius } from './shape';

export function DayEvents({ mode, date, lunar, almanac, events, status, saving, onAdd, onRemove, onClose }: {
  mode: 'details' | 'add';
  date: SolarDate;
  lunar: LunarDate;
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  status: EventStatus;
  saving: boolean;
  onAdd: (title: string, calendar: CalendarType) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const { colors, t } = useAppTheme();
  const quickAdd = mode === 'add';
  const [adding, setAdding] = useState(quickAdd);
  const [title, setTitle] = useState('');
  const [calendar, setCalendar] = useState<CalendarType>('solar');
  const [error, setError] = useState('');

  async function submit() {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setError('');
    if (await onAdd(trimmed, calendar)) {
      Keyboard.dismiss();
      if (quickAdd) onClose();
      else {
        setTitle('');
        setCalendar('solar');
        setAdding(false);
      }
    } else {
      setError(t('Không thể lưu sự kiện. Vui lòng thử lại.', 'Could not save the event. Try again.'));
    }
  }

  function cancelAdd() {
    if (quickAdd) onClose();
    else {
      setAdding(false);
      setError('');
    }
  }

  return (
    <CalendarDialog
      title={quickAdd ? t('Thêm sự kiện', 'Add event') : t(`Chi tiết ngày ${formatDate(date)}`, `Day details · ${formatDate(date)}`)}
      label={quickAdd ? t('Thêm sự kiện', 'Add event') : t('Chi tiết ngày', 'Day details')}
      subtitle={quickAdd ? `${formatDate(date)} · ${calendarLabel('solar', t)}` :
        `${formatDate(lunar)} · ${calendarLabel('lunar', t)}${lunar.leap ? t(' · Tháng nhuận', ' · Leap month') : ''}`}
      closeLabel={quickAdd ? t('Đóng thêm sự kiện', 'Close add event') : t('Đóng chi tiết ngày', 'Close day details')}
      busy={saving}
      onClose={onClose}
    >
      {!quickAdd && (
        <>
          <AlmanacRatingDetails almanac={almanac} />
          <DayEventList events={events} status={status} saving={saving} onRemove={onRemove} />
        </>
      )}
      {quickAdd && <DayEventStatus status={status} />}
      {status === 'ready' && !adding && (
        <ActionButton label={t('Thêm sự kiện', 'Add event')} icon="add" onPress={() => { setAdding(true); setError(''); }} />
      )}
      {adding && status === 'ready' && (
        <View style={[styles.form, !quickAdd && { borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 10 }]}>
          {!quickAdd && <Text accessibilityRole="header" style={[styles.eventTitle, { color: colors.text }]}>{t('Thêm sự kiện', 'Add event')}</Text>}
          <TextInput
            accessibilityLabel={t('Tên sự kiện', 'Event name')}
            placeholder={t('Tên sự kiện', 'Event name')}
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
          <View accessibilityLabel={t('Loại lịch', 'Calendar type')} role="radiogroup" style={styles.options}>
            {(['solar', 'lunar'] as const).map((option) => (
              <Pressable
                key={option}
                role="radio"
                accessibilityLabel={calendarLabel(option, t)}
                aria-checked={calendar === option}
                disabled={saving}
                onPress={() => setCalendar(option)}
                style={[
                  styles.option,
                  { backgroundColor: colors.events[option].background, borderColor: calendar === option ? colors.events[option].text : colors.events[option].border },
                ]}
              >
                <Text style={[styles.optionText, { color: colors.events[option].text }]}>
                  {calendar === option ? '✓ ' : ''}{calendarLabel(option, t)}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.confirm}>
            <ActionButton label={t('Hủy', 'Cancel')} disabled={saving} onPress={cancelAdd} />
            <ActionButton label={t('Lưu sự kiện', 'Save event')} primary disabled={saving || !title.trim()} onPress={() => { void submit(); }} />
          </View>
        </View>
      )}
      {error !== '' && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
      {!quickAdd && <AlmanacFacts date={date} almanac={almanac} lunar={lunar} />}
    </CalendarDialog>
  );
}

type EventStatus = 'loading' | 'ready' | 'unavailable';

function DayEventStatus({ status }: { status: EventStatus }) {
  const { colors, t } = useAppTheme();
  return (
    <>
      {status === 'loading' && <Text style={{ color: colors.muted }}>{t('Đang tải sự kiện…', 'Loading events…')}</Text>}
      {status === 'unavailable' && (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Không thể đọc sự kiện đã lưu trên thiết bị.', 'Could not read events stored on this device.')}</Text>
      )}
    </>
  );
}

export function DayEventList({ events, status, saving, onRemove, action }: {
  events: readonly CalendarEvent[];
  status: EventStatus;
  saving: boolean;
  onRemove: (id: string) => Promise<boolean>;
  action?: ReactNode;
}) {
  const { colors, t } = useAppTheme();
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function remove(id: string) {
    setError('');
    if (await onRemove(id)) setRemoving(null);
    else setError(t('Không thể xóa sự kiện. Vui lòng thử lại.', 'Could not delete the event. Try again.'));
  }

  return (
    <>
      <View style={styles.eventHeader}>
        <Text accessibilityRole="header" style={[styles.eventTitle, { color: colors.text }]}>{t('Sự kiện', 'Events')}</Text>
        {action}
      </View>
      {events.length === 0 && status !== 'loading' && (
        <Text style={[styles.subtitle, { color: colors.muted }]}>{t('Ngày này chưa có sự kiện.', 'No events on this date.')}</Text>
      )}
      {events.map((event) => (
        <View key={event.id} style={[styles.eventRow, { borderColor: colors.border, backgroundColor: colors.field }]}>
          <View style={styles.eventText}>
            <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>
            <EventChip title={calendarLabel(event.calendar, t)} calendar={event.calendar} />
          </View>
          {event.personal && removing !== event.id && (
            <IconButton icon="trash-outline" label={t(`Xóa ${event.title}`, `Delete ${event.title}`)} disabled={saving}
              onPress={() => { setRemoving(event.id); setError(''); }} />
          )}
          {removing === event.id && (
            <View style={styles.confirm}>
              <ActionButton label={t('Hủy', 'Cancel')} disabled={saving} onPress={() => { setRemoving(null); setError(''); }} />
              <ActionButton label={t('Xóa sự kiện', 'Delete event')} primary disabled={saving} onPress={() => { void remove(event.id); }} />
            </View>
          )}
        </View>
      ))}
      <DayEventStatus status={status} />
      {error !== '' && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  eventHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  subtitle: { fontSize: 13 },
  eventRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: radius.control, padding: 9 },
  eventText: { flex: 1, gap: 5 },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  form: { gap: 8 },
  input: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderRadius: radius.control, fontSize: 16 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, paddingHorizontal: 8, paddingVertical: 8, minHeight: 44, borderWidth: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 13, fontWeight: '700' },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', width: '100%', gap: 6 },
});
