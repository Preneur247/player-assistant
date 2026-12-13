// Key-to-action mapping and the playback actions shared by the site scripts.

import { PLAYBACK_LIMITS } from './constants.ts';
import type { Action, ActionName, KeyActionName, Limit, Offsets, Player, Status } from './types.ts';

// each site script handles the actions it supports and ignores the rest
const ACTIONS_BY_CODE: Readonly<Record<string, KeyActionName>> = Object.freeze({
    KeyD: 'seekForward',
    KeyA: 'seekBackward',
    KeyE: 'speedUp',
    KeyQ: 'speedDown',
    KeyR: 'speedReset',
    KeyW: 'volumeUp',
    KeyS: 'volumeDown',
    KeyF: 'toggleFullscreen',
    KeyM: 'toggleMute',
    Space: 'togglePlay',
    KeyN: 'nextEpisode',
    KeyC: 'toggleCaptions',
    Home: 'jumpToStart',
    End: 'jumpToEnd'
});

// null when the key is not a shortcut
export const getAction = (event: KeyboardEvent): Action | null => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return null;

    if (Object.hasOwn(ACTIONS_BY_CODE, event.code)) return { name: ACTIONS_BY_CODE[event.code] };
    if (/^[0-9]$/.test(event.key)) return { name: 'jumpToFraction', fraction: parseInt(event.key) / 10 };
    return null;
};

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

type PlayerAction = (player: Player, offsets: Offsets, action: Action) => void;

// actions every site does the same way, on the Player each site script builds
const PLAYER_ACTIONS: Readonly<Partial<Record<ActionName, PlayerAction>>> = Object.freeze({
    seekForward: (player, offsets) => player.seek(nextTime(player.getTime(), offsets.time_offset)),
    seekBackward: (player, offsets) => player.seek(nextTime(player.getTime(), -offsets.time_offset)),
    speedUp: (player, offsets) => player.setSpeed(nextSpeed(player.getSpeed(), offsets.speed_offset)),
    speedDown: (player, offsets) => player.setSpeed(nextSpeed(player.getSpeed(), -offsets.speed_offset)),
    speedReset: (player) => player.setSpeed(1),
    volumeUp: (player, offsets) => player.setVolume(nextVolume(player.getVolume(), offsets.volume_offset)),
    volumeDown: (player, offsets) => player.setVolume(nextVolume(player.getVolume(), -offsets.volume_offset)),
    jumpToStart: (player) => player.seek(0),
    jumpToEnd: (player) => player.seek(player.getDuration()),
    jumpToFraction: (player, offsets, action) => {
        if ('fraction' in action) player.seek(player.getDuration() * action.fraction);
    }
});

// runs `action` on `player`; returns false for an action the site has to handle itself, such as the toggles
export const runPlayerAction = (action: Action, player: Player, offsets: Offsets) => {
    const run = PLAYER_ACTIONS[action.name];
    if (!run) return false;

    run(player, offsets, action);
    return true;
};

// the popup's status bars
export const getStatus = (player: Player): Status => ({
    cur_time: player.getTime(),
    cur_speed: player.getSpeed(),
    cur_volume: player.getVolume(),
    duration: player.getDuration(),
    max_speed: PLAYBACK_LIMITS.speed.max,
    max_volume: PLAYBACK_LIMITS.volume.max
});
