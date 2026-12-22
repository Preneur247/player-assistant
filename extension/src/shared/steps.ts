// The shortcut steps: how far each key moves the time, speed or volume. Importing this file runs nothing; each
// script loads the steps itself.
//   1. Steps     their type, defaults and the live values the scripts read
//   2. Loading   reading them from storage, once or kept up to date
//   3. Saving    checking, changing and saving a step from the popup
import { STEP_LIMITS } from './limits.ts';
import type { Limit } from './limits.ts';


// ==== 1. Steps ====

// stored steps, also the storage keys; time in seconds, volume in whole percent
export interface Steps {
    time_step: number;
    speed_step: number;
    volume_step: number;
}

export const DEFAULT_STEPS: Readonly<Steps> = Object.freeze({
    time_step: 5,
    speed_step: 0.25,
    volume_step: 10
});

// the defaults until loadSteps has read storage
export const steps: Steps = { ...DEFAULT_STEPS };


// ==== 2. Loading ====

// stored steps, defaults for anything not stored
export const loadSteps = async () => {
    Object.assign(steps, await chrome.storage.sync.get<Steps>(DEFAULT_STEPS));
};

// for the content scripts, whose keys must follow what the popup saves
export const keepStepsUpToDate = () => {
    chrome.storage.sync.onChanged.addListener(loadSteps);
    loadSteps();
};


// ==== 3. Saving ====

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

// changes a step without saving it and returns it, or null when the value cannot be used
export const changeStep = (key: keyof Steps, value: number) => {
    const step = toStep(key, value);
    if (step !== null) steps[key] = step;
    return step;
};

// changes a step, saves it and returns it, or null when the value cannot be used;
// the content scripts pick it up from storage.onChanged
export const saveStep = (key: keyof Steps, value: number) => {
    const step = changeStep(key, value);
    if (step !== null) chrome.storage.sync.set({ [key]: step });
    return step;
};
