// Every message this frame sends and gets, so that the frames of a tab control one video together, whichever of them has
// it and whichever the user clicks or types in; what each message says is listed in shared/messages.ts.
//   1. Iframes            the iframes in this frame, and a point in one
//   2. Clicks             from frame to frame, as window messages, since each knows only where its own iframes are
//   3. Controlled video   by way of the background worker: which frame has it, and the shortcuts pressed in the others
//   4. Start              startMessages, and what is done with each message


import { getShadowRoots } from './shadow-roots.ts';
import type { Action } from './shortcuts.ts';
import { isOlder } from '../shared/messages.ts';
import type { ActiveFrame, ActiveFrameMessage, ActiveMessage, CheckMessage, FindVideoMessage, GetStatusMessage, RunMessage, Status } from '../shared/messages.ts';


// the clicked point, from the frame's top-left corner
export interface Click {
    x: number;
    y: number;
}


// ==== 1. Iframes ====

// every iframe in this frame, also inside shadow roots
export const getIframes = (): HTMLIFrameElement[] =>
    [document, ...getShadowRoots()].flatMap((root) => [...root.querySelectorAll('iframe')]);

// where the iframe's content starts on this page, inside its border and padding, and how much the page scales it
const getContentBox = (iframe: HTMLIFrameElement) => {
    const rect = iframe.getBoundingClientRect();
    const style = getComputedStyle(iframe);
    const scale_x = rect.width / iframe.offsetWidth;
    const scale_y = rect.height / iframe.offsetHeight;
    return {
        left: rect.left + (iframe.clientLeft + parseFloat(style.paddingLeft)) * scale_x,
        top: rect.top + (iframe.clientTop + parseFloat(style.paddingTop)) * scale_y,
        scale_x,
        scale_y
    };
};

const toIframePoint = (click: Click, iframe: HTMLIFrameElement): Click => {
    const { left, top, scale_x, scale_y } = getContentBox(iframe);
    return {
        x: (click.x - left) / scale_x,
        y: (click.y - top) / scale_y
    };
};

const toPagePoint = (click: Click, iframe: HTMLIFrameElement): Click => {
    const { left, top, scale_x, scale_y } = getContentBox(iframe);
    return {
        x: left + click.x * scale_x,
        y: top + click.y * scale_y
    };
};


// ==== 2. Clicks ====

// Only the frame the user clicks in gets the click, so one without a video there passes it on, and every other frame
// looks at the same point.

// sent between a frame and an iframe in it; the point is always the one within the iframe, which cannot tell where
// on the page it is
interface PassedClick extends Click {
    channel: typeof CHANNEL;
}

const CHANNEL = 'player-assistant-click';

const send = (target: Window, { x, y }: Click) => {
    const message: PassedClick = {
        channel: CHANNEL,
        x,
        y
    };
    target.postMessage(message, '*');
};

// a point no element is at, for an iframe the click is not in
const OUTSIDE: Click = {
    x: -1,
    y: -1
};

// Passes a click on to the frame around this one and to every iframe in it, but not back to `passed_by`, the frame
// it came from. `elements`: those at the click's point.
export const passClick = (click: Click, elements: Element[], passed_by: MessageEventSource | null) => {
    for (const iframe of getIframes()) {
        if (!iframe.contentWindow || iframe.contentWindow === passed_by) continue;
        send(iframe.contentWindow, elements.includes(iframe) ? toIframePoint(click, iframe) : OUTSIDE);
    }
    if (window.parent !== window && window.parent !== passed_by) send(window.parent, click);
};

// a click another frame passed on, kept from the page's own listeners
const onWindowMessage = (event: MessageEvent) => {
    if (event.data?.channel !== CHANNEL) return;
    event.stopImmediatePropagation();
    if (!event.source) return; // the page removed the frame

    const click: PassedClick = event.data;
    if (event.source === window.parent) return own_video.onPassedClick(click, event.source);
    const iframe = getIframes().find(({ contentWindow }) => contentWindow === event.source);
    if (iframe) own_video.onPassedClick(toPagePoint(click, iframe), event.source);
};


// ==== 3. Controlled video ====

// this frame, as the tab's other frames and the background worker know it. Its time is also moved on to that of a
// frame that turned on later, so it next turns on later than both, even if the clock was set back.
const own_frame: ActiveFrame = {
    id: Math.random().toString(36).slice(2),
    turned_on_at: 0
};

// the frame with the tab's controlled video, as last told; null for none
let active_frame: ActiveFrame | null = null;

export const isActiveElsewhere = () => active_frame !== null && active_frame.id != own_frame.id;

const reportActive = (value: ActiveMessage['value']) => {
    chrome.runtime.sendMessage<ActiveMessage>({
        msg: 'action',
        value,
        frame: own_frame
    });
};

export const reportTurnedOn = () => {
    own_frame.turned_on_at = Math.max(Date.now(), own_frame.turned_on_at + 1);
    reportActive('on');
};

export const reportTurnedOff = () => reportActive('off');

// has the frame with the controlled video run a shortcut pressed in this one
export const passAction = (action: Action) => {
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
    if (own_video.isActive() && isOlder(frame, own_frame)) return;
    own_video.releaseVideo();
    own_frame.turned_on_at = Math.max(own_frame.turned_on_at, frame.turned_on_at);
};

const onActiveFrame = (frame: ActiveFrame | null) => {
    const is_news = frame?.id != active_frame?.id;
    active_frame = frame;
    if (frame && isActiveElsewhere()) giveWayTo(frame);
    if (is_news) watchIframes();
};


// ==== 4. Start ====

// what activation.ts supplies: this frame's own video, and what to do with a click
interface OwnVideo {
    isActive: () => boolean;
    releaseVideo: () => void; // without reporting it
    runAction: (action: Action) => void;
    getStatus: () => Status;
    onPassedClick: (click: Click, passed_by: MessageEventSource) => void;
}

let own_video: OwnVideo;

const onMessage = (message: ActiveFrameMessage | FindVideoMessage | GetStatusMessage | RunMessage<Action>, sender: chrome.runtime.MessageSender, sendResponse: (answer: ActiveFrame | Status) => void) => {
    if (message.msg == 'active_frame') return onActiveFrame(message.frame);
    if (!own_video.isActive()) return; // the others are for the frame with the video

    if (message.msg == 'run') own_video.runAction(message.action);
    else if (message.msg == 'find_video') sendResponse(own_frame);
    else if (message.msg == 'get_status') sendResponse(own_video.getStatus());
};

export const startMessages = (video: OwnVideo) => {
    own_video = video;
    window.addEventListener('message', onWindowMessage, true);
    chrome.runtime.onMessage.addListener(onMessage);

    // an iframe may load after the video was turned on; the page itself comes before any video in it
    if (window !== window.parent) checkActiveFrame();

    // a page that goes away, as one in an iframe the site removes, and one the browser kept and shows again on going
    // back, with its video still on but the tab's icon reset
    window.addEventListener('pagehide', () => {
        if (own_video.isActive()) reportTurnedOff();
    });
    window.addEventListener('pageshow', (event) => {
        if (event.persisted && own_video.isActive()) reportTurnedOn();
    });
};
