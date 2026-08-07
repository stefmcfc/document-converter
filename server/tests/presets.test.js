const test = require('node:test');
const assert = require('node:assert/strict');
const presets = require('../shared/presets');

test('definePresetSet registers presets retrievable by id', () => {
  presets.definePresetSet('test-deck-theme', {
    light: { background: '#fff' },
    dark: { background: '#000' },
  });
  assert.deepEqual(presets.getPreset('test-deck-theme', 'light'), { background: '#fff' });
});

test('getPreset returns undefined for an unknown preset id', () => {
  presets.definePresetSet('test-unknown-id', { only: { a: 1 } });
  assert.equal(presets.getPreset('test-unknown-id', 'missing'), undefined);
});

test('getPreset throws for an unknown set name', () => {
  assert.throws(() => presets.getPreset('does-not-exist', 'anything'));
});

test('isValidPreset is true only for registered ids in that set', () => {
  presets.definePresetSet('test-validity', { a: {}, b: {} });
  assert.equal(presets.isValidPreset('test-validity', 'a'), true);
  assert.equal(presets.isValidPreset('test-validity', 'z'), false);
});

test('listPresets returns every registered id for a set', () => {
  presets.definePresetSet('test-listing', { one: {}, two: {}, three: {} });
  assert.deepEqual(presets.listPresets('test-listing').sort(), ['one', 'three', 'two']);
});

test('two preset sets are independent namespaces', () => {
  presets.definePresetSet('test-set-a', { shared: { from: 'a' } });
  presets.definePresetSet('test-set-b', { shared: { from: 'b' } });
  assert.deepEqual(presets.getPreset('test-set-a', 'shared'), { from: 'a' });
  assert.deepEqual(presets.getPreset('test-set-b', 'shared'), { from: 'b' });
});

test('defining the same set name twice throws, to catch accidental double registration', () => {
  presets.definePresetSet('test-duplicate', { a: {} });
  assert.throws(() => presets.definePresetSet('test-duplicate', { a: {} }));
});
