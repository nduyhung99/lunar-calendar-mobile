import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Language } from '../ui/language';
import { matchesOccurrence, parseEventDate } from './event-schedule';
import { EVENT_TITLE_LIMIT, type DayNote, type EventInput } from './events';
import { holidayReminderEvents, type HolidayReminders } from './holiday-reminders';
import { formatDate, type LunarDate, type SolarDate } from './lunar';
import { enableEventNotifications, supportsEventNotifications, syncEventNotifications, type ReminderStatus } from './reminders';

import { DAY_NOTES_KEY, onDataRestored, withDataStorage } from '../backup/storage';
import { readStoredEvents } from './stored-events';
import { useAppTheme } from '../ui/theme';

function useDayNoteStore(language: Language, holidayReminders: HolidayReminders | undefined, preferencesLoaded: boolean) {
  const [notes, setNotes] = useState<DayNote[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [saving, setSaving] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>('idle');
  const writing = useRef(false);
  const latestNotes = useRef<DayNote[]>([]);
  const reminderQueue = useRef(Promise.resolve());
  const holidays = useMemo(() => holidayReminderEvents(holidayReminders, language), [holidayReminders, language]);

  useEffect(() => {
    let active = true;
    function apply(raw: string | null) {
      const restored = readStoredEvents(raw);
      latestNotes.current = restored;
      setNotes(restored);
      setStatus('ready');
    }
    const unsubscribe = onDataRestored((values) => {
      if (supportsEventNotifications) setReminderStatus('syncing');
      apply(values.get(DAY_NOTES_KEY) ?? null);
    });
    void withDataStorage(async () => {
      const raw = await AsyncStorage.getItem(DAY_NOTES_KEY);
      if (active) apply(raw);
    }).catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supportsEventNotifications || status !== 'ready' || !preferencesLoaded) return;
    let active = true;
    function refresh() {
      reminderQueue.current = reminderQueue.current.then(async () => {
        if (!active) return;
        try {
          const result = await syncEventNotifications([...latestNotes.current, ...holidays], language);
          if (active) setReminderStatus(result);
        } catch (error) {
          console.warn('Could not update event reminders', error);
          if (active) setReminderStatus('unavailable');
        }
      });
    }
    refresh();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [status, notes, language, holidays, preferencesLoaded]);

  const notesFor = useMemo(() => {
    const dated = new Map<string, DayNote[]>();
    const recurring: { note: DayNote; anchor: SolarDate }[] = [];
    for (const note of notes) {
      const anchor = parseEventDate(note.dateKey);
      if (anchor && note.schedule && note.schedule.frequency !== 'once') {
        recurring.push({ note, anchor });
      } else {
        const day = dated.get(note.dateKey);
        if (day) day.push(note);
        else dated.set(note.dateKey, [note]);
      }
    }
    return (date: SolarDate, lunar: LunarDate) => [
      ...(dated.get(formatDate(date)) ?? []),
      ...recurring.filter(({ note, anchor }) => note.schedule && matchesOccurrence(anchor, note.calendar, note.schedule, date, lunar))
        .map(({ note }) => note),
    ];
  }, [notes]);

  async function grantReminders(openSettings: boolean) {
    try {
      await enableEventNotifications(openSettings, language);
      reminderQueue.current = reminderQueue.current.then(async () => {
        try {
          if (preferencesLoaded && status === 'ready') {
            setReminderStatus(await syncEventNotifications([...latestNotes.current, ...holidays], language));
          }
        } catch (error) {
          console.warn('Could not update event reminders', error);
          setReminderStatus('unavailable');
        }
      });
    } catch (error) {
      console.warn('Could not enable event notifications', error);
      setReminderStatus('unavailable');
    }
  }

  async function save(change: (current: DayNote[]) => DayNote[] | null, reminder?: EventInput['schedule']) {
    if (status !== 'ready' || writing.current) return false;
    writing.current = true;
    setSaving(true);
    try {
      const saved = await withDataStorage(async () => {
        const next = change(latestNotes.current);
        if (!next) return false;
        await AsyncStorage.setItem(DAY_NOTES_KEY, JSON.stringify(next));
        latestNotes.current = next;
        setNotes(next);
        return true;
      });
      if (!saved) return false;
      if (reminder?.reminder && supportsEventNotifications && reminderStatus !== 'ready') await grantReminders(false);
      return true;
    } catch {
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return {
    status,
    saving,
    reminderStatus,
    enableReminders: () => grantReminders(true),
    notesFor,
    add: (dateKey: string, input: EventInput) => save((current) => {
      const now = new Date();
      const timestamp = now.toISOString();
      return [...current, {
        id: `note-${now.getTime()}-${Math.random().toString(36).slice(2)}`, dateKey, ...input, personal: true,
        createdAt: timestamp, updatedAt: timestamp,
      }];
    }, input.schedule),
    edit: (id: string, input: EventInput) => save((current) => {
      const name = input.title.trim();
      if (!name || name.length > EVENT_TITLE_LIMIT) return null;
      const index = current.findIndex((note) => note.id === id && note.personal);
      if (index < 0) return null;
      const original = current[index];
      if (original.title === name && original.calendar === input.calendar
        && JSON.stringify(original.schedule) === JSON.stringify(input.schedule)) return current;
      const next = current.slice();
      next[index] = { ...original, ...input, title: name, shortTitle: undefined, updatedAt: new Date().toISOString() };
      return next;
    }, input.schedule),
    remove: (id: string) => save((current) => current.filter((note) => note.id !== id)),
  };
}


const DayNotesContext = createContext<ReturnType<typeof useDayNoteStore> | null>(null);

export function DayNotesProvider({ children }: { children: ReactNode }) {
  const { language, holidayReminders, loaded } = useAppTheme();
  return <DayNotesContext.Provider value={useDayNoteStore(language, holidayReminders, loaded)}>{children}</DayNotesContext.Provider>;
}

export function useDayNotes() {
  const notes = useContext(DayNotesContext);
  if (!notes) throw new Error('DayNotesProvider is required');
  return notes;
}
