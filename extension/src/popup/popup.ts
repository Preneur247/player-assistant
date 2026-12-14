// Popup.
//   1. Status bars       the activated video's time, speed and volume, asked from the tab's content script
//   2. Offset fields     typed offsets saved to storage; each field's id is its storage key
import { DEFAULT_OFFSETS, offsets, loadOffsets, saveOffset } from '../shared/offsets.ts';
import type { Offsets } from '../shared/offsets.ts';
import type { Status } from '../shared/status.ts';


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

// asks the tab's content scripts for a Status; the frame with the activated video answers
export interface AskMessage {
    msg: 'ask';
}

// no answer means no activated video, and the bars stay empty
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<AskMessage, Status | undefined>(tab.id, { msg: 'ask' }, (status) => {
            if (!chrome.runtime.lastError && status) showStatus(status);
        });
    });
};

document.addEventListener('DOMContentLoaded', askStatus);


// ==== 2. Offset fields ====

const flash = (field: HTMLElement) => {
    field.style.background = 'yellow';
    setTimeout(() => {
        field.style.background = '';
    }, 500);
};

// Enter saves the typed offset, or puts the current one back when the input cannot be used
const onOffsetKeyup = (event: KeyboardEvent) => {
    if (event.key != 'Enter') return;

    const field = event.target as HTMLElement;
    const key = field.id as keyof Offsets;
    field.textContent = String(saveOffset(key, parseFloat(field.textContent)) ?? offsets[key]);
    flash(field);
};

const initOffsetFields = async () => {
    const keys = Object.keys(DEFAULT_OFFSETS) as (keyof Offsets)[];
    for (const key of keys) document.getElementById(key)!.addEventListener('keyup', onOffsetKeyup);

    await loadOffsets();
    for (const key of keys) document.getElementById(key)!.textContent = String(offsets[key]);
};

document.addEventListener('DOMContentLoaded', initOffsetFields);
