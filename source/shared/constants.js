'use strict';
// Values shared by every Player Assistant script; load before any script that uses them.
(() => {
    const PA = globalThis.PlayerAssistant = globalThis.PlayerAssistant || {};

    PA.constants = Object.freeze({
        // storage keys and defaults; time in seconds, volume in whole percent
        DEFAULT_OFFSETS: Object.freeze({
            time_offset: 5,
            speed_offset: 0.25,
            volume_offset: 10
        }),
        // range of the video's time (seconds), playback rate and volume (percent), bounds included
        PLAYBACK_LIMITS: Object.freeze({
            time: Object.freeze({
                min: 0,
                max: Infinity
            }),
            speed: Object.freeze({
                min: 0,
                max: 16
            }),
            volume: Object.freeze({
                min: 0,
                max: 100
            })
        }),
        // range of an offset typed in the popup, min excluded and max included; volume in whole percent
        OFFSET_LIMITS: Object.freeze({
            time: Object.freeze({
                min: 0,
                max: 99999
            }),
            speed: Object.freeze({
                min: 0,
                max: 16
            }),
            volume: Object.freeze({
                min: 0,
                max: 100
            })
        })
    });
})();
