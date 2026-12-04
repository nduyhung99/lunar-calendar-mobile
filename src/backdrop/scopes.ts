import { calendarWidgetIds } from '../widget/variants.ts';

export const backdropScopes = ['month', 'day', ...calendarWidgetIds] as const;
export type BackdropScope = (typeof backdropScopes)[number];
export const isWidgetBackdrop = (scope: BackdropScope) => scope !== 'month' && scope !== 'day';

export type BackdropOptions = { enabled: boolean; primary: boolean };
export type ActiveBackdrop = { uri: string; primary: boolean };
export type Backdrop = BackdropOptions & { uri: string | null };
export type BackdropAsset = { uri: string; width: number; height: number };
export type BackdropRecord = BackdropOptions & { photo: string | null };
export type BackdropChange = Partial<BackdropOptions> | { asset: BackdropAsset | null };

export const emptyBackdrop: Backdrop = { uri: null, enabled: false, primary: true };
export const backdropStorageKey = (scope: BackdropScope | 'widget') => `lunar-calendar.backdrop.${scope}.v1`;
export const backdropDirectory = 'calendar-backgrounds';
export const backdropLayerOpacity = 0.55;

export function activeBackdrop({ uri, enabled, primary }: Backdrop): ActiveBackdrop | null {
  return uri && enabled ? { uri, primary } : null;
}

export function restoreBackdrop(raw: string | null, legacyEnabled: boolean): BackdropRecord {
  if (!raw?.startsWith('{')) return { photo: raw, enabled: !!raw && legacyEnabled, primary: true };
  try {
    const value = JSON.parse(raw) as Partial<BackdropRecord>;
    const photo = typeof value.photo === 'string' ? value.photo : null;
    return { photo, enabled: !!photo && value.enabled === true, primary: value.primary !== false };
  } catch {
    return { photo: null, enabled: false, primary: true };
  }
}
