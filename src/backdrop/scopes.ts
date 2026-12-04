export const backdropScopes = ['month', 'day', 'widget'] as const;
export type BackdropScope = (typeof backdropScopes)[number];

export const backdropStorageKey = (scope: BackdropScope) => `lunar-calendar.backdrop.${scope}.v1`;
export const backdropDirectory = 'calendar-backgrounds';
