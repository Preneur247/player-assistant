// Shortcuts shared by the site scripts, in the order a key is handled:
//   1. Keys     a key is read into an action
//   2. Player   the action runs on the Player each site script provides


import { getFocusedInside } from './shadow-roots.ts';
import { PLAYBACK_LIMITS, SLOWEST_SPEED, roundSpeed } from '../shared/limits.ts';
import type { Limit } from '../shared/limits.ts';
import type { Steps } from '../shared/settings.ts';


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

// Site keys: Player Assistant's own that only one site has, which its site script passes to getAction. One can also be
// a key above, and with `when` it does the site's action only while that is true, and the one above otherwise.
interface SiteAction {
    name: keyof SiteOperations;
    when?(): boolean;
}

type SiteKeys = Readonly<Record<string, SiteAction>>;

// the shortcut keys a browser also scrolls the page with
const SCROLLING_KEYS = new Set([
    'Space',
    'Home',
    'End'
]);

// what a key does: every action in the tables above, or a site's own
export type Action =
    | (typeof STANDARD_KEYS)[keyof typeof STANDARD_KEYS]
    | (typeof ASSISTANT_KEYS)[keyof typeof ASSISTANT_KEYS]
    | SiteAction;

// the keys every site shares
const SHARED_KEYS: Readonly<Record<string, Action>> = Object.freeze({
    ...STANDARD_KEYS,
    ...ASSISTANT_KEYS
});

// a key that goes to a place for entering text, or into text an input method is composing, types rather than runs a
// shortcut; inside a closed shadow root, the event names only the element holding it, so the focus tells the place
const isTyping = (event: KeyboardEvent) => {
    if (event.isComposing) return true;
    const target = event.composedPath()[0];
    const place = target instanceof Element ? getFocusedInside(target) : null;
    return place instanceof HTMLElement
        && (place.isContentEditable || place.matches('input, textarea, select, [role="textbox"], [role="searchbox"]'));
};

const applies = (action: SiteAction) => action.when ? action.when() : true;

// null when the key is not a shortcut
export const getAction = (event: KeyboardEvent, site_keys: SiteKeys = {}): Action | null => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || isTyping(event)) return null;

    const site_action = site_keys[event.code];
    if (site_action && applies(site_action)) return site_action;
    return SHARED_KEYS[event.code] ?? null;
};

export const isStandardKey = (event: KeyboardEvent) => Object.hasOwn(STANDARD_KEYS, event.code);

export const isScrollingKey = (event: KeyboardEvent) => SCROLLING_KEYS.has(event.code);


// ==== 2. Player ====

// for the standard keys; a site leaves the ones its own shortcut does empty
interface StandardOperations {
    togglePlay(): void;
    toggleMute(): void;
    toggleFullscreen(): void;
}

// for the assistant keys; time in seconds, volume in whole percent
interface AssistantOperations {
    getTime(): number;
    seek(seconds: number): void;
    getDuration(): number;
    getSpeed(): number;
    setSpeed(speed: number): void;
    getVolume(): number;
    setVolume(percent: number): void;
}

// for the site keys; a site leaves out the ones it does not have
interface SiteOperations {
    toggleCaptions?(): void;
    skipIntro?(): void;
    playNextEpisode?(): void;
}

// a site's video, as each site script adapts it
export interface Player extends StandardOperations, AssistantOperations, SiteOperations {}

// out-of-range values, including NaN, fall back to the nearest bound (NaN to min)
const clampPlayback = (value: number, limit: Limit) => {
    if (limit.min <= value && value <= limit.max) return value;
    return value > limit.max ? limit.max : limit.min;
};

// time in seconds, never before the start
const nextTime = (current: number, delta: number) => clampPlayback(current + delta, PLAYBACK_LIMITS.time);

// a speed Chrome refuses goes on to 0 or the slowest
const nextSpeed = (current: number, delta: number) => {
    const speed = clampPlayback(roundSpeed(current + delta), PLAYBACK_LIMITS.speed);
    if (speed == 0 || speed >= SLOWEST_SPEED) return speed;
    return delta < 0 ? 0 : SLOWEST_SPEED;
};

// volume in whole percent (0-100)
const nextVolume = (current: number, delta: number) => clampPlayback(current + delta, PLAYBACK_LIMITS.volume);

type PlayerAction = (player: Player, steps: Steps, action: Action) => void;

// every action, as the Player operations it runs
const PLAYER_ACTIONS: Readonly<Record<Action['name'], PlayerAction>> = Object.freeze({
    seekForward: (player, steps) => player.seek(nextTime(player.getTime(), steps.time)),
    seekBackward: (player, steps) => player.seek(nextTime(player.getTime(), -steps.time)),
    speedUp: (player, steps) => player.setSpeed(nextSpeed(player.getSpeed(), steps.speed)),
    speedDown: (player, steps) => player.setSpeed(nextSpeed(player.getSpeed(), -steps.speed)),
    speedReset: (player) => player.setSpeed(1),
    volumeUp: (player, steps) => player.setVolume(nextVolume(player.getVolume(), steps.volume)),
    volumeDown: (player, steps) => player.setVolume(nextVolume(player.getVolume(), -steps.volume)),
    jumpToStart: (player) => player.seek(0),
    jumpToEnd: (player) => player.seek(player.getDuration()),
    jumpToFraction: (player, steps, action) => {
        if ('fraction' in action) player.seek(player.getDuration() * action.fraction);
    },
    togglePlay: (player) => player.togglePlay(),
    toggleMute: (player) => player.toggleMute(),
    toggleFullscreen: (player) => player.toggleFullscreen(),
    toggleCaptions: (player) => player.toggleCaptions?.(),
    skipIntro: (player) => player.skipIntro?.(),
    playNextEpisode: (player) => player.playNextEpisode?.()
});

export const runPlayerAction = (action: Action, player: Player, steps: Steps) => {
    PLAYER_ACTIONS[action.name](player, steps, action);
};
