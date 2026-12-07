import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { countdownDetails, type CountdownPin } from '../calendar/countdown';
import { parseEventDate } from '../calendar/event-schedule';
import { EVENT_TITLE_LIMIT, type CalendarType, type DayNote } from '../calendar/events';
import { formatDate, isSupportedSolar, lunarToSolar, solarToLunar, type LunarDate, type SolarDate } from '../calendar/lunar';
import type { AgendaOccurrence } from '../widget/agenda';
import { CalendarDialog } from './calendar-dialog';
import { DateFields, dateValues } from './date-picker';
import { calendarLabel } from './language';
import { ActionButton, IconButton, Surface } from './primitives';
import { radius } from './shape';
import { useAppTheme } from './theme';
import { UpcomingEvents } from './upcoming-events';

type NotesFor = (date: SolarDate, lunar: LunarDate) => readonly DayNote[];
type NotesStatus = 'loading' | 'ready' | 'unavailable';

export function CountdownCard({ pin, today, status, notesFor, onOpen, onEdit }: {
  pin: CountdownPin; today: SolarDate; status: NotesStatus; notesFor: NotesFor;
  onOpen: (date: SolarDate) => void; onEdit: () => void;
}) {
  const { colors, t, language } = useAppTheme();
  const details = countdownDetails(pin, today, language, notesFor);
  const edit = t('Chỉnh ngày đếm ngược', 'Edit countdown');
  if (!details) return (
    <Surface style={styles.card}>
      <Text style={[styles.caption, styles.fill, { color: colors.muted }]}>
        {status === 'loading' ? t('Đang tải ngày đếm ngược…', 'Loading countdown…')
          : status === 'unavailable' ? t('Chưa đọc được sự kiện đã ghim.', 'Could not load the pinned event.')
            : t('Sự kiện đã ghim không còn vào ngày này.', 'The pinned event no longer occurs on this date.')}
      </Text>
      <IconButton icon="create-outline" label={edit} onPress={onEdit} />
    </Surface>
  );
  const { days, title, date, dateText, lunar } = details;
  const distance = Math.abs(days);
  const englishDays = distance === 1 ? '1 day' : `${distance} days`;
  const label = days > 0 ? t(`Còn ${distance} ngày`, `In ${englishDays}`)
    : days < 0 ? t(`Đã qua ${distance} ngày`, `${englishDays} ago`) : t('Hôm nay', 'Today');
  const dates = lunar ? `${formatDate(lunar)} ${lunar.leap ? t('nhuận ', 'leap ') : ''}${t('âm', 'lunar')} · ${dateText}` : dateText;

  return (
    <Surface style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} · ${title} · ${dates}`} onPress={() => onOpen(date)} style={styles.open}>
        <Ionicons aria-hidden name="hourglass-outline" size={17} color={colors.accent} />
        <View style={styles.fill}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            <Text style={{ color: colors.accent }}>{label}</Text> · {title}
          </Text>
          <Text style={[styles.caption, { color: colors.muted }]}>{dates}</Text>
        </View>
      </Pressable>
      <IconButton icon="create-outline" label={edit} onPress={onEdit} />
    </Surface>
  );
}

export function CountdownEditor({ pin, selected, today, status, notesFor, onSave, onClose }: {
  pin?: CountdownPin; selected: SolarDate; today: SolarDate; status: NotesStatus; notesFor: NotesFor;
  onSave: (next?: CountdownPin) => void; onClose: () => void;
}) {
  const { colors, t } = useAppTheme();
  const initialDate = pin?.kind === 'date' ? parseEventDate(pin.date) ?? selected : selected;
  const initialCalendar = pin?.kind === 'date' ? pin.calendar : 'solar';
  const initialLunar = solarToLunar(initialDate);
  const [calendar, setCalendar] = useState<CalendarType>(initialCalendar);
  const [leap, setLeap] = useState(initialCalendar === 'lunar' && initialLunar?.leap === true);
  const [values, setValues] = useState(() => dateValues(initialCalendar === 'lunar' ? initialLunar ?? initialDate : initialDate));
  const [title, setTitle] = useState(pin?.kind === 'date' ? pin.title : '');
  const [invalid, setInvalid] = useState(false);
  const [searching, setSearching] = useState(false);
  const [events, setEvents] = useState<AgendaOccurrence[]>(pin?.kind === 'event' ? [pin.occurrence] : []);

  function readDate() {
    const date = { day: Number(values.day), month: Number(values.month), year: Number(values.year) };
    return calendar === 'lunar' ? lunarToSolar({ ...date, leap }) : isSupportedSolar(date) ? date : null;
  }

  function changeCalendar(next: CalendarType) {
    if (next === calendar) return;
    const date = readDate() ?? initialDate;
    const lunar = solarToLunar(date);
    setCalendar(next);
    setValues(dateValues(next === 'lunar' ? lunar ?? date : date));
    setLeap(next === 'lunar' && lunar?.leap === true);
    setInvalid(false);
  }

  function saveDate() {
    const date = readDate();
    if (!date) {
      setInvalid(true);
      return;
    }
    if (!title.trim()) return;
    Keyboard.dismiss();
    onSave({ kind: 'date', date: formatDate(date), title: title.trim(), calendar });
  }

  if (searching) return (
    <UpcomingEvents visible today={today} status={status} notesFor={notesFor} onClose={() => setSearching(false)}
      picker={{ title: t('Chọn sự kiện để đếm ngược', 'Choose a countdown event'), single: true,
        selected: events, onChange: setEvents, onSave: () => {
          const occurrence = events[0];
          if (occurrence) onSave({ kind: 'event', occurrence });
        } }} />
  );

  return (
    <CalendarDialog title={t('Đếm ngược', 'Countdown')} onClose={onClose} closeLabel={t('Đóng đếm ngược', 'Close countdown')}>
      <ActionButton icon="list-outline" label={t('Chọn sự kiện sắp tới', 'Choose an upcoming event')}
        onPress={() => {
          Keyboard.dismiss();
          setEvents(pin?.kind === 'event' ? [pin.occurrence] : []);
          setSearching(true);
        }} />
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Ghim một ngày', 'Pin a date')}</Text>
      <TextInput value={title} onChangeText={setTitle} accessibilityLabel={t('Tên ngày quan trọng', 'Name of important date')}
        placeholder={t('Tên ngày quan trọng', 'Name of important date')} placeholderTextColor={colors.muted}
        maxLength={EVENT_TITLE_LIMIT} style={[styles.input, { backgroundColor: colors.field, color: colors.text, borderColor: colors.border }]} />
      <View role="radiogroup" accessibilityLabel={t('Loại lịch đếm ngược', 'Countdown calendar')} style={styles.options}>
        {(['solar', 'lunar'] as const).map((option) => {
          const checked = option === calendar;
          const palette = colors.events[option];
          return (
            <Pressable key={option} role="radio" accessibilityLabel={calendarLabel(option, t)}
              aria-checked={checked} onPress={() => changeCalendar(option)}
              style={[styles.option, { borderColor: checked ? palette.text : palette.border, backgroundColor: palette.background }]}>
              <Text style={[styles.title, { color: palette.text }]}>{checked ? '✓ ' : ''}{calendarLabel(option, t)}</Text>
            </Pressable>
          );
        })}
      </View>
      {calendar === 'lunar' && (
        <View style={styles.options}>
          <Text style={[styles.fill, { color: colors.text }]}>{t('Tháng nhuận', 'Leap month')}</Text>
          <Switch accessibilityLabel={t('Tháng nhuận', 'Leap month')} value={leap}
            onValueChange={(value) => { setLeap(value); setInvalid(false); }} />
        </View>
      )}
      <DateFields key={calendar} values={values} fallback={calendar === 'lunar' ? initialLunar ?? initialDate : initialDate}
        lunar={calendar === 'lunar'} leap={leap} onChange={(value) => { setValues(value); setInvalid(false); }} onSubmit={saveDate} />
      {invalid && <Text accessibilityRole="alert" style={{ color: colors.error }}>
        {t('Ngày đã nhập không hợp lệ. Hãy kiểm tra cả tháng nhuận.', 'This date is invalid. Check the date and leap-month setting.')}
      </Text>}
      <ActionButton primary icon="pin-outline" label={t('Ghim ngày', 'Pin date')} disabled={!title.trim()} onPress={saveDate} />
      {pin && <ActionButton icon="close-outline" label={t('Bỏ ghim', 'Unpin')} onPress={() => onSave()} />}
    </CalendarDialog>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 3, paddingVertical: 2, gap: 5 },
  open: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  title: { fontSize: 14, fontWeight: '700' },
  caption: { fontSize: 12, marginTop: 2 },
  input: { minHeight: 44, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 9, fontSize: 16 },
  options: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  option: { flex: 1, minHeight: 42, borderWidth: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', padding: 5 },
});
