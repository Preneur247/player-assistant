// Content script for regular sites, in every frame. Which video is active is decided in activation.ts.
//   1. Shortcuts    the active <video> as a Player, controlled by the keys
//   2. Init         runs last, once every section above is defined


import { getActivePlayer, startActivation } from './activation.ts';
import { getAction, isScrollingKey, isStandardKey, runPlayerAction } from './shortcuts.ts';
import { settings } from '../shared/settings.ts';
import type { Player } from './shortcuts.ts';

// ms to wait before toggling on our own, so the site can handle the key first
const STANDARD_KEY_DELAY = 300;


// ==== 1. Shortcuts ====

// Time in seconds, volume in whole percent; changing the volume also unmutes the video. The toggles wait for the
// site's own shortcut first; `signal` is aborted once the video is released.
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
        if (document.fullscreenElement) document.exitFullscreen();
        else video.requestFullscreen();
    })
});

const onKeydown = (event: KeyboardEvent) => {
    const player = getActivePlayer();
    if (!player) return;

    const action = getAction(event);
    if (!action) return;

    runPlayerAction(action, player, settings.steps);
    if (isScrollingKey(event)) event.preventDefault();
    if (!isStandardKey(event)) {
        event.preventDefault(); // or the browser sends the site a keypress too
        event.stopImmediatePropagation();
    }
};

const FULLSCREEN_EVENTS = [
    'fullscreenchange',
    'webkitfullscreenchange'
];

const toggleUnlessSiteDoes = (signal: AbortSignal, target: EventTarget, event_names: string[], toggle: () => void) => {
    const timer = setTimeout(() => {
        if (!signal.aborted) toggle();
    }, STANDARD_KEY_DELAY);

    for (const name of event_names) {
        target.addEventListener(name, () => clearTimeout(timer), {
            capture: true,
            once: true,
            signal
        });
    }
};


// ==== 2. Init ====

window.addEventListener('keydown', onKeydown, true);
startActivation({ createPlayer: html5Player });
