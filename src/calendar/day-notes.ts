import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type CalendarType, type DayNote } from './events';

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

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(parsed) || !parsed.every(isDayNote)) throw new Error('Invalid day notes');
        if (active) {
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

  async function save(next: DayNote[]) {
    if (status !== 'ready' || writing.current) return false;
    writing.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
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
    add: (dateKey: string, title: string, calendar: CalendarType) => save([
      ...notes,
      { id: `note-${Date.now()}-${Math.random().toString(36).slice(2)}`, dateKey, title, calendar, personal: true },
    ]),
    remove: (id: string) => save(notes.filter((note) => note.id !== id)),
  };
}
