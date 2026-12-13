'use strict';
// Popup: status bars of the activated video, and the offset fields. Each field's id is its storage key.
// shared/constants.js is loaded before this file.
const { DEFAULT_OFFSETS, OFFSET_LIMITS } = globalThis.PlayerAssistant.constants;

// range of each offset field
const LIMIT_BY_OFFSET = Object.freeze({
    time_offset: OFFSET_LIMITS.time,
    speed_offset: OFFSET_LIMITS.speed,
    volume_offset: OFFSET_LIMITS.volume
});

// ---- status bars ----

// text shown when hovering a bar
const formatLabel = (type, value) => {
    if (type == 'time') {
        value = parseFloat(value);
        return new Date(value * 1000).toISOString().substr(11, 8);
    }
    else if (type == 'speed') {
        return value + 'x';
    }
    else { // type == 'volume', in percent
        return Math.round(value) + '%';
    }
}

const showStatus = (status) => {
    const time_bar = document.getElementById('time_bar');
    const speed_bar = document.getElementById('speed_bar');
    const volume_bar = document.getElementById('volume_bar');
    // set value
    const time_percentage = Math.round((status.cur_time / status.duration) * 100);
    const speed_percentage = Math.round((status.cur_speed / status.max_speed) * 100);
    const volume_percentage = Math.round((status.cur_volume / status.max_volume) * 100);
    time_bar.setAttribute('value', time_percentage);
    speed_bar.setAttribute('value', speed_percentage);
    volume_bar.setAttribute('value', volume_percentage);
    // set data-label
    time_bar.setAttribute('data-label', formatLabel('time', status.cur_time));
    speed_bar.setAttribute('data-label', formatLabel('speed', status.cur_speed));
    volume_bar.setAttribute('data-label', formatLabel('volume', status.cur_volume));
}

// ---- offset fields ----

// returns the offset to save, clamped to its maximum, or null when the input cannot be used
const toOffset = (key, value) => {
    if (Number.isNaN(value) || value.toString().length > 5) return null;

    if (key == 'volume_offset') value = Math.round(value); // volume steps are whole percent

    const limit = LIMIT_BY_OFFSET[key];
    if (value <= limit.min) return null; // min excluded, so there is no nearest valid value
    return Math.min(value, limit.max);
}

// Enter saves the typed offset, or puts the stored one back when the input cannot be used
const onOffsetKeyup = (event) => {
    if (event.key == 'Enter') {
        const field = event.target;
        const key = field.id;
        const value = toOffset(key, parseFloat(field.innerHTML));

        if (value === null) { // put the stored offset back
            chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (storage) => {
                field.innerHTML = storage[key];
            });
        }
        else {
            field.innerHTML = value;
            chrome.storage.local.set({ [key]: value }); // content scripts pick it up from storage.onChanged
        }

        field.style.background = 'yellow';
        setTimeout(() => {
            field.style.background = '';
        }, 500);
    }
}

const initOffsetFields = () => {
    const time_field = document.getElementById('time_offset');
    const speed_field = document.getElementById('speed_offset');
    const volume_field = document.getElementById('volume_offset');
    // show the stored or default value
    chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (storage) => {
        time_field.innerHTML = storage.time_offset;
        speed_field.innerHTML = storage.speed_offset;
        volume_field.innerHTML = storage.volume_offset;
    });
    time_field.addEventListener('keyup', onOffsetKeyup);
    speed_field.addEventListener('keyup', onOffsetKeyup);
    volume_field.addEventListener('keyup', onOffsetKeyup);
}

// ---- start ----

document.addEventListener("DOMContentLoaded", () => {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        // the manifest decides which content script runs in the tab (generic.js or netflix-bridge.js);
        // whichever it is answers this request
        chrome.tabs.sendMessage(tabs[0].id, {msg: 'ask'}, (status) => {
            if (chrome.runtime.lastError || !status) return; // no frame with an activated video answered
            showStatus(status);
        });
    });

    initOffsetFields();
});
