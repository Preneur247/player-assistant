// The player of regular sites: the <video> itself.
import type { Player } from './player.ts';


// ms to wait before toggling on our own, so the site can handle the key first
const STANDARD_KEY_DELAY = 300;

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

// Time in seconds, volume in whole percent; changing the volume also unmutes the video. The toggles wait for the
// site's own shortcut first; `signal` is aborted once the video is released.
export const html5Player = (video: HTMLVideoElement, signal: AbortSignal): Player => ({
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
    toggleFullscreen: () => toggleUnlessSiteDoes(signal, document, ['fullscreenchange', 'webkitfullscreenchange'], () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else video.requestFullscreen();
    })
});
