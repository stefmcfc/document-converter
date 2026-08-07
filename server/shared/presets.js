// Named preset registry shared by both apps: deck themes (Slide Deck) and document styles
// (Document Converter) are two independent preset sets served by one mechanism, rather than
// two separate systems. Each app registers its own set at startup via definePresetSet.
const sets = new Map();

function definePresetSet(setName, presetMap) {
  if (sets.has(setName)) {
    throw new Error(`Preset set "${setName}" is already registered.`);
  }
  // Map, not a plain object: presetId frequently comes straight from a request body (e.g.
  // "theme"), and a plain object would make "__proto__"/"constructor" exploitable keys.
  sets.set(setName, new Map(Object.entries(presetMap)));
}

function requireSet(setName) {
  const presetMap = sets.get(setName);
  if (!presetMap) {
    throw new Error(`Unknown preset set "${setName}".`);
  }
  return presetMap;
}

function getPreset(setName, presetId) {
  return requireSet(setName).get(presetId);
}

function isValidPreset(setName, presetId) {
  return requireSet(setName).has(presetId);
}

function listPresets(setName) {
  return Array.from(requireSet(setName).keys());
}

module.exports = { definePresetSet, getPreset, isValidPreset, listPresets };
