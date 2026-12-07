import { backdropLayerOpacity, type ActiveBackdrop } from '../backdrop/scopes.ts';
import { coloredSurfaces, customPalette, normalizeHex } from '../ui/theme-colors.ts';
import type { Language } from '../ui/language';
import { calendarWidgetIds, type CalendarWidget } from './variants.ts';

export const widgetBackgrounds = ['theme', 'black', 'white'] as const;
export type WidgetBackground = (typeof widgetBackgrounds)[number];
export const widgetAdjustments = {
  transparency: { min: 0, max: 100 },
  fontSize: { min: 75, max: 120 },
  frameWidth: { min: 60, max: 100 },
  frameHeight: { min: 60, max: 100 },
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
  text: 'white', background: 'theme', themeHex: null, transparency: 0, fontSize: 100,
  frameWidth: 100, frameHeight: 100, contentSize: 100,
};

function restoreAdjustment(key: WidgetAdjustment, value: unknown) {
  const { min, max } = widgetAdjustments[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : defaultWidgetPreferences[key];
}

export function restoreWidgetPreferences(value: unknown): WidgetPreferences {
  const saved = value as (Omit<Partial<WidgetPreferences>, 'background'> & { background?: unknown; frameSize?: unknown }) | null;
  const legacyFrameSize = typeof saved?.frameSize === 'number' && Number.isFinite(saved.frameSize)
    ? Math.max(80, saved.frameSize)
    : undefined;
  return {
    text: saved?.text === 'black' ? 'black' : 'white',
    background: widgetBackgrounds.find((background) => background === saved?.background) ?? 'theme',
    themeHex: typeof saved?.themeHex === 'string' ? normalizeHex(saved.themeHex) : null,
    transparency: saved?.background === 'transparent' ? 100 : restoreAdjustment('transparency', saved?.transparency),
    fontSize: restoreAdjustment('fontSize', saved?.fontSize),
    frameWidth: restoreAdjustment('frameWidth', saved?.frameWidth ?? legacyFrameSize),
    frameHeight: restoreAdjustment('frameHeight', saved?.frameHeight ?? legacyFrameSize),
    contentSize: restoreAdjustment('contentSize', saved?.contentSize),
  };
}

export function restoreCalendarWidgets(value: unknown): Record<CalendarWidget, WidgetPreferences> {
  const saved = value as Partial<Record<CalendarWidget, unknown>> | null;
  return Object.fromEntries(calendarWidgetIds.map((id) => {
    const legacy = id === 'calendarWide' || id === 'calendarCompact' ? value : null;
    return [id, restoreWidgetPreferences(saved?.[id] ?? legacy)];
  })) as Record<CalendarWidget, WidgetPreferences>;
}

export type WidgetAppearance = WidgetAdjustments & {
  textColor: string;
  backgroundStart: string;
  backgroundEnd: string;
  language: Language;
  decorated: boolean;
  photoUri?: string;
  photoOverlayOpacity?: number;
  agendaColorLabels?: boolean;
};

export type CalendarWidgetAppearances = Record<CalendarWidget, WidgetAppearance>;

export function widgetAppearance(
  settings: WidgetPreferences, appGradient: readonly [string, string], language: Language, photo: ActiveBackdrop | null = null,
): WidgetAppearance {
  const { background, themeHex, transparency, fontSize, frameWidth, frameHeight, contentSize } = settings;
  const themed = background === 'theme';
  const pair = themed
    ? themeHex ? coloredSurfaces(customPalette(themeHex), themeHex).gradient : appGradient
    : background === 'black' ? ['#000000', '#000000'] : ['#FFFFFF', '#FFFFFF'];
  return {
    textColor: settings.text === 'black' ? '#000000' : '#FFFFFF',
    backgroundStart: pair[0], backgroundEnd: pair[1], language, decorated: themed && !photo?.primary,
    ...(photo ? { photoUri: photo.uri, photoOverlayOpacity: photo.primary ? 0 : backdropLayerOpacity } : {}),
    transparency, fontSize, frameWidth, frameHeight, contentSize,
  };
}


export function widgetContentLayout({ fontSize, contentSize }: Pick<WidgetAdjustments, 'fontSize' | 'contentSize'>) {
  return {
    contentScale: contentSize / 100,
    spacingScale: Math.min(1, fontSize / 100),
    stackLunar: contentSize < 90,
  };
}
