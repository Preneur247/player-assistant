// Turns on a video that starts playing, as the popup's setting allows. It never turns one off.
import { activateVideo } from '../controls/active-video.ts';
import { listenForShadowRoots } from '../utils/shadow-roots.ts';
import { settings } from '../../shared/settings.ts';


const isAllowed = (video: HTMLVideoElement) => {
    if (settings.turn_on_when.video_playing == 'sound') return !video.muted && video.volume > 0;
    return settings.turn_on_when.video_playing == 'any';
};

// A video turns on once each time it starts playing. The set holds the videos seen playing, so one that keeps
// playing never turns on again: not at the end of a buffering stall, which fires `playing` again, nor after a
// click outside. A video the setting leaves off, or the page hides, is not seen yet, so it turns on once the
// setting allows it and it is shown.
const seen_playing = new WeakSet<HTMLVideoElement>();

// `playing` sees the start at once; `timeupdate`, a few times a second, also reaches a video started before the
// setting was read or before the page added it to the document, as Netflix does, or one allowed or shown only later
const onPlaying = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.paused || seen_playing.has(video)) return;
    if (!isAllowed(video) || !video.checkVisibility()) return;

    seen_playing.add(video);
    activateVideo(video);
};

// paused, also once it ends, or its media replaced, such as by the next item of a playlist: its next playback
// is a new start
const onStopped = (event: Event) => {
    if (event.target instanceof HTMLVideoElement) seen_playing.delete(event.target);
};

// media events do not bubble, but a capture listener on the window, or on a shadow root, still receives them;
// `playing` rather than `play`, which also fires when the browser then blocks the playback; one that has the
// listeners keeps them as they are
const listenForPlaying = (target: Window | ShadowRoot) => {
    target.addEventListener('playing', onPlaying, true);
    target.addEventListener('timeupdate', onPlaying, true);
    target.addEventListener('pause', onStopped, true);
    target.addEventListener('emptied', onStopped, true);
};

// media events never leave a shadow root, so each gets the listeners itself
export const startAutoActivation = () => {
    listenForPlaying(window);
    listenForShadowRoots(listenForPlaying);
};
