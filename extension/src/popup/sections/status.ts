// The Status tab: the controlled video and its playback, asked from the browser tab twice a second.
//   1. Details   the video's cover, title and site
//   2. Playback  whether it plays, and its time, speed and volume
//   3. Asking    the browser tab's answer, and which of the areas it shows
//   4. Start
import { getElement, setText } from '../utils/dom.ts';
import { getText } from '../utils/language.ts';
import { askSite, getCurrentSite, includeSite, isCurrentSiteExcluded, onSitesChange } from '../utils/site.ts';
import { PLAYBACK_LIMITS, roundSpeed } from '../../shared/limits.ts';
import type { Details, GetStatusMessage, Playback, Status } from '../../shared/messages.ts';


// ==== 1. Details ====

// a new source only, so the image does not reload on every answer
const showCover = (details: Details) => {
    const image = getElement<HTMLImageElement>('cover_image');
    getElement('now').dataset.cover = details.cover.kind;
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


// ==== 2. Playback ====

// m:ss, or h:mm:ss from an hour; --:-- for a time the video does not know, such as a live stream's duration
const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '--:--';
    const whole = Math.floor(seconds);
    const [hours, minutes, rest] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
    const pad = (value: number) => String(value).padStart(2, '0');
    return hours ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
};

// each row's value, the unit after it and how much of its bar is filled, from 0 to 1
const ROWS = Object.freeze({
    time: ({ time, duration }: Playback) => ({
        value: formatTime(time),
        unit: '/ ' + formatTime(duration),
        filled: time / duration
    }),
    speed: ({ speed }: Playback) => ({
        value: String(roundSpeed(speed)),
        unit: 'x',
        filled: speed / PLAYBACK_LIMITS.speed.max
    }),
    volume: ({ volume, muted }: Playback) => ({
        value: muted ? getText('status.muted') : String(Math.round(volume)),
        unit: muted ? '' : '%',
        filled: muted ? 0 : volume / PLAYBACK_LIMITS.volume.max
    })
});

const showPlayback = (playback: Playback) => {
    getElement('now').dataset.paused = String(playback.paused);
    setText('play_state', getText(playback.paused ? 'status.paused' : 'status.playing'));

    for (const [name, getRow] of Object.entries(ROWS)) {
        const { value, unit, filled } = getRow(playback);
        setText(name + '_value', value);
        setText(name + '_unit', unit);
        // empty while the duration is not known
        getElement(name + '_bar').style.width = (Math.min(filled, 1) * 100 || 0) + '%';
    }
};


// ==== 3. Asking ====

const ASK_INTERVAL = 500; // ms

// the tab's areas: the controlled video, how to turn one on, an excluded site, and a page Player Assistant does not
// run on
const STATUS_AREAS = ['status_video', 'status_empty', 'status_excluded', 'status_unavailable'] as const;

const showArea = (shown: (typeof STATUS_AREAS)[number]) => {
    for (const id of STATUS_AREAS) getElement(id).hidden = id != shown;
};

const showStatus = (status: Status) => {
    showArea('status_video');
    showDetails(status.details);
    showPlayback(status.playback);
};

// in Chrome's error when no frame of the tab runs a content script: the page was open before the extension was
// installed or updated, or Chrome does not let extensions run on it
const NO_CONTENT_SCRIPT = 'Receiving end does not exist';

// asks the tab's content scripts for a Status; the frame with the activated video answers, and with none turned on
// Chrome gives another error
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<GetStatusMessage, Status | undefined>(tab.id, { msg: 'get_status' }, (status) => {
            const error = chrome.runtime.lastError?.message;
            if (isCurrentSiteExcluded()) showArea('status_excluded');
            else if (error?.includes(NO_CONTENT_SCRIPT)) showArea('status_unavailable');
            else if (error || !status) showArea('status_empty');
            else showStatus(status);
        });
    });
};

// the site first, since an excluded one has no video to tell of
const askTab = async () => {
    await askSite();
    askStatus();
};

// without waiting for the next answer when the site is excluded or included, or the language changes
const showSiteChange = () => {
    if (isCurrentSiteExcluded()) {
        setText('excluded_name', getText('status.is_excluded', getCurrentSite()!.name));
        showArea('status_excluded');
    } else if (!getElement('status_excluded').hidden) {
        showArea('status_empty');
    }
};


// ==== 4. Start ====

export const initStatus = () => {
    // the site's first letter in place of an icon that does not load
    const image = getElement('cover_image');
    image.addEventListener('error', () => { image.hidden = true; });
    // the icon and the button below it reload the tab the popup was opened on
    for (const button of document.querySelectorAll('.reload')) {
        button.addEventListener('click', () => chrome.tabs.reload());
    }
    // the icon and the button below it include the site again
    for (const button of document.querySelectorAll('.include_site')) {
        button.addEventListener('click', () => includeSite(getCurrentSite()!.name));
    }
    onSitesChange(showSiteChange);
    askTab();
    setInterval(askTab, ASK_INTERVAL);
};
