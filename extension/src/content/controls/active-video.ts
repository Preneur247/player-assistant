// The tab's controlled video: one at a time, in whichever frame turned one on last. Everything that turns a video on or
// off, or runs a shortcut on it, goes through this file, so no other needs to know which frame it is in.
//   1. This frame's video   turned on and off, also off by itself once the page removes or hides it; none turns on while
//                           the user has excluded the site
//   2. Out of view          off once scrolled out of view and on again once back, as the popup's setting allows
//   3. The tab's video      by way of the background worker: which frame has it, and the shortcuts pressed in the others;
//                           what each message says is listed in shared/messages.ts
//   4. Start                startActiveVideo


import { runPlayerAction } from './players/player.ts';
import type { Action, CreatePlayer, Player } from './players/player.ts';
import { isSiteExcluded } from './site.ts';
import { getIframes } from '../utils/shadow-roots.ts';
import { isOlder } from '../../shared/messages.ts';
import type { ActiveFrame, ActiveFrameMessage, ActiveMessage, CheckMessage, FindVideoMessage, RunMessage } from '../../shared/messages.ts';
import { settings } from '../../shared/settings.ts';


// ==== 1. This frame's video ====

interface ActiveVideo {
    video: HTMLVideoElement;
    player: Player;
    listeners: AbortController; // every listener for this video is registered with it
}

let createPlayer: CreatePlayer; // the site's
let active: ActiveVideo | null = null; // null until a video is clicked or plays, and once it is turned off

// lets the video go without reporting it, for when another video takes over; a video waiting to scroll back is let go
// too
const releaseVideo = () => {
    active?.listeners.abort();
    active = null;
    forgetScrolledOut();
};

const deactivateVideo = () => {
    const was_active = active !== null; // one waiting to scroll back is off already
    releaseVideo();
    if (was_active) reportTurnedOff();
};

// when this frame's videos last turned on, and when a click outside any video last turned them off
const turned_on_at = new WeakMap<HTMLVideoElement, number>();
let dismissed_at = 0;

// off because the user clicked outside any video; on an excluded site such a click says nothing about the videos
export const dismissVideo = () => {
    if (isSiteExcluded()) return;
    dismissed_at = performance.now();
    deactivateVideo();
};

// whether the user has clicked outside since the video last turned on
export const isDismissed = (video: HTMLVideoElement) => (turned_on_at.get(video) ?? 0) < dismissed_at;

// once the page removes or hides it, as YouTube does going home; a video scrolled out of view is still shown
const deactivateIfGone = () => {
    if (active && (!active.video.isConnected || !active.video.checkVisibility())) deactivateVideo();
};

// once the user excludes the site
export const deactivateIfExcluded = () => {
    if (isSiteExcluded()) deactivateVideo();
};

// this frame's video, for when it is asked for: one hidden along with its iframe has not noticed yet
export const getActive = () => {
    deactivateIfGone();
    return active;
};

// hides the focus ring, which Chrome draws around a clicked video that has controls once a key is pressed, until
// the video is released
const hideOutline = (video: HTMLVideoElement, signal: AbortSignal) => {
    const site_outline = video.style.outline;
    video.style.setProperty('outline', 'none', 'important');
    signal.addEventListener('abort', () => { video.style.outline = site_outline; });
};

// the video takes over from the active one, or from one waiting to scroll back, if it is another; the tab stays on
// meanwhile, so that one goes unreported
export const activateVideo = (video: HTMLVideoElement) => {
    if (video === active?.video || isSiteExcluded()) return;
    releaseVideo();

    const listeners = new AbortController();
    active = {
        video,
        player: createPlayer(video, listeners.signal),
        listeners
    };
    turned_on_at.set(video, performance.now());
    const size_observer = new ResizeObserver(deactivateIfGone); // its size drops to 0 once removed or hidden
    size_observer.observe(video);
    listeners.signal.addEventListener('abort', () => size_observer.disconnect());
    view_observer.observe(video);
    hideOutline(video, listeners.signal);
    reportTurnedOn();
};


// ==== 2. Out of view ====

// the video turned off for scrolling out of view, turned on again once back; null after a click or another video
// turns on
let scrolled_out: HTMLVideoElement | null = null;

// watches the active video, and the one scrolled out; created in startActiveVideo, so importing this file runs nothing
let view_observer: IntersectionObserver;

