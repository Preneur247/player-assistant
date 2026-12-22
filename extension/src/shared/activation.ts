// Which video Player Assistant controls, for both site scripts: on once clicked or playing, one per tab, until the
// page removes or hides it, or, as the popup's settings allow, a click outside it or it scrolls out of view.
// Importing this file runs nothing: a site script calls startActivation in Init with its player, and reads the
// active one with getActivePlayer.
//   1. Active            the controlled video, turned on and off; every way of turning it on or off below goes through it
//   2. Click activation  on for the clicked video, off for a click outside any video, as the popup's setting allows
//   3. Auto activation   on for a video that starts playing, as the popup's setting allows
//   4. Out of view       off once scrolled out of view and on again once back, as the popup's setting allows
//   5. Messages          with the background worker and the popup
//   6. Start             startActivation, which starts every way and the messages
import { getStatus } from './status.ts';
import type { Player } from './shortcuts.ts';
import type { ActiveMessage, ReleaseMessage } from '../background/background.ts';
import type { AskMessage } from '../popup/popup.ts';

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

// lets the video go without reporting it, for when a video in another frame takes over; a video waiting to scroll
// back is let go too
const releaseVideo = () => {
    active?.listeners.abort();
    active = null;
    forgetScrolledOut();
};

const deactivateVideo = () => {
    releaseVideo();
    reportActive(false);
};

// once the page removes or hides it, as YouTube does going home; a video scrolled out of view is still shown
const deactivateIfGone = () => {
    if (active && (!active.video.isConnected || !active.video.checkVisibility())) deactivateVideo();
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
    reportActive(true);
};


// ==== 2. Click activation ====

const isWithin = (x: number, y: number, rect: DOMRect) =>
    rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom;

// every element under the pointer, topmost first, those inside an open shadow root before the element holding it
const getElementsAt = (root: DocumentOrShadowRoot & Node, x: number, y: number): Element[] =>
    root.elementsFromPoint(x, y)
        .filter((element) => element.getRootNode() == root) // a shadow root also lists the elements around it
        .flatMap((element) => element.shadowRoot ? [...getElementsAt(element.shadowRoot, x, y), element] : [element]);

// the clicked <video>, also when the click lands on an element holding exactly one video; null if none
const findClickedVideo = (event: MouseEvent) => {
    const document = (event.target as Element).ownerDocument;
    for (const element of getElementsAt(document, event.clientX, event.clientY)) {
        const videos = element.tagName == 'VIDEO'
            ? [element as HTMLVideoElement]
            : element.getElementsByTagName('video');
        if (videos.length == 1 && isWithin(event.clientX, event.clientY, videos[0].getBoundingClientRect())) return videos[0];
    }
    return null;
};

// "Click outside the video" in the popup's Settings, stored under this key
export const DEFAULT_OFF_CLICK_OUTSIDE = true;

let off_click_outside = DEFAULT_OFF_CLICK_OUTSIDE;

const loadOffClickOutside = async () => {
    ({ off_click_outside } = await chrome.storage.sync.get({ off_click_outside: DEFAULT_OFF_CLICK_OUTSIDE }));
};

// as the setting allows, a click outside any video turns off, so the keys reach the page, and keeps a video
// scrolled out of view off; clicks a page script makes are not the user's
const onClick = (event: MouseEvent) => {
    if (!event.isTrusted) return;

    const clicked_video = findClickedVideo(event);
    if (clicked_video) activateVideo(clicked_video);
    else if (!off_click_outside) return;
    else if (active) deactivateVideo();
    else forgetScrolledOut();
};

const startClickActivation = () => {
    chrome.storage.sync.onChanged.addListener(loadOffClickOutside);
    loadOffClickOutside();
    // a content script may start after the page's load event
    if (document.readyState == 'complete') window.addEventListener('click', onClick, true);
    else window.addEventListener('load', () => window.addEventListener('click', onClick, true), true);
};


// ==== 3. Auto activation ====

// "When a video starts playing" in the popup's Settings, stored under this key: never, any video (since many sites
// start muted until the user interacts with the page), or only one with sound
export type AutoActivation = 'off' | 'any' | 'sound';
export const DEFAULT_AUTO_ACTIVATION: AutoActivation = 'any';

let auto_activation: AutoActivation = DEFAULT_AUTO_ACTIVATION;

