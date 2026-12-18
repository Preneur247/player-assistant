// The offsets each key steps by. Importing this file runs nothing; each script loads the offsets itself.
//   1. Offsets   their type, defaults and the live values the scripts read
//   2. Loading   reading them from storage, once or kept up to date
//   3. Saving    checking and saving an offset typed in the popup
import { OFFSET_LIMITS } from './limits.ts';
import type { Limit } from './limits.ts';


// ==== 1. Offsets ====

// stored offsets, also the storage keys; time in seconds, volume in whole percent
export interface Offsets {
    time_offset: number;
    speed_offset: number;
    volume_offset: number;
}

export const DEFAULT_OFFSETS: Readonly<Offsets> = Object.freeze({
    time_offset: 5,
    speed_offset: 0.25,
    volume_offset: 10
});

// the defaults until loadOffsets has read storage
export const offsets: Offsets = { ...DEFAULT_OFFSETS };


// ==== 2. Loading ====

// stored offsets, defaults for anything not stored
export const loadOffsets = async () => {
    Object.assign(offsets, await chrome.storage.local.get<Offsets>(DEFAULT_OFFSETS));
};

// for the content scripts, whose keys must follow what the popup saves
export const keepOffsetsUpToDate = () => {
    chrome.storage.local.onChanged.addListener(loadOffsets);
    loadOffsets();
};


// ==== 3. Saving ====

// min excluded, so a value at or below it, or NaN, has no nearest valid offset and gives null;
// a value above max gives max
const clampOffset = (value: number, limit: Limit) => {
    if (!(value > limit.min)) return null;
    return Math.min(value, limit.max);
};

// the offset to save, or null when the input cannot be used
const toOffset = (key: keyof Offsets, value: number) => {
    if (value.toString().length > 5) return null;
    if (key == 'volume_offset') value = Math.round(value); // volume steps are whole percent
    return clampOffset(value, OFFSET_LIMITS[key]);
};

// saves a typed offset and returns what was saved, or null when the input cannot be used;
// the content scripts pick it up from storage.onChanged
export const saveOffset = (key: keyof Offsets, value: number) => {
    const offset = toOffset(key, value);
    if (offset === null) return null;

    offsets[key] = offset;
    chrome.storage.local.set({ [key]: offset });
    return offset;
};
