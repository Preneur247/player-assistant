// The shortcut keys: a key pressed while the tab has a controlled video is read into an action, which runs on that video.
//   1. Keys       a key is read into an action
//   2. Key press  the action runs, and the key is kept from the site unless it is a standard key
//   3. Start      startShortcuts


import { isTabActive, runAction } from './active-video.ts';
import type { Action, SiteAction, SiteKeys } from './players/player.ts';
import { getFocusedInside } from '../utils/shadow-roots.ts';


// ==== 1. Keys ====

// Each key's action, by the key's position (event.code), so it works with any keyboard layout or input method.

// Standard keys: a video player's usual ones, which sites often have themselves, so they always reach the site
const STANDARD_KEYS = Object.freeze({
    Space: { name: 'togglePlay' },
    KeyM: { name: 'toggleMute' },
    KeyF: { name: 'toggleFullscreen' }
} as const);

// Assistant keys: Player Assistant's own, kept from the site. The number keys, on the top row and the
// keypad, jump to that many tenths of the video.
const ASSISTANT_KEYS = Object.freeze({
    KeyD: { name: 'seekForward' },
    KeyA: { name: 'seekBackward' },
    KeyE: { name: 'speedUp' },
    KeyQ: { name: 'speedDown' },
    KeyR: { name: 'speedReset' },
    KeyW: { name: 'volumeUp' },
    KeyS: { name: 'volumeDown' },
    Home: { name: 'jumpToStart' },
    End: { name: 'jumpToEnd' },
    Digit0: { name: 'jumpToFraction', fraction: 0 },
    Digit1: { name: 'jumpToFraction', fraction: 0.1 },
    Digit2: { name: 'jumpToFraction', fraction: 0.2 },
    Digit3: { name: 'jumpToFraction', fraction: 0.3 },
    Digit4: { name: 'jumpToFraction', fraction: 0.4 },
    Digit5: { name: 'jumpToFraction', fraction: 0.5 },
    Digit6: { name: 'jumpToFraction', fraction: 0.6 },
    Digit7: { name: 'jumpToFraction', fraction: 0.7 },
    Digit8: { name: 'jumpToFraction', fraction: 0.8 },
    Digit9: { name: 'jumpToFraction', fraction: 0.9 },
    Numpad0: { name: 'jumpToFraction', fraction: 0 },
    Numpad1: { name: 'jumpToFraction', fraction: 0.1 },
    Numpad2: { name: 'jumpToFraction', fraction: 0.2 },
    Numpad3: { name: 'jumpToFraction', fraction: 0.3 },
    Numpad4: { name: 'jumpToFraction', fraction: 0.4 },
    Numpad5: { name: 'jumpToFraction', fraction: 0.5 },
    Numpad6: { name: 'jumpToFraction', fraction: 0.6 },
    Numpad7: { name: 'jumpToFraction', fraction: 0.7 },
    Numpad8: { name: 'jumpToFraction', fraction: 0.8 },
    Numpad9: { name: 'jumpToFraction', fraction: 0.9 }
} as const);

// the keys every site shares
const SHARED_KEYS: Readonly<Record<string, Action>> = Object.freeze({
    ...STANDARD_KEYS,
    ...ASSISTANT_KEYS
});

// the shortcut keys a browser also scrolls the page with
const SCROLLING_KEYS = new Set([
    'Space',
    'Home',
    'End'
]);

// the places for entering text; a slider, such as a player's progress bar, is an input too, but takes no text
const TEXT_PLACES = 'input:not([type="range"]), textarea, select, [role="textbox"], [role="searchbox"]';

// a key that goes to a place for entering text, or into text an input method is composing, types rather than runs a
// shortcut; inside a closed shadow root, the event names only the element holding it, so the focus tells the place
const isTyping = (event: KeyboardEvent) => {
    if (event.isComposing) return true;
    const target = event.composedPath()[0];
    const place = target instanceof Element ? getFocusedInside(target) : null;
    return place instanceof HTMLElement && (place.isContentEditable || place.matches(TEXT_PLACES));
};

const applies = (action: SiteAction) => action.when ? action.when() : true;

// the site's own keys, which take over a shared one while their `when` is true
let site_keys: SiteKeys = {};

// null when the key is not a shortcut
const getAction = (event: KeyboardEvent): Action | null => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || isTyping(event)) return null;

    const site_action = site_keys[event.code];
    if (site_action && applies(site_action)) return site_action;
    return SHARED_KEYS[event.code] ?? null;
};

const isStandardKey = (event: KeyboardEvent) => Object.hasOwn(STANDARD_KEYS, event.code);

const isScrollingKey = (event: KeyboardEvent) => SCROLLING_KEYS.has(event.code);


// ==== 2. Key press ====

const onKeydown = (event: KeyboardEvent) => {
    if (!isTabActive()) return;

    const action = getAction(event);
    if (!action) return;

    runAction(action);
    if (isScrollingKey(event)) event.preventDefault();
    if (!isStandardKey(event)) {
        event.preventDefault(); // or the browser sends the site a keypress too
        event.stopImmediatePropagation();
    }
};


// ==== 3. Start ====

export const startShortcuts = (keys: SiteKeys = {}) => {
    site_keys = keys;
    window.addEventListener('keydown', onKeydown, true); // the site's own handlers, which may stop the key, run later
};
