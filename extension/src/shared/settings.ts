// Everything the user can change in the popup's Settings, kept in sync storage so it follows the Chrome profile. The
// scripts read it from `settings`; importing this file runs nothing, so each script loads it itself.
//   1. Settings  their types, defaults and the live values the scripts read
//   2. Loading   reading them from storage, once or kept up to date
//   3. Saving    saving one from the popup, a step once checked


import type { Limit } from './limits.ts';


// ==== 1. Settings ====

// each setting's name is also its storage key

// the shortcut steps, how far each key moves the video: time in seconds, volume in whole percent
export interface Steps {
    time_step: number;
    speed_step: number;
    volume_step: number;
}

// which video turns on when it starts playing: none, any (since many sites start muted until the user interacts with
// the page), or only one with sound
export type AutoActivation = 'off' | 'any' | 'sound';

export interface Settings extends Steps {
    auto_activation: AutoActivation;
    off_click_outside: boolean; // a click outside the video turns it off
    off_out_of_view: boolean; // scrolling the video out of view turns it off
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
    time_step: 5,
    speed_step: 0.25,
    volume_step: 10,
    auto_activation: 'any',
    off_click_outside: true,
    off_out_of_view: false
});

// the defaults until loadSettings has read storage
export const settings: Settings = { ...DEFAULT_SETTINGS };


// ==== 2. Loading ====

// stored settings, defaults for anything not stored
export const loadSettings = async () => {
    Object.assign(settings, await chrome.storage.sync.get<Settings>(DEFAULT_SETTINGS));
};

// for the content scripts, which must follow what the popup saves; `onLoad` runs each time the settings are read
export const keepSettingsUpToDate = async (onLoad: () => void) => {
    const load = async () => {
        await loadSettings();
        onLoad();
    };
    chrome.storage.sync.onChanged.addListener(load);
    await load();
};


// ==== 3. Saving ====

// the content scripts pick it up from storage.onChanged
export const saveSetting = <Key extends keyof Settings>(key: Key, value: Settings[Key]) => {
    settings[key] = value;
    chrome.storage.sync.set({ [key]: value });
};

// range of a step typed in the popup, min excluded and max included
const STEP_LIMITS = Object.freeze({
    time_step: Object.freeze({
        min: 0,
        max: 99999
    }),
    speed_step: Object.freeze({
        min: 0,
        max: 16
    }),
    volume_step: Object.freeze({
        min: 0,
        max: 100
    })
});

// min excluded, so a value at or below it, or NaN, has no nearest valid step and gives null;
// a value above max gives max
const clampStep = (value: number, limit: Limit) => {
    if (!(value > limit.min)) return null;
    return Math.min(value, limit.max);
};

// the step to save, or null when the input cannot be used
const toStep = (key: keyof Steps, value: number) => {
    if (value.toString().length > 5) return null;
    if (key == 'volume_step') value = Math.round(value); // volume steps are whole percent
    return clampStep(value, STEP_LIMITS[key]);
};

// changes a step without saving it; a value that cannot be used changes nothing
export const changeStep = (key: keyof Steps, value: number) => {
    const step = toStep(key, value);
    if (step !== null) settings[key] = step;
};

// changes a step and saves it; a value that cannot be used changes nothing
export const saveStep = (key: keyof Steps, value: number) => {
    const step = toStep(key, value);
    if (step !== null) saveSetting(key, step);
};
