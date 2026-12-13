// The stored settings the content scripts use, read when first imported and kept up to date.

import { DEFAULT_OFFSETS } from './constants.js';

// time in seconds, volume in whole percent; the defaults until storage answers
export const offsets = { ...DEFAULT_OFFSETS };

// stored offsets, defaults for anything not stored
const loadOffsets = async () => {
    Object.assign(offsets, await chrome.storage.local.get(DEFAULT_OFFSETS));
};

chrome.storage.local.onChanged.addListener(loadOffsets);
loadOffsets();
