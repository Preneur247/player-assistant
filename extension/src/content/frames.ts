// Passing a click between the frames of a tab: only the frame the user clicks in gets it, so one without a video there
// passes it on as a window message, and every other frame looks at the same point.
//   1. Iframes   the iframes in this frame, and a point in one
//   2. Clicks    passing a click on, and getting one


// the clicked point, from the frame's top-left corner
export interface Click {
    x: number;
    y: number;
}


// ==== 1. Iframes ====

// every iframe in this frame, also inside open shadow roots
export const getIframes = (root: ParentNode = document): HTMLIFrameElement[] =>
    [...root.querySelectorAll('*')].flatMap((element) => {
        if (element instanceof HTMLIFrameElement) return [element];
        return element.shadowRoot ? getIframes(element.shadowRoot) : [];
    });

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

// clicks other frames pass on, kept from the page's own listeners; `passed_by`: the frame a click came from
export const listenForClicks = (onPassedClick: (click: Click, passed_by: MessageEventSource) => void) => {
    window.addEventListener('message', (event) => {
        if (event.data?.channel !== CHANNEL) return;
        event.stopImmediatePropagation();
        if (!event.source) return; // the page removed the frame

        const click: PassedClick = event.data;
        if (event.source === window.parent) return onPassedClick(click, event.source);
        const iframe = getIframes().find(({ contentWindow }) => contentWindow === event.source);
        if (iframe) onPassedClick(toPagePoint(click, iframe), event.source);
    }, true);
};
