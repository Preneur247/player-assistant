'use strict';
// Key-to-action mapping and the playback actions shared by the site scripts; needs constants.js.
(() => {
    const PA = globalThis.PlayerAssistant = globalThis.PlayerAssistant || {};
    const { PLAYBACK_LIMITS } = PA.constants;

    // each site script handles the actions it supports and ignores the rest
    const ACTIONS_BY_CODE = Object.freeze({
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

    // returns { name } or { name: 'jumpToFraction', fraction }, or null when the key is not a shortcut
    const getAction = (event) => {
        if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return null;

        if (Object.hasOwn(ACTIONS_BY_CODE, event.code)) return { name: ACTIONS_BY_CODE[event.code] };
        if (/^[0-9]$/.test(event.key)) return { name: 'jumpToFraction', fraction: parseInt(event.key) / 10 };
        return null;
    };

    // out-of-range values, including NaN, fall back to the nearest bound (NaN to min)
    const clampPlayback = (value, limit) => {
        if (limit.min <= value && value <= limit.max) return value;
        return value > limit.max ? limit.max : limit.min;
    };

    // time in seconds, never before the start
    const nextTime = (current, delta) => clampPlayback(current + delta, PLAYBACK_LIMITS.time);

    const nextSpeed = (current, delta) => clampPlayback(current + delta, PLAYBACK_LIMITS.speed);

    // volume in whole percent (0-100)
    const nextVolume = (current, delta) => clampPlayback(current + delta, PLAYBACK_LIMITS.volume);

    // Actions every site does the same way, on a player adapter that each site script builds:
    // { getTime, seek, getDuration, getSpeed, setSpeed, getVolume, setVolume }, time in seconds,
    // volume in whole percent. `offsets` holds the stored offsets in the same units.
    const PLAYER_ACTIONS = Object.freeze({
        seekForward: (player, offsets) => player.seek(nextTime(player.getTime(), offsets.time_offset)),
        seekBackward: (player, offsets) => player.seek(nextTime(player.getTime(), -offsets.time_offset)),
        speedUp: (player, offsets) => player.setSpeed(nextSpeed(player.getSpeed(), offsets.speed_offset)),
        speedDown: (player, offsets) => player.setSpeed(nextSpeed(player.getSpeed(), -offsets.speed_offset)),
        speedReset: (player) => player.setSpeed(1),
        volumeUp: (player, offsets) => player.setVolume(nextVolume(player.getVolume(), offsets.volume_offset)),
        volumeDown: (player, offsets) => player.setVolume(nextVolume(player.getVolume(), -offsets.volume_offset)),
        jumpToStart: (player) => player.seek(0),
        jumpToEnd: (player) => player.seek(player.getDuration()),
        jumpToFraction: (player, offsets, action) => player.seek(player.getDuration() * action.fraction)
    });

    // runs `action` on `player`; returns false for an action the site has to handle itself, such as the toggles
    const runPlayerAction = (action, player, offsets) => {
        if (!Object.hasOwn(PLAYER_ACTIONS, action.name)) return false;

        PLAYER_ACTIONS[action.name](player, offsets, action);
        return true;
    };

    // the popup's status bars
    const getStatus = (player) => ({
        cur_time: player.getTime(),
        cur_speed: player.getSpeed(),
        cur_volume: player.getVolume(),
        duration: player.getDuration(),
        max_speed: PLAYBACK_LIMITS.speed.max,
        max_volume: PLAYBACK_LIMITS.volume.max
    });

    PA.shortcuts = Object.freeze({ getAction, clampPlayback, nextTime, nextSpeed, nextVolume, runPlayerAction, getStatus });
})();
