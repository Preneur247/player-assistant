'use strict';
// Content script for regular sites, in every frame.
//   1. Player       a <video> in the shape shortcuts.js expects
//   2. Activation   a click on a video hands it to Player Assistant
//   3. Shortcuts    keys control the activated video
//   4. Messages     with the background worker and the popup
// The shared files are loaded before this one; shared/storage.js keeps the offsets up to date.
const { offsets } = globalThis.PlayerAssistant.storage;
const { getAction, runPlayerAction, getStatus } = globalThis.PlayerAssistant.shortcuts;

// ms to wait before acting on our own, so the site can handle a key or settle first (sections 2 and 3)
const SITE_HANDLE_DELAY = 300;


// ==== 1. Player ====

// time in seconds, volume in whole percent; changing the volume also unmutes the video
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


// ==== 2. Activation ====

// the activated video: { video, player, listeners }, where listeners is the AbortController every listener
// for it is registered with; null until a video is clicked
let active = null;
let clicked_outside_video = true; // shortcuts are ignored after a click outside the video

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
        reportActive(false);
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

    setTimeout(() => reportActive(true), SITE_HANDLE_DELAY);
};

const onClick = (event) => {
    const clicked_video = findClickedVideo(event);
    clicked_outside_video = clicked_video === null;
    if (clicked_video && clicked_video !== active?.video) activateVideo(clicked_video);
};

window.addEventListener('load', () => {
    window.addEventListener('click', onClick, true);
});


// ==== 3. Shortcuts ====
// onKeydown is registered for each activated video in section 2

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


// ==== 4. Messages ====

// background worker: Player Assistant turned on or off in this tab, which switches the toolbar icon
const reportActive = (on) => {
    chrome.runtime.sendMessage({
        msg: 'action',
        value: on ? 'on' : 'off'
    });
};

// popup: the popup asks every frame; a frame without an activated video stays silent
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.msg == 'ask' && active) sendResponse(getStatus(active.player));
});
