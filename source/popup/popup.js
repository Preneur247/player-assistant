'use strict';
// Popup.
//   1. Status bars       the activated video's time, speed and volume, asked from the tab's content script
//   2. Offset fields     typed offsets saved to storage; each field's id is its storage key
// shared/constants.js is loaded before this file.
const { DEFAULT_OFFSETS, OFFSET_LIMITS } = globalThis.PlayerAssistant.constants;


// ==== 1. Status bars ====

// each bar's current value and the value that fills it
const BARS = Object.freeze({
    time: (status) => [status.cur_time, status.duration],
    speed: (status) => [status.cur_speed, status.max_speed],
    volume: (status) => [status.cur_volume, status.max_volume]
});

// text shown when hovering a bar
const LABELS = Object.freeze({
    time: (seconds) => new Date(seconds * 1000).toISOString().slice(11, 19),
    speed: (speed) => speed + 'x',
    volume: (percent) => Math.round(percent) + '%'
});

const showStatus = (status) => {
    for (const [type, getValues] of Object.entries(BARS)) {
        const [current, full] = getValues(status);
        const bar = document.getElementById(type + '_bar');
        bar.setAttribute('value', Math.round((current / full) * 100));
        bar.setAttribute('data-label', LABELS[type](current));
    }
};

// no answer means no activated video, and the bars stay empty
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        chrome.tabs.sendMessage(tab.id, { msg: 'ask' }, (status) => {
            if (!chrome.runtime.lastError && status) showStatus(status);
        });
    });
};

document.addEventListener('DOMContentLoaded', askStatus);


// ==== 2. Offset fields ====

const OFFSET_LIMIT_BY_KEY = Object.freeze({
    time_offset: OFFSET_LIMITS.time,
    speed_offset: OFFSET_LIMITS.speed,
    volume_offset: OFFSET_LIMITS.volume
});

// min excluded, so a value at or below it, or NaN, has no nearest valid offset and gives null;
// a value above max gives max
const clampOffset = (value, limit) => {
    if (!(value > limit.min)) return null;
    return Math.min(value, limit.max);
};

// the offset to save, or null when the input cannot be used
const toOffset = (key, value) => {
    if (value.toString().length > 5) return null;
    if (key == 'volume_offset') value = Math.round(value); // volume steps are whole percent
    return clampOffset(value, OFFSET_LIMIT_BY_KEY[key]);
};

const flash = (field) => {
    field.style.background = 'yellow';
    setTimeout(() => {
        field.style.background = '';
    }, 500);
};

// Enter saves the typed offset, or puts the stored one back when the input cannot be used
const onOffsetKeyup = (event) => {
    if (event.key != 'Enter') return;

    const field = event.target;
    const key = field.id;
    const value = toOffset(key, parseFloat(field.textContent));

    if (value === null) {
        chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (stored) => {
            field.textContent = stored[key];
        });
    }
    else {
        field.textContent = value;
        chrome.storage.local.set({ [key]: value }); // content scripts pick it up from storage.onChanged
    }
    flash(field);
};

const initOffsetFields = () => {
    chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (stored) => {
        for (const key of Object.keys(OFFSET_LIMIT_BY_KEY)) document.getElementById(key).textContent = stored[key];
    });
    for (const key of Object.keys(OFFSET_LIMIT_BY_KEY)) document.getElementById(key).addEventListener('keyup', onOffsetKeyup);
};

document.addEventListener('DOMContentLoaded', initOffsetFields);
