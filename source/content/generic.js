'use strict';
// Content script for regular sites, in every frame: clicking a video activates it, shortcuts then control it.
// shared/constants.js and shared/shortcuts.js are loaded before this file.
const { DEFAULT_OFFSETS } = globalThis.PlayerAssistant.constants;
const { getAction, runPlayerAction, getStatus } = globalThis.PlayerAssistant.shortcuts;

// ms to wait before toggling fullscreen, mute or playback ourselves, since many sites handle these keys too
const SITE_HANDLE_DELAY = 300;

// keys whose browser default, scrolling the page, must not run
const PREVENT_SCROLLING = new Set(['togglePlay', 'jumpToStart', 'jumpToEnd']);

// keys the site must not handle as well; the toggles and number keys are left to it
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

// ---- state ----

// the activated video: { video, player, listeners }, where listeners is the AbortController every listener
// for it is registered with; null until a video is clicked
let active = null;
let clicked_outside_video = true; // shortcuts are ignored after a click outside the video
let offsets = { ...DEFAULT_OFFSETS }; // time in seconds, volume in whole percent

// ---- player adapter ----

// A <video> in the shape shortcuts.js expects: time in seconds, volume in whole percent.
// Changing the volume also unmutes the video.
const html5Player = (video) => ({
    getTime: () => video.currentTime,
    seek: (seconds) => { video.currentTime = seconds; },
    getDuration: () => video.duration,
    getSpeed: () => video.playbackRate,
    setSpeed: (speed) => { video.playbackRate = speed; },
    getVolume: () => Math.round(video.volume * 100),
    setVolume: (percent) => {
        if (video.muted) video.muted = false;
        video.volume = percent / 100;
    }
});

// ---- shortcuts ----

// Runs `toggle` after SITE_HANDLE_DELAY unless one of `event_names` fires on `target` first, which means the site
// handled the key itself. Dropped if another video is activated meanwhile.
const toggleUnlessSiteDoes = (target, event_names, toggle) => {
    const { signal } = active.listeners;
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

// keys this script handles itself instead of through runPlayerAction
const TOGGLES = Object.freeze({
    toggleFullscreen: ({ video }) => toggleUnlessSiteDoes(document, ['fullscreenchange', 'webkitfullscreenchange'], () => {
        if (document.fullscreen) document.exitFullscreen();
        else video.requestFullscreen();
    }),
    toggleMute: ({ video }) => toggleUnlessSiteDoes(video, ['volumechange'], () => {
        video.muted = !video.muted;
    }),
    togglePlay: ({ video }) => toggleUnlessSiteDoes(video, ['play', 'pause'], () => {
        if (video.paused) video.play();
        else video.pause();
    })
});

const isEditing = (element) => element.nodeName == 'INPUT' || element.contentEditable == 'true';

const onKeydown = (event) => {
    if (clicked_outside_video || isEditing(event.target)) return;

    const action = getAction(event);
    if (!action) return;

    if (Object.hasOwn(TOGGLES, action.name)) TOGGLES[action.name](active);
    else if (!runPlayerAction(action, active.player, offsets)) return; // Netflix-only actions

    if (PREVENT_SCROLLING.has(action.name)) event.preventDefault();
    if (STOP_SITE_HANDLING.has(action.name)) event.stopImmediatePropagation();
};

// ---- activating a video ----

const isWithin = (x, y, rect) => rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;

// the clicked <video>, also when the click lands on an element holding exactly one video; null if none
const findClickedVideo = (event) => {
    for (const element of event.target.ownerDocument.elementsFromPoint(event.clientX, event.clientY)) {
        const videos = element.tagName == 'VIDEO' ? [element] : element.getElementsByTagName('video');
        if (videos.length == 1 && isWithin(event.clientX, event.clientY, videos[0].getBoundingClientRect())) return videos[0];
    }
    return null;
};

// a video stuck before its buffered range is nudged by seeking away and back
const unstickPlayback = ({ target: video }) => {
    if (video.buffered.length > 0 && video.buffered.start(0) > video.currentTime) {
        const current_time = video.currentTime;
        video.currentTime = video.buffered.start(0);
        video.currentTime = current_time;
    }
};

const activateVideo = (video) => {
    if (active) {
        active.listeners.abort();
        chrome.runtime.sendMessage({ msg: 'action', value: 'off' });
    }

    active = {
        video,
        player: html5Player(video),
        listeners: new AbortController()
    };
    const options = {
        capture: true,
        signal: active.listeners.signal
    };
    window.addEventListener('keydown', onKeydown, options);
    video.addEventListener('progress', unstickPlayback, options);

    setTimeout(() => chrome.runtime.sendMessage({ msg: 'action', value: 'on' }), SITE_HANDLE_DELAY);
};

const onClick = (event) => {
    const clicked_video = findClickedVideo(event);
    clicked_outside_video = clicked_video === null;
    if (clicked_video && clicked_video !== active?.video) activateVideo(clicked_video);
};

// ---- offsets ----

// stored offsets, defaults for anything not stored
const loadOffsets = () => {
    chrome.storage.local.get({ ...DEFAULT_OFFSETS }, (stored) => {
        offsets = stored;
    });
};

// ---- start ----

// the popup asks every frame; only the frame with an activated video answers
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.msg == 'ask' && active) sendResponse(getStatus(active.player));
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') loadOffsets();
});
loadOffsets();

window.addEventListener('load', () => {
    window.addEventListener('click', onClick, true);
});
