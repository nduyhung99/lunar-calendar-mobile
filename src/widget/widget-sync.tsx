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
  const { photoUri, photoOverlayOpacity, textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameWidth, frameHeight, contentSize } = widgetAppearance(widget, colors.gradient, language, activeBackdrop(backdrops.widget));
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    if (!loaded || !photosLoaded || Platform.OS === 'web') return;
    let active = true;
    function sync() {
      pending.current = pending.current.then(async () => {
        if (active) await syncHomeWidget({ textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameWidth, frameHeight, contentSize, language, photoUri, photoOverlayOpacity });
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
  }, [loaded, photosLoaded, photoUri, photoOverlayOpacity, textColor, backgroundStart, backgroundEnd, decorated, transparency, fontSize, frameWidth, frameHeight, contentSize, language]);
  return null;
}
