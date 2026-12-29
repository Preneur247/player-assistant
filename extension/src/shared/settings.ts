// Everything the user can change in the popup's Settings, kept in sync storage so it follows the Chrome profile. The
// scripts read it from `settings`; importing this file runs nothing, so each script loads it itself.
//   1. Settings        their types, defaults and the live values the scripts read
//   2. Loading         reading them from storage, once or kept up to date
//   3. Saving          saving them from the popup, and checking a step first
//   4. Excluded sites  what a site is called, and whether it is excluded
import { STEP_LIMITS } from './limits.ts';
import type { Limit } from './limits.ts';


// ==== 1. Settings ====

// Stored together, under one key, in the groups below.

// Shortcut steps: how far each key moves the video; time in seconds, volume in whole percent
export interface Steps {
    time: number;
    speed: number;
    volume: number;
}

export interface Shortcut {
    steps: Steps;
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

export interface Activation {
    turn_on_when: TurnOnWhen;
    turn_off_when: TurnOffWhen;

    // where no video turns on, by the names toSite gives, in the order they were added; replaced on a change, since
    // the default is shared
    excluded_sites: readonly string[];
}

// the popup's look
export type Theme = 'light' | 'dark';

// the popup's languages, named as Chrome names the folders of _locales/
export type Language = 'en' | 'zh_TW';

export interface Display {
    theme: Theme;
    language: Language | null; // null until the user chooses one: Chrome's
}

export interface Settings {
    shortcut: Shortcut;
    activation: Activation;
    display: Display;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
    shortcut: Object.freeze({
        steps: Object.freeze({
            time: 5,
            speed: 0.25,
            volume: 10
        })
    }),
    activation: Object.freeze({
        turn_on_when: Object.freeze({
            click_video: true,
            video_playing: 'any'
        }),
        turn_off_when: Object.freeze({
            click_outside_video: false,
            video_out_of_view: false
        }),
        excluded_sites: Object.freeze([])
    }),
    display: Object.freeze({
        theme: 'light',
        language: null
    })
});

// the defaults until loadSettings has read storage
export const settings: Settings = structuredClone(DEFAULT_SETTINGS);


// ==== 2. Loading ====

// the settings as stored, where any may be missing
export type Stored<T> = {
    [Key in keyof T]?: T[Key] extends readonly unknown[] ? T[Key] : T[Key] extends object ? Stored<T[Key]> : T[Key];
};

const isGroup = (value: unknown): value is object => typeof value == 'object' && value !== null && !Array.isArray(value);

// `stored` with whatever it lacks taken from `defaults`, in every group
export const fillIn = <T extends object>(defaults: T, stored: Stored<T> = {}): T => {
    const filled = { ...defaults, ...stored } as T;
    for (const key of Object.keys(defaults) as (keyof T)[]) {
        const group = defaults[key];
        if (isGroup(group)) filled[key] = fillIn(group, stored[key] as Stored<typeof group>);
    }
    return filled;
};

let loaded = false;

// the stored settings, with the default for any not stored, such as one a newer version adds
export const loadSettings = async () => {
    const stored = await chrome.storage.sync.get<{ settings?: Stored<Settings> }>('settings');
    Object.assign(settings, fillIn(DEFAULT_SETTINGS, stored.settings));
    loaded = true;
};

// for the content scripts, which must follow what the popup saves; `onLoad` runs each time the settings are read
export const keepSettingsUpToDate = async (onLoad: () => void) => {
    const load = async () => {
        await loadSettings();
        onLoad();
    };
    chrome.storage.sync.onChanged.addListener((changes) => {
        if (changes.settings) load();
    });
    await load();
};


// ==== 3. Saving ====

// saves `settings` as they are; the content scripts pick them up from storage.onChanged. False when Chrome refuses it,
// as above 120 saves a minute, or when they have not been read yet, since the defaults would replace the stored ones;
// `settings` then has the stored ones
export const saveSettings = async () => {
    const saved = loaded && await chrome.storage.sync.set({ settings }).then(() => true, () => false);
    if (!saved) await loadSettings();
    return saved;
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
    settings.shortcut.steps[key] = step;
    return true;
};


// ==== 4. Excluded sites ====

// what a site is called: its host name without a leading www., so www.youtube.com is youtube.com, and
// music.youtube.com another site
export const toSite = (hostname: string) => hostname.replace(/^www\./, '');

export const isExcluded = (site: string) => settings.activation.excluded_sites.includes(site);