const loadAutoActivation = async () => {
    ({ auto_activation } = await chrome.storage.sync.get({ auto_activation: DEFAULT_AUTO_ACTIVATION }));
};

const isAllowed = (video: HTMLVideoElement) => {
    if (auto_activation == 'sound') return !video.muted && video.volume > 0;
    return auto_activation == 'any';
};

// A video turns on once each time it starts playing. The set holds the videos seen playing, so one that keeps
// playing never turns on again: not at the end of a buffering stall, which fires `playing` again, nor after a
// click outside. A video the setting leaves off is not seen yet, so it turns on once the setting allows it.
const seen_playing = new WeakSet<HTMLVideoElement>();

// `playing` sees the start at once; `timeupdate`, a few times a second, also reaches a video started before this
// script or before the page added it to the document, as Netflix does, or one the setting allows only later
const onPlaying = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.paused || seen_playing.has(video) || !isAllowed(video)) return;

    seen_playing.add(video);
    activateVideo(video);
};

// paused, also once it ends, or its media replaced, such as by the next item of a playlist: its next playback
// is a new start
const onStopped = (event: Event) => {
    if (event.target instanceof HTMLVideoElement) seen_playing.delete(event.target);
};

// listens once the setting is read, so that a video already playing is not turned on against it
const startAutoActivation = async () => {
    chrome.storage.sync.onChanged.addListener(loadAutoActivation);
    await loadAutoActivation();
    // media events do not bubble, but a capture listener on the window still receives them; `playing` rather
    // than `play`, which also fires when the browser then blocks the playback
    window.addEventListener('playing', onPlaying, true);
    window.addEventListener('timeupdate', onPlaying, true);
    window.addEventListener('pause', onStopped, true);
    window.addEventListener('emptied', onStopped, true);
};


// ==== 4. Out of view ====

// "When it scrolls out of view" in the popup's Settings, stored under this key
export const DEFAULT_OFF_OUT_OF_VIEW = false;

let off_out_of_view = DEFAULT_OFF_OUT_OF_VIEW;

// the video turned off for scrolling out of view, turned on again once back; null after a click or another video
// turns on
let scrolled_out: HTMLVideoElement | null = null;

// watches the active video, and the one scrolled out; created in startOutOfView, so importing this file runs nothing
let view_observer: IntersectionObserver;

// the observer reports a video once on observing it, and then each time it comes into or goes fully out of view,
// which switching tabs does not do
const onViewChange = (entries: IntersectionObserverEntry[]) => {
    for (const { target, isIntersecting } of entries) {
        if (!isIntersecting && target === active?.video && off_out_of_view) {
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
const loadOffOutOfView = async () => {
    ({ off_out_of_view } = await chrome.storage.sync.get({ off_out_of_view: DEFAULT_OFF_OUT_OF_VIEW }));
    if (!active) return;
    view_observer.unobserve(active.video);
    view_observer.observe(active.video);
};

const startOutOfView = () => {
    view_observer = new IntersectionObserver(onViewChange);
    chrome.storage.sync.onChanged.addListener(loadOffOutOfView);
    loadOffOutOfView();
};


// ==== 5. Messages ====

// tells this frame's reports apart from the tab's other frames'
const FRAME_ID = Math.random().toString(36).slice(2);

// background worker: Player Assistant turned on or off in this tab, which switches the toolbar icon; turning on
// also has the tab's other frames release their video
const reportActive = (on: boolean) => {
    chrome.runtime.sendMessage<ActiveMessage>({
        msg: 'action',
        value: on ? 'on' : 'off',
        frame: FRAME_ID
    });
};

const onMessage = (message: AskMessage | ReleaseMessage, sender: chrome.runtime.MessageSender, sendResponse: (response: unknown) => void) => {
    // popup: the popup asks every frame; a frame without an activated video stays silent
    if (message.msg == 'ask' && active) sendResponse(getStatus(active.player, active.video));
    // background worker: another frame of the tab turned on
    else if (message.msg == 'release' && message.keep != FRAME_ID) releaseVideo();
};


// ==== 6. Start ====

export const startActivation = (site_script: Site) => {
    site = site_script;
    startOutOfView();
    startClickActivation();
    startAutoActivation();
    chrome.runtime.onMessage.addListener(onMessage);
};
