import { backdropLayerOpacity, type ActiveBackdrop } from '../backdrop/scopes.ts';
import { coloredSurfaces, customPalette, normalizeHex } from '../ui/theme-colors.ts';
import type { Language } from '../ui/language';

export const widgetBackgrounds = ['theme', 'black', 'white'] as const;
export type WidgetBackground = (typeof widgetBackgrounds)[number];
export const widgetAdjustments = {
  transparency: { min: 0, max: 100 },
  fontSize: { min: 75, max: 120 },
  frameSize: { min: 80, max: 100 },
  contentSize: { min: 65, max: 100 },
} as const;
export type WidgetAdjustment = keyof typeof widgetAdjustments;
type WidgetAdjustments = Record<WidgetAdjustment, number>;

export type WidgetPreferences = WidgetAdjustments & {
  text: 'black' | 'white';
  background: WidgetBackground;
  themeHex: string | null;
};

export const defaultWidgetPreferences: WidgetPreferences = {
  text: 'white', background: 'theme', themeHex: null, transparency: 0, fontSize: 100, frameSize: 100, contentSize: 100,
};

function restoreAdjustment(key: WidgetAdjustment, value: unknown) {
  const { min, max } = widgetAdjustments[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : defaultWidgetPreferences[key];
}

export function restoreWidgetPreferences(value: unknown): WidgetPreferences {
  const saved = value as (Omit<Partial<WidgetPreferences>, 'background'> & { background?: unknown }) | null;
  return {
    text: saved?.text === 'black' ? 'black' : 'white',
    background: widgetBackgrounds.find((background) => background === saved?.background) ?? 'theme',
    themeHex: typeof saved?.themeHex === 'string' ? normalizeHex(saved.themeHex) : null,
    transparency: saved?.background === 'transparent' ? 100 : restoreAdjustment('transparency', saved?.transparency),
    fontSize: restoreAdjustment('fontSize', saved?.fontSize),
    frameSize: restoreAdjustment('frameSize', saved?.frameSize),
    contentSize: restoreAdjustment('contentSize', saved?.contentSize),
  };
}

export type WidgetAppearance = WidgetAdjustments & {
  textColor: string;
  backgroundStart: string;
  backgroundEnd: string;
  language: Language;
  decorated: boolean;
  photoUri?: string;
  photoOverlayOpacity?: number;
};

export function widgetAppearance(
  settings: WidgetPreferences, appGradient: readonly [string, string], language: Language, photo: ActiveBackdrop | null = null,
): WidgetAppearance {
  const { background, themeHex, transparency, fontSize, frameSize, contentSize } = settings;
  const themed = background === 'theme';
  const pair = themed
    ? themeHex ? coloredSurfaces(customPalette(themeHex), themeHex).gradient : appGradient
    : background === 'black' ? ['#000000', '#000000'] : ['#FFFFFF', '#FFFFFF'];
  return {
    textColor: settings.text === 'black' ? '#000000' : '#FFFFFF',
    backgroundStart: pair[0], backgroundEnd: pair[1], language, decorated: themed && !photo?.primary,
    ...(photo ? { photoUri: photo.uri, photoOverlayOpacity: photo.primary ? 0 : backdropLayerOpacity } : {}),
    transparency, fontSize, frameSize, contentSize,
  };
}


export function widgetContentLayout({ fontSize, frameSize, contentSize }: Pick<WidgetAdjustments, 'fontSize' | 'frameSize' | 'contentSize'>) {
  return {
    contentScale: (frameSize / 100) * (contentSize / 100),
    spacingScale: Math.min(1, fontSize / 100),
    stackLunar: contentSize < 90 || frameSize < 90,
  };
}
