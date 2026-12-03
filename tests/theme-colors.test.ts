/// <reference types="node" />

import { equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { coloredSurfaces, contrastRatio, customPalette, hexToHsv, hsvToHex, normalizeHex } from '../src/ui/theme-colors.ts';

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

test('visual picker color coordinates round-trip with the HEX input', () => {
  for (const hex of ['#000000', '#FFFFFF', '#757575', '#FF0000', '#11AAFF', '#5B10A9', '#A3E635']) {
    equal(hsvToHex(hexToHsv(hex)), hex);
  }
  equal(hsvToHex({ hue: 360, saturation: 1, value: 1 }), '#FF0000');
});

test('bright accent samples appear directly on surfaces with readable ink', () => {
  for (const hex of ['#A3E635', '#38BDF8', '#FFFFFF', '#110099']) {
    const paint = coloredSurfaces(customPalette(hex), hex);
    if (hex !== '#110099') equal(paint.solid, hex);
    ok(contrastRatio(paint.ink, paint.solid) >= 4.5, hex);
    for (const stop of paint.gradient) ok(contrastRatio(paint.ink, stop) >= 4.5, hex);
  }
});
