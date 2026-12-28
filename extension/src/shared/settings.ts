// Everything the user can change in the popup's Settings, kept in sync storage so it follows the Chrome profile. The
// scripts read it from `settings`; importing this file runs nothing, so each script loads it itself.
//   1. Settings        their types, defaults and the live values the scripts read
//   2. Loading         reading them from storage, once or kept up to date
//   3. Saving          saving a group from the popup, and checking a step first
//   4. Excluded sites  what a site is called, and whether it is excluded
import { STEP_LIMITS } from './limits.ts';
import type { Limit } from './limits.ts';


// ==== 1. Settings ====

// Grouped as in the Settings tab; each group is stored whole, under its name here.

// Shortcut steps: how far each key moves the video; time in seconds, volume in whole percent
export interface Steps {
    time: number;
    speed: number;
    volume: number;
}

// which video turns on when it starts playing: none, any (since many sites start muted until the user interacts with
// the page), or only one with sound
export type VideoPlaying = 'off' | 'any' | 'sound';

// Turn on when: what turns a video on
export interface TurnOnWhen {
    click_video: true; // always: the popup shows it as a switch that cannot be changed
    video_playing: VideoPlaying;
}

// Turn off when: what turns the video off
export interface TurnOffWhen {
    click_outside_video: boolean;
    video_out_of_view: boolean;
}

// Excluded sites: where no video turns on, by the names toSite gives, in the order they were added
export interface Sites {
    excluded: readonly string[]; // replaced on a change, since the default is shared
}

// the popup's look: the system's, or always the same
export type Theme = 'system' | 'light' | 'dark';

export interface Appearance {
    theme: Theme;
}

export interface Settings {
    steps: Steps;
    turn_on_when: TurnOnWhen;
    turn_off_when: TurnOffWhen;
    sites: Sites;
    appearance: Appearance;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
    steps: Object.freeze({
        time: 5,
        speed: 0.25,
        volume: 10
    }),
    turn_on_when: Object.freeze({
        click_video: true,
        video_playing: 'any'
    }),
    turn_off_when: Object.freeze({
        click_outside_video: false,
        video_out_of_view: false
    }),
    sites: Object.freeze({
        excluded: Object.freeze([])
    }),
    appearance: Object.freeze({
        theme: 'light'
    })
});

// the defaults until loadSettings has read storage
export const settings: Settings = structuredClone(DEFAULT_SETTINGS);


// ==== 2. Loading ====

const GROUPS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

// stored settings, defaults for anything not stored, also for a setting its stored group does not have yet
export const loadSettings = async (groups = GROUPS) => {
    const stored = await chrome.storage.sync.get<Partial<Settings>>(groups);
    for (const group of groups) Object.assign(settings[group], DEFAULT_SETTINGS[group], stored[group]);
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

// saves a group as it is in `settings`; the content scripts pick it up from storage.onChanged. False when Chrome
// refuses it, as above 120 saves a minute, which puts the stored group back in `settings`
export const saveSettings = async (group: keyof Settings) => {
    try {
        await chrome.storage.sync.set({ [group]: settings[group] });
        return true;
    } catch {
        await loadSettings([group]);
        return false;
    }
};

// a value below min, or NaN, gives null; a value above max gives max
const clampStep = (value: number, limit: Limit) => {
    if (!(value >= limit.min)) return null;
    return Math.min(value, limit.max);
};

// the step to use for a typed value, or null when it cannot be used
const toStep = (key: keyof Steps, value: number) => {
    if (value.toString().length > 5) return null;
    if (key == 'volume') value = Math.round(value); // volume steps are whole percent
    return clampStep(value, STEP_LIMITS[key]);
};

// changes a step without saving it; false when the value cannot be used, which changes nothing
export const changeStep = (key: keyof Steps, value: number) => {
    const step = toStep(key, value);
    if (step === null) return false;
    settings.steps[key] = step;
    return true;
};


// ==== 4. Excluded sites ====

// what a site is called: its host name without a leading www., so www.youtube.com is youtube.com, and
// music.youtube.com another site
export const toSite = (hostname: string) => hostname.replace(/^www\./, '');

export const isExcluded = (site: string) => settings.sites.excluded.includes(site);
