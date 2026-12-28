// Turns on a video that starts playing, as the popup's setting allows, and one that plays on once the tab's controlled
// video is gone. It never turns one off.
import { activateVideo, isDismissed, isTabActive } from '../controls/active-video.ts';
import { listenForShadowRoots } from '../utils/shadow-roots.ts';
import { settings } from '../../shared/settings.ts';


const isAllowed = (video: HTMLVideoElement) => {
    if (settings.activation.turn_on_when.video_playing == 'sound') return !video.muted && video.volume > 0;
    return settings.activation.turn_on_when.video_playing == 'any';
};

// the playing videos of which some part is in view, as last told by the observer; created in startAutoActivation, so
// importing this file runs nothing
const in_view = new WeakSet<Element>();
let view_observer: IntersectionObserver;

const onViewChange = (entries: IntersectionObserverEntry[]) => {
    for (const { target, isIntersecting } of entries) {
        if (isIntersecting) in_view.add(target);
        else in_view.delete(target);
    }
};

// not hidden by the page, and in view when the setting would turn it off for being out of it
const isShown = (video: HTMLVideoElement) =>
    video.checkVisibility() && (!settings.activation.turn_off_when.video_out_of_view || in_view.has(video));

// The videos that turned on since they started playing. Such a video does not take over again while it plays on, or two
// playing videos would keep taking over from each other: it turns on again only once no video of the tab is on, unless
// the user turned it off. A video the setting leaves off, or that is not shown, is not in the set yet, so it takes over
// once the setting allows it and it is shown.
const seen_playing = new WeakSet<HTMLVideoElement>();

const mayTurnOn = (video: HTMLVideoElement) => !seen_playing.has(video) || (!isTabActive() && !isDismissed(video));

// paused, also once it ends or is taken out of the page, or its media replaced, such as by the next item of a playlist:
// its next playback is a new start
const onStopped = ({ currentTarget }: Event) => {
    const video = currentTarget as HTMLVideoElement;
    seen_playing.delete(video);
    view_observer.unobserve(video);
    in_view.delete(video);
};

// on the video itself, since the events of one taken out of the page reach nothing else; doing it again changes nothing
const watchVideo = (video: HTMLVideoElement) => {
    video.addEventListener('pause', onStopped);
    video.addEventListener('emptied', onStopped);
    view_observer.observe(video);
};

// `playing` sees the start at once; `timeupdate`, a few times a second, also reaches a video started before the
// setting was read or before the page added it to the document, as Netflix does, or one that may turn on only later
const onPlaying = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.paused || !mayTurnOn(video)) return;

    watchVideo(video);
    if (!isAllowed(video) || !isShown(video)) return;
    seen_playing.add(video);
    activateVideo(video);
};

// media events do not bubble, but a capture listener on the window, or on a shadow root, still receives them;
// `playing` rather than `play`, which also fires when the browser then blocks the playback; one that has the
// listeners keeps them as they are
const listenForPlaying = (target: Window | ShadowRoot) => {
    target.addEventListener('playing', onPlaying, true);
    target.addEventListener('timeupdate', onPlaying, true);
};

// media events never leave a shadow root, so each gets the listeners itself
export const startAutoActivation = () => {
    view_observer = new IntersectionObserver(onViewChange);
    listenForPlaying(window);
    listenForShadowRoots(listenForPlaying);
};
