import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Language } from '../ui/language';
import { matchesOccurrence, parseEventDate, restoreEventSchedule } from './event-schedule';
import { EVENT_TITLE_LIMIT, type DayNote, type EventInput } from './events';
import { formatDate, type LunarDate, type SolarDate } from './lunar';
import { enableEventNotifications, supportsEventNotifications, syncEventNotifications, type ReminderStatus } from './reminders';

const storageKey = 'lunar-calendar.day-notes.v1';

function isDayNote(value: unknown): value is DayNote {
  if (!value || typeof value !== 'object') return false;
  const note = value as Partial<DayNote>;
  return typeof note.id === 'string' && typeof note.dateKey === 'string' && typeof note.title === 'string'
    && note.personal === true && (note.calendar === 'solar' || note.calendar === 'lunar');
}

export function useDayNotes(language: Language) {
  const [notes, setNotes] = useState<DayNote[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [saving, setSaving] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>('idle');
  const writing = useRef(false);
  const latestNotes = useRef<DayNote[]>([]);
  const reminderQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(parsed) || !parsed.every(isDayNote)) throw new Error('Invalid day notes');
        if (active) {
          const restored = parsed.map((note) => ({ ...note, schedule: restoreEventSchedule(note.schedule) }));
          latestNotes.current = restored;
          setNotes(restored);
          setStatus('ready');
        }
      } catch {
        if (active) setStatus('unavailable');
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!supportsEventNotifications || status !== 'ready') return;
    let active = true;
    function refresh() {
      reminderQueue.current = reminderQueue.current.then(async () => {
        if (!active) return;
        try {
          const result = await syncEventNotifications(latestNotes.current, language);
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
  }, [status, notes, language]);

  const { dated, recurring } = useMemo(() => {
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
    return { dated, recurring };
  }, [notes]);

  async function grantReminders(openSettings: boolean) {
    try {
      await enableEventNotifications(openSettings, language);
      if (!openSettings) return;
      reminderQueue.current = reminderQueue.current.then(async () => {
        try {
          setReminderStatus(await syncEventNotifications(latestNotes.current, language));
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
    const next = change(latestNotes.current);
    if (!next) return false;
    writing.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      latestNotes.current = next;
      if (reminder?.reminder && supportsEventNotifications && reminderStatus !== 'ready') await grantReminders(false);
      setNotes(next);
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
    notesFor: (date: SolarDate, lunar: LunarDate) => [
      ...(dated.get(formatDate(date)) ?? []),
      ...recurring.filter(({ note, anchor }) => note.schedule && matchesOccurrence(anchor, note.calendar, note.schedule, date, lunar))
        .map(({ note }) => note),
    ],
    add: (dateKey: string, input: EventInput) => save((current) => [
      ...current,
      { id: `note-${Date.now()}-${Math.random().toString(36).slice(2)}`, dateKey, ...input, personal: true },
    ], input.schedule),
    edit: (id: string, input: EventInput) => save((current) => {
      const name = input.title.trim();
      if (!name || name.length > EVENT_TITLE_LIMIT) return null;
      const index = current.findIndex((note) => note.id === id && note.personal);
      if (index < 0) return null;
      const next = current.slice();
      next[index] = { ...next[index], ...input, title: name, shortTitle: undefined };
      return next;
    }, input.schedule),
    remove: (id: string) => save((current) => current.filter((note) => note.id !== id)),
  };
}
