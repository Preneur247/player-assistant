'use strict';
// Popup: status bars of the activated video, and the offset fields. Each field's id is its storage key.
// shared/constants.js is loaded before this file.
const { DEFAULT_OFFSETS, OFFSET_LIMITS } = globalThis.PlayerAssistant.constants;

// each status bar: its current value and the value that fills it, from the content script's status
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

const OFFSET_LIMIT_BY_KEY = Object.freeze({
    time_offset: OFFSET_LIMITS.time,
    speed_offset: OFFSET_LIMITS.speed,
    volume_offset: OFFSET_LIMITS.volume
});

// ---- status bars ----

const showStatus = (status) => {
    for (const [type, getValues] of Object.entries(BARS)) {
        const [current, full] = getValues(status);
        const bar = document.getElementById(type + '_bar');
        bar.setAttribute('value', Math.round((current / full) * 100));
        bar.setAttribute('data-label', LABELS[type](current));
    }
};

// ---- offset fields ----

// the offset to save, clamped to its maximum, or null when the input cannot be used
const toOffset = (key, value) => {
    if (Number.isNaN(value) || value.toString().length > 5) return null;
    if (key == 'volume_offset') value = Math.round(value); // volume steps are whole percent

    const limit = OFFSET_LIMIT_BY_KEY[key];
    if (value <= limit.min) return null; // min excluded, so there is no nearest valid value
    return Math.min(value, limit.max);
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

// ---- start ----

document.addEventListener('DOMContentLoaded', () => {
    // whichever content script the manifest put in the tab answers; no answer means no activated video
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        chrome.tabs.sendMessage(tab.id, { msg: 'ask' }, (status) => {
            if (!chrome.runtime.lastError && status) showStatus(status);
        });
    });

    initOffsetFields();
});
