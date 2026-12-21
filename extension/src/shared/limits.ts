// The ranges the scripts keep values in: the video's playback, and the steps typed in the popup.

// a range of values
export interface Limit {
    readonly min: number;
    readonly max: number;
}

// range of the video's time (seconds), playback rate and volume (percent), bounds included
export const PLAYBACK_LIMITS = Object.freeze({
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
});

// range of a step typed in the popup, by storage key, min excluded and max included
export const STEP_LIMITS = Object.freeze({
    time_step: Object.freeze({
        min: 0,
        max: 99999
    }),
    speed_step: Object.freeze({
        min: 0,
        max: 16
    }),
    volume_step: Object.freeze({
        min: 0,
        max: 100
    })
});
