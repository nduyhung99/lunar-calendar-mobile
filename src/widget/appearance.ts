import { coloredSurfaces, customPalette, normalizeHex } from '../ui/theme-colors.ts';
import type { Language } from '../ui/language';

export const widgetBackgrounds = ['theme', 'black', 'white', 'transparent'] as const;
export type WidgetBackground = (typeof widgetBackgrounds)[number];
export type WidgetPreferences = {
  text: 'black' | 'white';
  background: WidgetBackground;
  themeHex: string | null;
};

export const defaultWidgetPreferences: WidgetPreferences = { text: 'white', background: 'theme', themeHex: null };

export function restoreWidgetPreferences(value: unknown): WidgetPreferences {
  const saved = value as Partial<WidgetPreferences> | null;
  return {
    text: saved?.text === 'black' ? 'black' : 'white',
    background: widgetBackgrounds.find((background) => background === saved?.background) ?? 'theme',
    themeHex: typeof saved?.themeHex === 'string' ? normalizeHex(saved.themeHex) : null,
  };
}

export type WidgetAppearance = {
  textColor: string;
  backgroundStart: string;
  backgroundEnd: string;
  language: Language;
  decorated: boolean;
};

export function widgetAppearance(
  settings: WidgetPreferences, appGradient: readonly [string, string], language: Language,
): WidgetAppearance {
  const { background, themeHex } = settings;
  const pair = background === 'theme'
    ? themeHex ? coloredSurfaces(customPalette(themeHex), themeHex).gradient : appGradient
    : background === 'transparent' ? ['#00000000', '#00000000']
      : background === 'black' ? ['#000000', '#000000'] : ['#FFFFFF', '#FFFFFF'];
  return { textColor: settings.text === 'black' ? '#000000' : '#FFFFFF', backgroundStart: pair[0], backgroundEnd: pair[1], language, decorated: background === 'theme' };
}
