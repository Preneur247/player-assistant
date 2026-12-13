// Popup.
//   1. Status bars       the activated video's time, speed and volume, asked from the tab's content script
//   2. Offset fields     typed offsets saved to storage; each field's id is its storage key
import { DEFAULT_OFFSETS, OFFSET_LIMITS } from '../shared/constants.ts';
import type { Limit, Offsets, RuntimeMessage, Status } from '../shared/types.ts';


// ==== 1. Status bars ====

// each bar's current value and the value that fills it
const BARS = Object.freeze({
    time: (status: Status) => [status.cur_time, status.duration],
    speed: (status: Status) => [status.cur_speed, status.max_speed],
    volume: (status: Status) => [status.cur_volume, status.max_volume]
});

// text shown when hovering a bar
const LABELS = Object.freeze({
    time: (seconds: number) => new Date(seconds * 1000).toISOString().slice(11, 19),
    speed: (speed: number) => speed + 'x',
    volume: (percent: number) => Math.round(percent) + '%'
});

const showStatus = (status: Status) => {
    for (const type of Object.keys(BARS) as (keyof typeof BARS)[]) {
        const [current, full] = BARS[type](status);
        const bar = document.getElementById(type + '_bar')!;
        bar.setAttribute('value', String(Math.round((current / full) * 100)));
        bar.setAttribute('data-label', LABELS[type](current));
    }
};

// no answer means no activated video, and the bars stay empty
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<RuntimeMessage, Status | undefined>(tab.id, { msg: 'ask' }, (status) => {
            if (!chrome.runtime.lastError && status) showStatus(status);
        });
    });
};

document.addEventListener('DOMContentLoaded', askStatus);


// ==== 2. Offset fields ====

const OFFSET_LIMIT_BY_KEY: Readonly<Record<keyof Offsets, Limit>> = Object.freeze({
    time_offset: OFFSET_LIMITS.time,
    speed_offset: OFFSET_LIMITS.speed,
    volume_offset: OFFSET_LIMITS.volume
});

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
    return clampOffset(value, OFFSET_LIMIT_BY_KEY[key]);
};

const flash = (field: HTMLElement) => {
    field.style.background = 'yellow';
    setTimeout(() => {
        field.style.background = '';
    }, 500);
};

// Enter saves the typed offset, or puts the stored one back when the input cannot be used
const onOffsetKeyup = (event: KeyboardEvent) => {
    if (event.key != 'Enter') return;

    const field = event.target as HTMLElement;
    const key = field.id as keyof Offsets;
    const value = toOffset(key, parseFloat(field.textContent));

    if (value === null) {
        chrome.storage.local.get<Offsets>({ ...DEFAULT_OFFSETS }, (stored) => {
            field.textContent = String(stored[key]);
        });
    }
    else {
        field.textContent = String(value);
        chrome.storage.local.set({ [key]: value }); // content scripts pick it up from storage.onChanged
    }
    flash(field);
};

const initOffsetFields = () => {
    const keys = Object.keys(OFFSET_LIMIT_BY_KEY) as (keyof Offsets)[];
    chrome.storage.local.get<Offsets>({ ...DEFAULT_OFFSETS }, (stored) => {
        for (const key of keys) document.getElementById(key)!.textContent = String(stored[key]);
    });
    for (const key of keys) document.getElementById(key)!.addEventListener('keyup', onOffsetKeyup);
};

document.addEventListener('DOMContentLoaded', initOffsetFields);
