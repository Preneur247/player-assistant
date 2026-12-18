// Popup.
//   1. Tabs      Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Status    the controlled video and its playback, asked from the tab twice a second
//   3. Guide     shown in place of the tabs from the ? button, with the stored offsets as its amounts
//   4. Footer    the version
import { offsets, loadOffsets } from '../shared/offsets.ts';
import type { Offsets } from '../shared/offsets.ts';
import { PLAYBACK_LIMITS } from '../shared/limits.ts';
import type { Details, Playback, Status } from '../shared/status.ts';

// the status request; the frame with the activated video answers it with a Status (see shared/status.ts)
export interface AskMessage {
    msg: 'ask';
}


// ==== 1. Tabs ====

const selectTab = (name: string) => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const selected = tab.dataset.tab == name;
        tab.setAttribute('aria-selected', String(selected));
        document.getElementById(tab.dataset.tab!)!.hidden = !selected;
    }
};

const initTabs = () => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        tab.addEventListener('click', () => selectTab(tab.dataset.tab!));
    }
    selectTab('status');
};


// ==== 2. Status ====

const ASK_INTERVAL = 500; // ms

// each bar's current value and the value that fills it
const BARS = Object.freeze({
    time: (playback: Playback) => [playback.time, playback.duration],
    speed: (playback: Playback) => [playback.speed, PLAYBACK_LIMITS.speed.max],
    volume: (playback: Playback) => [playback.volume, PLAYBACK_LIMITS.volume.max]
});

// m:ss, or h:mm:ss from an hour; --:-- for a time the video does not know, such as a live stream's duration
const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '--:--';
    const whole = Math.floor(seconds);
    const [hours, minutes, rest] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
    const pad = (value: number) => String(value).padStart(2, '0');
    return hours ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
};

// each row's value and the unit after it
const LABELS = Object.freeze({
    time: (playback: Playback) => [formatTime(playback.time), '/ ' + formatTime(playback.duration)],
    speed: (playback: Playback) => [String(playback.speed), 'x'],
    volume: (playback: Playback) => [String(Math.round(playback.volume)), '%']
});

const setText = (id: string, text: string) => {
    document.getElementById(id)!.textContent = text;
};

// a new source only, so the image does not reload on every answer
const showCover = (details: Details) => {
    const now = document.getElementById('now')!;
    const image = document.getElementById('cover_image') as HTMLImageElement;
    now.dataset.cover = details.cover.kind;
    setText('cover_letter', details.site[0] ?? '');
    if (image.getAttribute('src') != details.cover.src) {
        image.hidden = false;
        image.src = details.cover.src;
    }
};

const showDetails = (details: Details) => {
    showCover(details);
    setText('video_title', details.title);
    setText('video_site', details.site);
};

const showPlayback = (playback: Playback) => {
    document.getElementById('now')!.dataset.paused = String(playback.paused);
    setText('play_symbol', playback.paused ? '❚❚' : '▶');
    setText('play_word', playback.paused ? 'Paused' : 'Playing');

    for (const type of Object.keys(BARS) as (keyof typeof BARS)[]) {
        const [current, full] = BARS[type](playback);
        const [value, unit] = LABELS[type](playback);
        setText(type + '_value', value);
        setText(type + '_unit', unit);
        document.getElementById(type + '_bar')!.style.width = (Math.min(current / full, 1) * 100 || 0) + '%';
    }
};

// null when no frame of the tab answers: no video is turned on, or the page runs no content script
const showStatus = (status: Status | null) => {
    document.getElementById('status_empty')!.hidden = status != null;
    document.getElementById('status_video')!.hidden = status == null;
    if (!status) return;
    showDetails(status.details);
    showPlayback(status.playback);
};

// asks the tab's content scripts for a Status; the frame with the activated video answers
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<AskMessage, Status | undefined>(tab.id, { msg: 'ask' }, (status) => {
            showStatus(!chrome.runtime.lastError && status ? status : null);
        });
    });
};

const initStatus = () => {
    // the site's first letter in place of an icon that does not load
    const image = document.getElementById('cover_image') as HTMLImageElement;
    image.addEventListener('error', () => { image.hidden = true; });
    document.getElementById('status_guide')!.addEventListener('click', () => showGuide(true));
    askStatus();
    setInterval(askStatus, ASK_INTERVAL);
};


// ==== 3. Guide ====

// the tabs keep their selection while hidden, so hiding the Guide returns to the same tab; ? is pressed while
// the Guide is shown
const showGuide = (shown: boolean) => {
    document.getElementById('tabs_view')!.hidden = shown;
    document.getElementById('guide_view')!.hidden = !shown;
    document.getElementById('guide_button')!.ariaPressed = String(shown);
};

// each amount is marked with its offset's storage key, and shows the default until storage is read
const fillGuideAmounts = async () => {
    await loadOffsets();
    for (const amount of document.querySelectorAll<HTMLElement>('[data-offset]')) {
        amount.textContent = String(offsets[amount.dataset.offset as keyof Offsets]);
    }
};

const initGuide = () => {
    const guide_button = document.getElementById('guide_button')!;
    guide_button.addEventListener('click', () => showGuide(guide_button.ariaPressed != 'true'));
    document.getElementById('guide_back')!.addEventListener('click', () => showGuide(false));
    fillGuideAmounts();
};


// ==== 4. Footer ====

const initFooter = () => {
    document.getElementById('version')!.textContent = 'v' + chrome.runtime.getManifest().version;
};


document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initStatus();
    initGuide();
    initFooter();
});
