// The offsets each key steps by. Importing this file runs nothing; each script loads the offsets itself.
//   1. Offsets   their type, defaults and the live values the scripts read
//   2. Loading   reading them from storage, kept up to date


// ==== 1. Offsets ====

// stored offsets, also the storage keys; time in seconds, volume in whole percent
export interface Offsets {
    time_offset: number;
    speed_offset: number;
    volume_offset: number;
}

const DEFAULT_OFFSETS: Readonly<Offsets> = Object.freeze({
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

// for the content scripts, whose keys must follow every change to the stored offsets
export const keepOffsetsUpToDate = () => {
    chrome.storage.local.onChanged.addListener(loadOffsets);
    loadOffsets();
};

