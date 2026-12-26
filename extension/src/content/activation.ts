// Which video Player Assistant controls, for both site scripts: on once clicked or playing, one per tab, until the
// page removes or hides it, or, as the popup's settings allow, a click outside it or it scrolls out of view.
// Importing this file runs nothing: a site script calls startActivation in Init with its player, and reads the
// active one with getActivePlayer, or runs a shortcut with runAction, whichever frame the video is in.
//   1. Active            the controlled video, turned on and off; every way of turning it on or off below goes through it
//   2. Click activation  on for the clicked video, whichever frame it is in, off for a click outside any video, as the
//                        popup's setting allows
//   3. Auto activation   on for a video that starts playing, as the popup's setting allows
//   4. Out of view       off once scrolled out of view and on again once back, as the popup's setting allows
//   5. Start             startActivation, which starts all of these and keeps the settings up to date
// Every message to and from other scripts goes through frames.ts.


import { getStatus } from './status.ts';
import { isActiveElsewhere, passAction, passClick, reportTurnedOff, reportTurnedOn, startMessages } from './frames.ts';
import { getShadowRoot, listenForShadowRoots } from './shadow-roots.ts';
import { runPlayerAction } from './shortcuts.ts';
import type { Click } from './frames.ts';
import type { Action, Player } from './shortcuts.ts';
import { keepSettingsUpToDate, settings } from '../shared/settings.ts';

// what a site script supplies: its player for a video, set up with listeners on `signal`, which is aborted once the
// video is released
export interface Site {
    createPlayer: (video: HTMLVideoElement, signal: AbortSignal) => Player;
}


// ==== 1. Active ====

interface ActiveVideo {
    video: HTMLVideoElement;
    player: Player;
    listeners: AbortController; // every listener for this video is registered with it
}

let site: Site;
let active: ActiveVideo | null = null; // null until a video is clicked or plays, and after a click outside

export const getActivePlayer = () => active?.player ?? null;

export const isTabActive = () => active !== null || isActiveElsewhere();

// runs a shortcut on the tab's controlled video, whichever frame it is in
export const runAction = (action: Action) => {
    if (active) runPlayerAction(action, active.player, settings.steps);
    else passAction(action);
};

// lets the video go without reporting it, for when a video in another frame takes over; a video waiting to scroll
// back is let go too
const releaseVideo = () => {
    active?.listeners.abort();
    active = null;
    forgetScrolledOut();
};

const deactivateVideo = () => {
    releaseVideo();
    reportTurnedOff();
};

// once the page removes or hides it, as YouTube does going home; a video scrolled out of view is still shown
const deactivateIfGone = () => {
    if (active && (!active.video.isConnected || !active.video.checkVisibility())) deactivateVideo();
};

// for when another script asks: a video hidden along with its iframe has not noticed yet
const isActive = () => {
    deactivateIfGone();
    return active !== null;
};

// hides the focus ring, which Chrome draws around a clicked video that has controls once a key is pressed, until
// the video is released
const hideOutline = (video: HTMLVideoElement, signal: AbortSignal) => {
    const site_outline = video.style.outline;
    video.style.setProperty('outline', 'none', 'important');
    signal.addEventListener('abort', () => { video.style.outline = site_outline; });
};

// the video takes over from the active one, or from one waiting to scroll back, if it is another
const activateVideo = (video: HTMLVideoElement) => {
    if (video === active?.video) return;
    if (active) deactivateVideo();
    forgetScrolledOut();

    const listeners = new AbortController();
    active = {
        video,
        player: site.createPlayer(video, listeners.signal),
        listeners
    };
    const size_observer = new ResizeObserver(deactivateIfGone); // its size drops to 0 once removed or hidden
    size_observer.observe(video);
    listeners.signal.addEventListener('abort', () => size_observer.disconnect());
    view_observer.observe(video);
    hideOutline(video, listeners.signal);
    reportTurnedOn();
};


// ==== 2. Click activation ====

