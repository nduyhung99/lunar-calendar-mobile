/// <reference types="node" />

import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { addSavedColor, restoreSavedColors } from '../src/ui/saved-colors.ts';

test('saved colors normalize values, reject repeated names, and cap at four', () => {
  const first = { name: 'Morning', hex: '#ABCDEF' };
  deepStrictEqual(addSavedColor([], { name: ' Morning ', hex: 'abcdef' }), [first]);
  equal(addSavedColor([first], { name: 'MORNING', hex: '#FFFFFF' }), null);
  const stored = [first, { name: 'broken', hex: 'blue' }, ...['A', 'B', 'C', 'D'].map((name) => ({ name, hex: '#123' }))];
  const colors = restoreSavedColors(stored);
  deepStrictEqual(colors.map(({ name }) => name), ['Morning', 'A', 'B', 'C']);
  equal(addSavedColor(colors, { name: 'Extra', hex: '#000' }), null);
});
