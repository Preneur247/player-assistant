// Main-world script, in every frame: tells the content script where to look for new shadow roots, which the browser
// does not. A page makes one in two ways, and both are followed here, since only the page's own world sees them:
//   1. Attached by a script   attachShadow: told once a video in it plays, so a page of many components costs nothing
//   2. Declared in HTML       setHTMLUnsafe: told at once; those in the page's own HTML, the content script finds itself
// The functions are wrapped in proxies, which still look like the browser's own.
import { SHADOW_ROOT_EVENT } from './shadow-roots.ts';


// returns whether the content script heard it, which it does not before it has started or while the place is not in
// the page
const tell = (place: Element | ShadowRoot) => !place.dispatchEvent(new Event(SHADOW_ROOT_EVENT, {
    composed: true, // leaves the shadow roots around the place
    cancelable: true // the content script cancels it to answer
}));


// ==== 1. Attached by a script ====

// `play` comes before `playing`, so the content script listens in time for that; `timeupdate`, a few times a second,
// tells again about a video that nobody heard of yet
const PLAY_EVENTS = ['play', 'timeupdate'];

const onPlay = ({ target, currentTarget }: Event) => {
    const shadow_root = currentTarget as ShadowRoot;
    if (!(target instanceof HTMLVideoElement) || !tell(shadow_root)) return;
    for (const name of PLAY_EVENTS) shadow_root.removeEventListener(name, onPlay, true);
};

Element.prototype.attachShadow = new Proxy(Element.prototype.attachShadow, {
    apply: (attachShadow, host, args) => {
        const shadow_root: ShadowRoot = Reflect.apply(attachShadow, host, args);
        for (const name of PLAY_EVENTS) shadow_root.addEventListener(name, onPlay, true);
        return shadow_root;
    }
});


// ==== 2. Declared in HTML ====

for (const prototype of [Element.prototype, ShadowRoot.prototype]) {
    if (!prototype.setHTMLUnsafe) continue; // before Chrome 124
    prototype.setHTMLUnsafe = new Proxy(prototype.setHTMLUnsafe, {
        apply: (setHTMLUnsafe, place, args) => {
            Reflect.apply(setHTMLUnsafe, place, args);
            tell(place);
        }
    });
}