// the observer reports a video once on observing it, and then each time it comes into or goes fully out of view,
// which switching tabs does not do
const onViewChange = (entries: IntersectionObserverEntry[]) => {
    for (const { target, isIntersecting } of entries) {
        if (!isIntersecting && target === active?.video && settings.activation.turn_off_when.video_out_of_view) {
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
export const checkOutOfView = () => {
    if (!active) return;
    view_observer.unobserve(active.video);
    view_observer.observe(active.video);
};


// ==== 3. The tab's video ====

// this frame, as the tab's other frames and the background worker know it. Its time is also moved on to that of a
// frame that turned on later, so it next turns on later than both, even if the clock was set back.
const own_frame: ActiveFrame = {
    id: Math.random().toString(36).slice(2),
    turned_on_at: 0
};

// the frame with the tab's controlled video, as last told; null for none
let active_frame: ActiveFrame | null = null;

const isActiveElsewhere = () => active_frame !== null && active_frame.id != own_frame.id;

const reportActive = (value: ActiveMessage['value']) => {
    chrome.runtime.sendMessage<ActiveMessage>({
        msg: 'action',
        value,
        frame: own_frame
    });
};

const reportTurnedOn = () => {
    own_frame.turned_on_at = Math.max(Date.now(), own_frame.turned_on_at + 1);
    reportActive('on');
};

const reportTurnedOff = () => reportActive('off');

// has the frame with the controlled video run a shortcut pressed in this one
const passAction = (action: Action) => {
    chrome.runtime.sendMessage<RunMessage<Action>>({
        msg: 'run',
        action
    });
};

// whenever the video may be elsewhere than this frame was told
const checkActiveFrame = () => {
    chrome.runtime.sendMessage<CheckMessage>({
        msg: 'check',
        frame: active_frame
    });
};

// While the controlled video is in another frame, this one watches its iframes: one that is removed or hidden with
// the video cannot always tell.
let iframe_listeners = new AbortController();

const watchIframes = () => {
    iframe_listeners.abort();
    iframe_listeners = new AbortController();
    const { signal } = iframe_listeners;
    if (!isActiveElsewhere()) return;

    const size_observer = new ResizeObserver((entries) => { // the size drops to 0 once removed or hidden
        if (entries.some(({ target }) => !target.checkVisibility())) checkActiveFrame();
    });
    signal.addEventListener('abort', () => size_observer.disconnect());
    for (const iframe of getIframes()) {
        size_observer.observe(iframe);
        iframe.addEventListener('load', checkActiveFrame, { signal }); // shows another page
    }
};

// of two frames that turn on together, each hears of the other, and only the earlier lets go
const giveWayTo = (frame: ActiveFrame) => {
    if (getActive() && isOlder(frame, own_frame)) return;
    releaseVideo();
    own_frame.turned_on_at = Math.max(own_frame.turned_on_at, frame.turned_on_at);
};

const onActiveFrame = (frame: ActiveFrame | null) => {
    const is_news = frame?.id != active_frame?.id;
    active_frame = frame;
    if (frame && isActiveElsewhere()) giveWayTo(frame);
    if (is_news) watchIframes();
};

export const isTabActive = () => active !== null || isActiveElsewhere();

// runs a shortcut on the tab's controlled video, whichever frame it is in
export const runAction = (action: Action) => {
    if (active) runPlayerAction(action, active.player, settings.shortcut.steps);
    else passAction(action);
};

const onMessage = (message: ActiveFrameMessage | FindVideoMessage | RunMessage<Action>, sender: chrome.runtime.MessageSender, sendResponse: (frame: ActiveFrame) => void) => {
    if (message.msg == 'active_frame') return onActiveFrame(message.frame);
    if (!getActive()) return; // the others are for the frame with the video

    if (message.msg == 'run') runAction(message.action);
    else if (message.msg == 'find_video') sendResponse(own_frame);
};


// ==== 4. Start ====

export const startActiveVideo = (site_player: CreatePlayer) => {
    createPlayer = site_player;
    view_observer = new IntersectionObserver(onViewChange);
    chrome.runtime.onMessage.addListener(onMessage);

    // an iframe may load after the video was turned on; the page itself comes before any video in it
    if (window !== window.parent) checkActiveFrame();

    // a page that goes away, as one in an iframe the site removes, and one the browser kept and shows again on going
    // back, with its video still on but the tab's icon reset
    window.addEventListener('pagehide', () => {
        if (getActive()) reportTurnedOff();
    });
    window.addEventListener('pageshow', (event) => {
        if (event.persisted && getActive()) reportTurnedOn();
    });
};