// A click turns on the video at its point, whichever frame holds it. The clicked frame, which is in front, looks
// first; without a video there it passes the click on, and every other frame does the same.

const isWithin = ({ x, y }: Click, rect: DOMRect) =>
    rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;

// every element at the point, topmost first, those inside a shadow root before the element holding it
const getElementsAt = (root: DocumentOrShadowRoot & Node, x: number, y: number): Element[] =>
    root.elementsFromPoint(x, y)
        .filter((element) => element.getRootNode() == root) // a shadow root also lists the elements around it
        .flatMap((element) => {
            const shadow_root = getShadowRoot(element);
            return shadow_root ? [...getElementsAt(shadow_root, x, y), element] : [element];
        });

// the clicked <video>, also when the click lands on an element holding exactly one video; undefined if none
const findClickedVideo = (elements: Element[], click: Click) => {
    for (const element of elements) {
        const videos = element.tagName == 'VIDEO'
            ? [element as HTMLVideoElement]
            : element.getElementsByTagName('video');
        if (videos.length == 1 && isWithin(click, videos[0].getBoundingClientRect())) return videos[0];
    }
};

// as the setting allows, a click outside any video turns off, so the keys reach the page, and keeps a video
// scrolled out of view off
const onClickOutside = () => {
    if (!settings.turn_off_when.click_outside_video) return;
    if (active) deactivateVideo();
    else forgetScrolledOut();
};

// `passed_by`: the frame that passed the click on, null when the click landed in this one
const handleClick = (click: Click, passed_by: MessageEventSource | null) => {
    const elements = getElementsAt(document, click.x, click.y);
    const clicked_video = findClickedVideo(elements, click);
    if (clicked_video) {
        activateVideo(clicked_video);
        return;
    }

    onClickOutside();
    passClick(click, elements, passed_by);
};

// clicks a page script makes are not the user's, and one made by pressing a button with a key, which has no click
// count, is not at a point the user chose
const onClick = (event: MouseEvent) => {
    if (!event.isTrusted || event.detail == 0) return;
    handleClick({
        x: event.clientX,
        y: event.clientY
    }, null);
};

const startClickActivation = () => window.addEventListener('click', onClick, true);


// ==== 3. Auto activation ====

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
const startAutoActivation = () => {
    listenForPlaying(window);
    listenForShadowRoots(listenForPlaying);
};


// ==== 4. Out of view ====

// the video turned off for scrolling out of view, turned on again once back; null after a click or another video
// turns on
let scrolled_out: HTMLVideoElement | null = null;

// watches the active video, and the one scrolled out; created in startOutOfView, so importing this file runs nothing
let view_observer: IntersectionObserver;

// the observer reports a video once on observing it, and then each time it comes into or goes fully out of view,
// which switching tabs does not do
const onViewChange = (entries: IntersectionObserverEntry[]) => {
    for (const { target, isIntersecting } of entries) {
        if (!isIntersecting && target === active?.video && settings.turn_off_when.video_out_of_view) {
            deactivateVideo();
            scrolled_out = target as HTMLVideoElement;
            view_observer.observe(target);
        } else if (isIntersecting && target === scrolled_out) {
            activateVideo(scrolled_out);
        }
    }
};

const forgetScrolledOut = () => {
    scrolled_out = null;
    view_observer.disconnect();
};

// observing the active video again reports where it is now, so turning the setting on turns off one out of view
const checkOutOfView = () => {
    if (!active) return;
    view_observer.unobserve(active.video);
    view_observer.observe(active.video);
};

const startOutOfView = () => {
    view_observer = new IntersectionObserver(onViewChange);
};


// ==== 5. Start ====

// auto activation starts once the settings are read, so that a video already playing is not turned on against them
export const startActivation = async (site_script: Site) => {
    site = site_script;
    startOutOfView();
    startClickActivation();
    startMessages({
        isActive,
        releaseVideo,
        runAction,
        getStatus: () => getStatus(active!.player, active!.video),
        onPassedClick: handleClick
    });
    await keepSettingsUpToDate(checkOutOfView);
    startAutoActivation();
};
