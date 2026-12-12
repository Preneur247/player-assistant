'use strict';
// shared/constants.js is loaded before this file
const { DEFAULT_OFFSETS, OFFSET_LIMITS } = globalThis.PlayerAssistant.constants;

document.addEventListener("DOMContentLoaded", () => { // init pb & btn
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (!/https:\/\/(www\.)netflix\.com\/.*/.test(tabs[0].url)) { // not netflix
            chrome.tabs.sendMessage(tabs[0].id, {target: 'generic', msg: 'ask'}, (res) => {
                initProgressBar(res);
            });
        }
        else {
            chrome.tabs.sendMessage(tabs[0].id, {target: 'netflix-bridge', msg: 'ask'});
            chrome.runtime.onMessage.addListener((req) => {
                if (!req.target || req.target != 'popup') return;

                if (req.msg == 'ask') initProgressBar(req.value);
                else console.log('[Player Assistant]: POPUP received an unknown request.');
            });
        }
    });

    initButton();
});

// functions 4 pb
const initProgressBar = (info) => {
    const time_pb = document.getElementById('time_pb');
    const speed_pb = document.getElementById('speed_pb');
    const volume_pb = document.getElementById('volume_pb');
    // set value
    const time_percentage = Math.round((info.cur_time / info.duration) * 100);
    const speed_percentage = Math.round((info.cur_speed / info.max_speed) * 100);
    const volume_percentage = Math.round((info.cur_volume / info.max_volume) * 100);
    time_pb.setAttribute('value', time_percentage);
    speed_pb.setAttribute('value', speed_percentage);
    volume_pb.setAttribute('value', volume_percentage);
    // set data-label
    time_pb.setAttribute('data-label', getValidValue('time', info.cur_time));
    speed_pb.setAttribute('data-label', getValidValue('speed', info.cur_speed));
    volume_pb.setAttribute('data-label', getValidValue('volume', info.cur_volume));
}

const getValidValue = (type, value) => { // for progree bar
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

// functions 4 button
const initButton = () => {
    const time_btn = document.getElementById('time_btn');
    const speed_btn = document.getElementById('speed_btn');
    const volume_btn = document.getElementById('volume_btn');
    // get back saved/default value
    chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (storage) => {
        time_btn.innerHTML = storage.time_offset;
        speed_btn.innerHTML = storage.speed_offset;
        volume_btn.innerHTML = storage.volume_offset;
    });
    // adding listener
    time_btn.addEventListener('keyup', onEnter);
    speed_btn.addEventListener('keyup', onEnter);
    volume_btn.addEventListener('keyup', onEnter);
}

const OFFSET_KEY_BY_BUTTON = Object.freeze({
    time_btn: 'time_offset',
    speed_btn: 'speed_offset',
    volume_btn: 'volume_offset'
});

const onEnter = (event) => {
    if (event.key == 'Enter') {
        const button = event.target;
        const type = button.id;
        const key = OFFSET_KEY_BY_BUTTON[type];
        const value = toOffset(type, parseFloat(button.innerHTML));

        if (value === null) { // put the stored offset back
            chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (storage) => {
                button.innerHTML = storage[key];
            });
        }
        else {
            button.innerHTML = value;
            chrome.storage.local.set({ [key]: value });

            chrome.tabs.query({}, (tabs) => {
                for (let i = 0; i < tabs.length; ++i) {
                    chrome.tabs.sendMessage(tabs[i].id, {
                        target: 'content',
                        msg: 'change offset',
                        for: type,
                        value: value
                    });
                }
            });
        }

        button.style.background = 'yellow';
        setTimeout(() => {
            button.style.background = '';
        }, 500);
    }
}

// returns the offset to save, clamped to its maximum, or null when the input cannot be used
const toOffset = (type, value) => {
    if (Number.isNaN(value) || value.toString().length > 5) return null;

    if (type == 'volume_btn') value = Math.round(value); // volume steps are whole percent

    let limit = OFFSET_LIMITS.volume;
    if (type == 'time_btn') limit = OFFSET_LIMITS.time;
    else if (type == 'speed_btn') limit = OFFSET_LIMITS.speed;

    if (value <= limit.min) return null; // min excluded, so there is no nearest valid value
    return Math.min(value, limit.max);
}
