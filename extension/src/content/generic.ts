// Content script for regular sites, in every frame.
//   1. Activation   a click on a video hands it to Player Assistant
//   2. Shortcuts    the activated <video> as a Player, controlled by the keys
//   3. Messages     with the background worker and the popup
//   4. Init         runs last, once every section above is defined
import { getAction, runPlayerAction } from '../shared/shortcuts.ts';
import { getStatus } from '../shared/status.ts';
import { offsets, keepOffsetsUpToDate } from '../shared/offsets.ts';
import type { Player } from '../shared/shortcuts.ts';
import type { ActiveMessage } from '../background/background.ts';
import type { AskMessage } from '../popup/popup.ts';

// ms to wait before acting on our own, so the site can handle a key or settle first (sections 1 and 2)
const SITE_HANDLE_DELAY = 300;


// ==== 1. Activation ====

interface ActiveVideo {
    video: HTMLVideoElement;
    player: Player;
    listeners: AbortController; // every listener for this video is registered with it
}

let active: ActiveVideo | null = null; // null until a video is clicked
let clicked_outside_video = true; // shortcuts are ignored after a click outside the video

const isWithin = (x: number, y: number, rect: DOMRect) =>
    rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;

// the clicked <video>, also when the click lands on an element holding exactly one video; null if none
const findClickedVideo = (event: MouseEvent) => {
    const document = (event.target as Element).ownerDocument;
    for (const element of document.elementsFromPoint(event.clientX, event.clientY)) {
        const videos = element.tagName == 'VIDEO'
            ? [element as HTMLVideoElement]
            : element.getElementsByTagName('video');
        if (videos.length == 1 && isWithin(event.clientX, event.clientY, videos[0].getBoundingClientRect())) return videos[0];
    }
    return null;
};

// a video stuck before its buffered range is nudged by seeking away and back
const unstickPlayback = (event: Event) => {
    const video = event.target as HTMLVideoElement;
    if (video.buffered.length > 0 && video.buffered.start(0) > video.currentTime) {
        const current_time = video.currentTime;
        video.currentTime = video.buffered.start(0);
        video.currentTime = current_time;
    }
};

const activateVideo = (video: HTMLVideoElement) => {
    if (active) {
        active.listeners.abort();
        reportActive(false);
    }

    const listeners = new AbortController();
    active = {
        video,
        player: html5Player(video, listeners.signal),
        listeners
    };
    const options = {
        capture: true,
        signal: active.listeners.signal
    };
    window.addEventListener('keydown', onKeydown, options);
    video.addEventListener('progress', unstickPlayback, options);

    setTimeout(() => reportActive(true), SITE_HANDLE_DELAY);
};

const onClick = (event: MouseEvent) => {
    const clicked_video = findClickedVideo(event);
    clicked_outside_video = clicked_video === null;
    if (clicked_video && clicked_video !== active?.video) activateVideo(clicked_video);
};

window.addEventListener('load', () => {
    window.addEventListener('click', onClick, true);
});


// ==== 2. Shortcuts ====

// Time in seconds, volume in whole percent; changing the volume also unmutes the video. The toggles wait for the
// site's own shortcut first; `signal` is the activated video's.
const html5Player = (video: HTMLVideoElement, signal: AbortSignal): Player => ({
    getTime: () => video.currentTime,
    seek: (seconds) => { video.currentTime = seconds; },
    getDuration: () => video.duration,
    getSpeed: () => video.playbackRate,
    setSpeed: (speed) => { video.playbackRate = speed; },
    getVolume: () => Math.round(video.volume * 100),
    setVolume: (percent) => {
        if (video.muted) video.muted = false;
        video.volume = percent / 100;
    },
    togglePlay: () => toggleUnlessSiteDoes(signal, video, ['play', 'pause'], () => {
        if (video.paused) video.play();
        else video.pause();
    }),
    toggleMute: () => toggleUnlessSiteDoes(signal, video, ['volumechange'], () => {
        video.muted = !video.muted;
    }),
    toggleFullscreen: () => toggleUnlessSiteDoes(signal, document, FULLSCREEN_EVENTS, () => {
        if (document.fullscreen) document.exitFullscreen();
        else video.requestFullscreen();
    }),
    // regular sites have no next episode or captions to switch
    nextEpisode: () => {},
    toggleCaptions: () => {}
});

// registered only while a video is activated
const onKeydown = (event: KeyboardEvent) => {
    if (!active || clicked_outside_video || isEditing(event.target as HTMLElement)) return;

    const action = getAction(event);
    if (!action) return;

    runPlayerAction(action, active.player, offsets);
    if (PREVENT_SCROLLING.has(action.name)) event.preventDefault();
    if (STOP_SITE_HANDLING.has(action.name)) event.stopImmediatePropagation();
};

const FULLSCREEN_EVENTS = [
    'fullscreenchange',
    'webkitfullscreenchange'
];

const PREVENT_SCROLLING = new Set([
    'togglePlay',
    'jumpToStart',
    'jumpToEnd'
]);

const STOP_SITE_HANDLING = new Set([
    'seekForward',
    'seekBackward',
    'speedUp',
    'speedDown',
    'speedReset',
    'volumeUp',
    'volumeDown',
    'jumpToStart',
    'jumpToEnd'
]);

const toggleUnlessSiteDoes = (signal: AbortSignal, target: EventTarget, event_names: string[], toggle: () => void) => {
    const timer = setTimeout(() => {
        if (!signal.aborted) toggle();
    }, SITE_HANDLE_DELAY);

    for (const name of event_names) {
        target.addEventListener(name, () => clearTimeout(timer), {
            capture: true,
            once: true,
            signal
        });
    }
};

const isEditing = (element: HTMLElement) => {
    return element.nodeName == 'INPUT' || element.contentEditable == 'true'
};


// ==== 3. Messages ====

// background worker: Player Assistant turned on or off in this tab, which switches the toolbar icon
const reportActive = (on: boolean) => {
    chrome.runtime.sendMessage<ActiveMessage>({
        msg: 'action',
        value: on ? 'on' : 'off'
    });
};

// popup: the popup asks every frame; a frame without an activated video stays silent
chrome.runtime.onMessage.addListener((message: AskMessage, sender, sendResponse) => {
    if (message.msg == 'ask' && active) sendResponse(getStatus(active.player));
});


// ==== 4. Init ====

keepOffsetsUpToDate();
