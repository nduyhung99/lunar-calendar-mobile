import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EVENT_TITLE_LIMIT, type CalendarType, type DayNote } from './events';

const storageKey = 'lunar-calendar.day-notes.v1';
const noNotes: readonly DayNote[] = [];

function isDayNote(value: unknown): value is DayNote {
  if (!value || typeof value !== 'object') return false;
  const note = value as Partial<DayNote>;
  return typeof note.id === 'string' && typeof note.dateKey === 'string' && typeof note.title === 'string'
    && note.personal === true && (note.calendar === 'solar' || note.calendar === 'lunar');
}

export function useDayNotes() {
  const [notes, setNotes] = useState<DayNote[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const latestNotes = useRef<DayNote[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(parsed) || !parsed.every(isDayNote)) throw new Error('Invalid day notes');
        if (active) {
          latestNotes.current = parsed;
          setNotes(parsed);
          setStatus('ready');
        }
      } catch {
        if (active) setStatus('unavailable');
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const notesByDay = useMemo(() => {
    const index = new Map<string, DayNote[]>();
    for (const note of notes) {
      const day = index.get(note.dateKey);
      if (day) day.push(note);
      else index.set(note.dateKey, [note]);
    }
    return index;
  }, [notes]);

  async function save(change: (current: DayNote[]) => DayNote[] | null) {
    if (status !== 'ready' || writing.current) return false;
    const next = change(latestNotes.current);
    if (!next) return false;
    writing.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      latestNotes.current = next;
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
    notesFor: (dateKey: string) => notesByDay.get(dateKey) ?? noNotes,
    add: (dateKey: string, title: string, calendar: CalendarType) => save((current) => [
      ...current,
      { id: `note-${Date.now()}-${Math.random().toString(36).slice(2)}`, dateKey, title, calendar, personal: true },
    ]),
    edit: (id: string, title: string, calendar: CalendarType) => save((current) => {
      const name = title.trim();
      if (!name || name.length > EVENT_TITLE_LIMIT) return null;
      const index = current.findIndex((note) => note.id === id && note.personal);
      if (index < 0) return null;
      const next = current.slice();
      next[index] = { ...next[index], title: name, calendar, shortTitle: undefined };
      return next;
    }),
    remove: (id: string) => save((current) => current.filter((note) => note.id !== id)),
  };
}
