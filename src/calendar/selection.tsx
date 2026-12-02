import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { MAX_YEAR, MIN_YEAR, isSupportedSolar, sameDate, todayInVietnam, type SolarDate } from './lunar';

type CalendarSelection = {
  selected: SolarDate;
  today: SolarDate;
  select: (date: SolarDate) => void;
};

const SelectionContext = createContext<CalendarSelection | null>(null);

export function CalendarSelectionProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(todayInVietnam);
  const [selected, setSelected] = useState(() => isSupportedSolar(today) ? today : {
    day: 1, month: 1, year: Math.min(MAX_YEAR, Math.max(MIN_YEAR, today.year)),
  });

  useEffect(() => {
    function refresh() {
      const current = todayInVietnam();
      setToday((prior) => sameDate(prior, current) ? prior : current);
    }
    const timer = setInterval(refresh, 30_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return <SelectionContext.Provider value={{ selected, today, select: setSelected }}>{children}</SelectionContext.Provider>;
}

export function useCalendarSelection() {
  const value = useContext(SelectionContext);
  if (!value) throw new Error('CalendarSelectionProvider is required');
  return value;
}
