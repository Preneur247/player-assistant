'use strict';
// Values shared by every Player Assistant script; load before any script that uses them.
(() => {
    const PA = globalThis.PlayerAssistant = globalThis.PlayerAssistant || {};

    PA.constants = Object.freeze({
        // storage keys and defaults; time in seconds, volume as a 0-1 fraction
        DEFAULT_OFFSETS: Object.freeze({
            time_offset: 5,
            speed_offset: 0.25,
            volume_offset: 0.10
        }),
        // range of the video's playback rate and volume, bounds included
        PLAYBACK_LIMITS: Object.freeze({
            speed: Object.freeze({
                min: 0,
                max: 16
            }),
            volume: Object.freeze({
                min: 0,
                max: 1
            })
        }),
        // range of an offset typed in the popup, bounds excluded; volume in percent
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
                min: 1,
                max: 100
            })
        })
    });
})();
