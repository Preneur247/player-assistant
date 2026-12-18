// Content script for regular sites, in every frame. Which video is active is decided in shared/activation.ts.
//   1. Shortcuts    the active <video> as a Player, controlled by the keys
//   2. Init         runs last, once every section above is defined
import { getActivePlayer, startActivation } from '../shared/activation.ts';
import { getAction, runPlayerAction } from '../shared/shortcuts.ts';
import { offsets, keepOffsetsUpToDate } from '../shared/offsets.ts';
import type { Player } from '../shared/shortcuts.ts';

// ms to wait before toggling on our own, so the site can handle the key first
const SITE_HANDLE_DELAY = 300;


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
        if (document.fullscreen) document.exitFullscreen();
        else video.requestFullscreen();
    }),
    // regular sites have no next episode or captions to switch
    nextEpisode: () => {},
    toggleCaptions: () => {}
});

const onKeydown = (event: KeyboardEvent) => {
    const player = getActivePlayer();
    if (!player || isEditing(event.target as HTMLElement)) return;

    const action = getAction(event);
    if (!action) return;

    runPlayerAction(action, player, offsets);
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


// ==== 2. Init ====

keepOffsetsUpToDate();
window.addEventListener('keydown', onKeydown, true);
startActivation({ createPlayer: html5Player });
