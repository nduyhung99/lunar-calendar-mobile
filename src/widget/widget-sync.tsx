import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useBackdrops } from '../backdrop/provider';
import { activeBackdrop } from '../backdrop/scopes';
import { useAppTheme } from '../ui/theme';
import { widgetAppearance } from './appearance';
import { syncHomeWidget } from './platform';

export function WidgetSync() {
  const { loaded, widget, colors, language } = useAppTheme();
  const { backdrops, loaded: photosLoaded } = useBackdrops();
  const { calendarWide, calendarCompact } = backdrops;
  const [gradientStart, gradientEnd] = colors.gradient;
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    if (!loaded || !photosLoaded || Platform.OS === 'web') return;
    let active = true;
    const gradient = [gradientStart, gradientEnd] as const;
    const appearances = {
      calendarWide: widgetAppearance(widget.calendarWide, gradient, language, activeBackdrop(calendarWide)),
      calendarCompact: widgetAppearance(widget.calendarCompact, gradient, language, activeBackdrop(calendarCompact)),
    };
    function sync() {
      pending.current = pending.current.then(async () => {
        if (active) await syncHomeWidget(appearances);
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
  }, [loaded, photosLoaded, widget, calendarWide, calendarCompact, gradientStart, gradientEnd, language]);
  return null;
}
