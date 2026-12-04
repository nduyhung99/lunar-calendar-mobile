import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useAppTheme } from '../ui/theme';
import { widgetAppearance } from './appearance';
import { syncHomeWidget } from './platform';

export function WidgetSync() {
  const { loaded, widget, colors, language } = useAppTheme();
  const { textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameSize } = widgetAppearance(widget, colors.gradient, language);
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    if (!loaded || Platform.OS === 'web') return;
    let active = true;
    function sync() {
      pending.current = pending.current.then(async () => {
        if (active) await syncHomeWidget({ textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameSize, language });
      }).catch((error: unknown) => {
        console.warn('Could not refresh the home screen widget', error);
      });
    }
    sync();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') sync(); });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [loaded, textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameSize, language]);
  return null;
}
