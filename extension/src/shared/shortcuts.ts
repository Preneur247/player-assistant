// Shortcuts shared by the site scripts, in the order a key is handled:
//   1. Keys     a key is read into an action
//   2. Player   the action runs on the Player each site script provides
import { PLAYBACK_LIMITS } from './limits.ts';
import type { Limit } from './limits.ts';
import type { Steps } from './steps.ts';


// ==== 1. Keys ====

// Each key's action, by the key's position (event.code), so it works with any keyboard layout or input method.
// The number keys, on the top row and the keypad, jump to that many tenths of the video.
const ACTIONS_BY_CODE = Object.freeze({
    KeyD: { name: 'seekForward' },
    KeyA: { name: 'seekBackward' },
    KeyE: { name: 'speedUp' },
    KeyQ: { name: 'speedDown' },
    KeyR: { name: 'speedReset' },
    KeyW: { name: 'volumeUp' },
    KeyS: { name: 'volumeDown' },
    KeyF: { name: 'toggleFullscreen' },
    KeyM: { name: 'toggleMute' },
    Space: { name: 'togglePlay' },
    KeyN: { name: 'nextEpisode' },
    KeyC: { name: 'toggleCaptions' },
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

type KeyCode = keyof typeof ACTIONS_BY_CODE;

// what a key does: every action in the table
type Action = (typeof ACTIONS_BY_CODE)[KeyCode];

// a key that goes to a place for entering text, or into text an input method is composing, types rather than runs a
// shortcut; the composed path's first element is the target inside an open shadow tree, not its host
const isTyping = (event: KeyboardEvent) => {
    if (event.isComposing) return true;
    const target = event.composedPath()[0];
    return target instanceof HTMLElement
        && (target.isContentEditable || target.matches('input, textarea, select, [role="textbox"], [role="searchbox"]'));
};

// null when the key is not a shortcut
export const getAction = (event: KeyboardEvent): Action | null => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || isTyping(event)) return null;
    return Object.hasOwn(ACTIONS_BY_CODE, event.code) ? ACTIONS_BY_CODE[event.code as KeyCode] : null;
};


// ==== 2. Player ====

// A site's video, as each site script adapts it, with every operation a shortcut can trigger; time in seconds,
// volume in whole percent. A site leaves an operation it does not have, or leaves to its own shortcut, empty.
export interface Player {
    getTime(): number;
    seek(seconds: number): void;
    getDuration(): number;
    getSpeed(): number;
    setSpeed(speed: number): void;
    getVolume(): number;
    setVolume(percent: number): void;
    togglePlay(): void;
    toggleMute(): void;
    toggleFullscreen(): void;
    nextEpisode(): void;
    toggleCaptions(): void;
}

// out-of-range values, including NaN, fall back to the nearest bound (NaN to min)
const clampPlayback = (value: number, limit: Limit) => {
    if (limit.min <= value && value <= limit.max) return value;
    return value > limit.max ? limit.max : limit.min;
};

// time in seconds, never before the start
const nextTime = (current: number, delta: number) => clampPlayback(current + delta, PLAYBACK_LIMITS.time);

const nextSpeed = (current: number, delta: number) => clampPlayback(current + delta, PLAYBACK_LIMITS.speed);

// volume in whole percent (0-100)
const nextVolume = (current: number, delta: number) => clampPlayback(current + delta, PLAYBACK_LIMITS.volume);

type PlayerAction = (player: Player, steps: Steps, action: Action) => void;

// every action, as the Player operations it runs
const PLAYER_ACTIONS: Readonly<Record<Action['name'], PlayerAction>> = Object.freeze({
    seekForward: (player, steps) => player.seek(nextTime(player.getTime(), steps.time_step)),
    seekBackward: (player, steps) => player.seek(nextTime(player.getTime(), -steps.time_step)),
    speedUp: (player, steps) => player.setSpeed(nextSpeed(player.getSpeed(), steps.speed_step)),
    speedDown: (player, steps) => player.setSpeed(nextSpeed(player.getSpeed(), -steps.speed_step)),
    speedReset: (player) => player.setSpeed(1),
    volumeUp: (player, steps) => player.setVolume(nextVolume(player.getVolume(), steps.volume_step)),
    volumeDown: (player, steps) => player.setVolume(nextVolume(player.getVolume(), -steps.volume_step)),
    jumpToStart: (player) => player.seek(0),
    jumpToEnd: (player) => player.seek(player.getDuration()),
    jumpToFraction: (player, steps, action) => {
        if ('fraction' in action) player.seek(player.getDuration() * action.fraction);
    },
    togglePlay: (player) => player.togglePlay(),
    toggleMute: (player) => player.toggleMute(),
    toggleFullscreen: (player) => player.toggleFullscreen(),
    nextEpisode: (player) => player.nextEpisode(),
    toggleCaptions: (player) => player.toggleCaptions()
});

export const runPlayerAction = (action: Action, player: Player, steps: Steps) => {
    PLAYER_ACTIONS[action.name](player, steps, action);
};
