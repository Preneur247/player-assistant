// Turns on the video at the clicked point, whichever frame holds it, and off for a click outside any video, as the
// popup's setting allows. The clicked frame, which is in front, looks first; without a video there it passes the click
// on, and every other frame does the same.
//   1. Finding the video   at a point in this frame
//   2. Other frames        the same point in the frame around this one, and in the iframes in it
//   3. Clicks              the user's, and those other frames pass on
//   4. Start               startClickActivation


import { activateVideo, dismissVideo } from '../controls/active-video.ts';
import { getIframes, getShadowRoot } from '../utils/shadow-roots.ts';
import { settings } from '../../shared/settings.ts';


// the clicked point, from the frame's top-left corner
interface Click {
    x: number;
    y: number;
}


// ==== 1. Finding the video ====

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


// ==== 2. Other frames ====

// Only the frame the user clicks in gets the click, so it is passed on as a window message, from frame to frame, since
// each knows only where its own iframes are.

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
const passClick = (click: Click, elements: Element[], passed_by: MessageEventSource | null) => {
    for (const iframe of getIframes()) {
        if (!iframe.contentWindow || iframe.contentWindow === passed_by) continue;
        send(iframe.contentWindow, elements.includes(iframe) ? toIframePoint(click, iframe) : OUTSIDE);
    }
    if (window.parent !== window && window.parent !== passed_by) send(window.parent, click);
};


// ==== 3. Clicks ====

// `passed_by`: the frame that passed the click on, null when the click landed in this one
const handleClick = (click: Click, passed_by: MessageEventSource | null) => {
    const elements = getElementsAt(document, click.x, click.y);
    const clicked_video = findClickedVideo(elements, click);
    if (clicked_video) {
        activateVideo(clicked_video);
        return;
    }

    if (settings.activation.turn_off_when.click_outside_video) dismissVideo(); // so the keys reach the page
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

// a click another frame passed on, kept from the page's own listeners
const onWindowMessage = (event: MessageEvent) => {
    if (event.data?.channel !== CHANNEL) return;
    event.stopImmediatePropagation();
    if (!event.source) return; // the page removed the frame

    const click: PassedClick = event.data;
    if (event.source === window.parent) return handleClick(click, event.source);
    const iframe = getIframes().find(({ contentWindow }) => contentWindow === event.source);
    if (iframe) handleClick(toPagePoint(click, iframe), event.source);
};


// ==== 4. Start ====

export const startClickActivation = () => {
    window.addEventListener('click', onClick, true);
    window.addEventListener('message', onWindowMessage, true);
};
