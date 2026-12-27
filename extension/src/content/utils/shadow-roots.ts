// The shadow roots in this frame, open or closed: where a page component keeps its own video, iframe or text field, which
// looking through the document alone misses. Everything that looks into one goes through getShadowRoot.
//   1. Looking inside   the shadow roots there are now
//   2. New ones         listenForShadowRoots, told by shadow-root-events.ts


// ==== 1. Looking inside ====

// the tags that can have a shadow root, next to custom elements, which have a hyphen in their name
const HOST_TAGS = new Set([
    'article', 'aside', 'blockquote', 'body', 'div', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'main',
    'nav', 'p', 'section', 'span'
]);

const canHaveShadowRoot = (element: Element): element is HTMLElement =>
    (HOST_TAGS.has(element.localName) || element.localName.includes('-')) && element instanceof HTMLElement;

// The element's own shadow root, null if none. `shadowRoot` leaves out a closed one, so Chrome is asked, which is slow
// next to reading a property, so only for elements that can have one. A script still in a page after an update of the
// extension can no longer ask, and finds the open ones.
export const getShadowRoot = (element: Element): ShadowRoot | null => {
    if (!canHaveShadowRoot(element)) return null;
    return chrome.runtime?.id ? chrome.dom.openOrClosedShadowRoot(element) : element.shadowRoot;
};

// every shadow root in this frame, or in one place of it, also inside another; an element's own included
export const getShadowRoots = (place: Document | ShadowRoot | Element = document): ShadowRoot[] => {
    const shadow_roots: ShadowRoot[] = [];
    const elements = [...place.querySelectorAll('*')];
    if (place instanceof Element) elements.unshift(place);
    for (const element of elements) {
        const shadow_root = getShadowRoot(element);
        if (shadow_root) shadow_roots.push(shadow_root, ...getShadowRoots(shadow_root));
    }
    return shadow_roots;
};

// every iframe in this frame
export const getIframes = (): HTMLIFrameElement[] =>
    [document, ...getShadowRoots()].flatMap((root) => [...root.querySelectorAll('iframe')]);

// the element that has the focus inside the element's shadow root, however deep; the element itself if none
export const getFocusedInside = (element: Element): Element => {
    const focused = getShadowRoot(element)?.activeElement;
    return focused ? getFocusedInside(focused) : element;
};


// ==== 2. New ones ====

// from shadow-root-events.ts: a shadow root to listen in may be inside the event's target
export const SHADOW_ROOT_EVENT = 'player-assistant-shadow-root';

const onShadowRootEvent = (event: Event, onShadowRoot: (shadow_root: ShadowRoot) => void) => {
    event.stopImmediatePropagation(); // kept from the page
    event.preventDefault(); // heard
    getShadowRoots(event.target as Element).forEach(onShadowRoot);
};

// Calls back with every shadow root a video may play in: those the page's HTML declares, once it is read, and later
// ones as soon as a video in them plays. One can come up again.
export const listenForShadowRoots = (onShadowRoot: (shadow_root: ShadowRoot) => void) => {
    window.addEventListener(SHADOW_ROOT_EVENT, (event) => onShadowRootEvent(event, onShadowRoot), true);

    const findDeclared = () => getShadowRoots().forEach(onShadowRoot);
    if (document.readyState == 'loading') document.addEventListener('DOMContentLoaded', findDeclared, { once: true });
    else findDeclared();
};
