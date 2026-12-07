import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useBackdrops } from '../backdrop/provider';
import { useDayNotes } from '../calendar/day-notes';
import { todayInVietnam } from '../calendar/lunar';
import { widgetAgenda } from './agenda';
import { activeBackdrop } from '../backdrop/scopes';
import { useAppTheme } from '../ui/theme';
import { widgetAppearance, type CalendarWidgetAppearances } from './appearance';
import { calendarWidgetIds } from './variants';
import { syncHomeWidget } from './platform';

export function WidgetSync() {
  const { loaded, widget, colors, language, agendaSelection, agendaCalendarStyle } = useAppTheme();
  const { status, notesFor } = useDayNotes();
  const { backdrops, loaded: photosLoaded } = useBackdrops();
  const [gradientStart, gradientEnd] = colors.gradient;
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    if (!loaded || !photosLoaded || Platform.OS === 'web') return;
    let active = true;
    const gradient = [gradientStart, gradientEnd] as const;
    const appearances = Object.fromEntries(calendarWidgetIds.map((id) => [
      id, widgetAppearance(widget[id], gradient, language, activeBackdrop(backdrops[id])),
    ])) as CalendarWidgetAppearances;
    appearances.agenda.agendaColorLabels = agendaCalendarStyle === 'color';
    function sync() {
      pending.current = pending.current.then(async () => {
        if (active) {
          const agenda = status === 'ready' ? widgetAgenda(todayInVietnam(), language, notesFor, agendaSelection) : undefined;
          await syncHomeWidget(appearances, agenda);
        }
      }).catch((error: unknown) => {
        console.warn('Could not refresh the home screen widgets', error);
      });
    }
    sync();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') sync(); });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [loaded, photosLoaded, widget, backdrops, gradientStart, gradientEnd, language, status, notesFor, agendaSelection, agendaCalendarStyle]);
  return null;
}
