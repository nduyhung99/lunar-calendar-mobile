import { normalizeHex } from './theme-colors.ts';

export const MAX_SAVED_COLORS = 4;
export const COLOR_NAME_LIMIT = 32;
export type SavedColor = { name: string; hex: string };

export function addSavedColor(colors: readonly SavedColor[], entry: SavedColor): SavedColor[] | null {
  const name = entry.name.trim();
  const hex = normalizeHex(entry.hex);
  if (colors.length >= MAX_SAVED_COLORS || !hex || !name || name.length > COLOR_NAME_LIMIT
      || colors.some((color) => color.name.toLowerCase() === name.toLowerCase())) return null;
  return [...colors, { name, hex }];
}

export function restoreSavedColors(value: unknown): SavedColor[] {
  if (!Array.isArray(value)) return [];
  let colors: SavedColor[] = [];
  for (const entry of value) {
    if (colors.length === MAX_SAVED_COLORS) break;
    if (!entry || typeof entry.name !== 'string' || typeof entry.hex !== 'string') continue;
    colors = addSavedColor(colors, { name: entry.name, hex: entry.hex }) ?? colors;
  }
  return colors;
}
