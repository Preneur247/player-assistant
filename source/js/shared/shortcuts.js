'use strict';
// Key-to-action mapping and value helpers shared by the site scripts; needs constants.js.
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
    const clamp = (value, limit) => {
        if (limit.min <= value && value <= limit.max) return value;
        return value > limit.max ? limit.max : limit.min;
    };

    const nextSpeed = (current, delta) => clamp(current + delta, PLAYBACK_LIMITS.speed);

    // rounded to two decimals so repeated steps do not drift
    const nextVolume = (current, delta) => clamp(Math.round((current + delta) * 100) / 100, PLAYBACK_LIMITS.volume);

    PA.shortcuts = Object.freeze({ getAction, clamp, nextSpeed, nextVolume });
})();
