// A site's player: what each has to offer, and how every action runs on one. It knows no site.
//   1. Player    the operations a site adapts to its video, and the keys it adds
//   2. Actions   what a shortcut does, as the operations it runs


import { PLAYBACK_LIMITS, SLOWEST_SPEED, roundSpeed } from '../../../shared/limits.ts';
import type { Limit } from '../../../shared/limits.ts';
import type { Steps } from '../../../shared/settings.ts';


// ==== 1. Player ====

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

// a site's video, as its player file adapts it
export interface Player extends StandardOperations, AssistantOperations, SiteOperations {}

// makes the player of a video, set up with listeners on `signal`, which is aborted once the video is released
export type CreatePlayer = (video: HTMLVideoElement, signal: AbortSignal) => Player;

// Site keys: Player Assistant's own that only one site has, by the key's position. One can also be a key every site
// shares, and with `when` it does the site's action only while that is true, and the shared one otherwise.
export interface SiteAction {
    name: keyof SiteOperations;
    when?(): boolean;
}

export type SiteKeys = Readonly<Record<string, SiteAction>>;


// ==== 2. Actions ====

export type Action =
    | { name: keyof StandardOperations }
    | { name: 'seekForward' | 'seekBackward' | 'speedUp' | 'speedDown' | 'speedReset' | 'volumeUp' | 'volumeDown' }
    | { name: 'jumpToStart' | 'jumpToEnd' }
    | { name: 'jumpToFraction'; fraction: number }
    | SiteAction;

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
