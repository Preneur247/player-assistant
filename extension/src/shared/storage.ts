// The stored settings the content scripts use, read when first imported and kept up to date.

import { DEFAULT_OFFSETS } from './constants.ts';
import type { Offsets } from './types.ts';

// time in seconds, volume in whole percent; the defaults until storage answers
export const offsets: Offsets = { ...DEFAULT_OFFSETS };

// stored offsets, defaults for anything not stored
const loadOffsets = async () => {
    Object.assign(offsets, await chrome.storage.local.get<Offsets>(DEFAULT_OFFSETS));
};

chrome.storage.local.onChanged.addListener(loadOffsets);
loadOffsets();
