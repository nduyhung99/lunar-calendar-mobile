/// <reference types="node" />

import { equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { contrastRatio, customPalette, normalizeHex } from '../src/ui/theme-colors.ts';

test('custom color input accepts standard HEX lengths and rejects other formats', () => {
  equal(normalizeHex('  #1aF '), '#11AAFF');
  equal(normalizeHex('5268d8'), '#5268D8');
  equal(normalizeHex('#12345678'), null);
  equal(normalizeHex('tomato'), null);
});

test('custom palettes keep text readable for light, dark and saturated colors', () => {
  for (const hex of ['#FFFFFF', '#000000', '#FFFF00', '#00FF00', '#EC4899', '#2255FF', '#331166']) {
    const palette = customPalette(hex);
    ok(contrastRatio(palette.main, palette.soft) >= 4.5, hex);
    ok(contrastRatio(palette.dark, palette.darkSoft) >= 4.5, hex);
    ok(contrastRatio(palette.dark, '#222C40') >= 4.5, hex);
    ok(contrastRatio('#FFFFFF', palette.first) >= 4.5, hex);
    ok(contrastRatio('#FFFFFF', palette.last) >= 4.5, hex);
    ok(contrastRatio('#FFFFFF', palette.solid) >= 4.5, hex);
  }
});
