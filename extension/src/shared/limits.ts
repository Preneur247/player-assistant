// The ranges the video's playback and the shortcut steps are kept in.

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

// Chrome refuses the speeds between 0 and this one
export const SLOWEST_SPEED = 0.0625;

// to four decimals, enough for any step and the slowest speed; drops the tiny error adding decimals such as 0.1 leaves
export const roundSpeed = (speed: number) => Number(speed.toFixed(4));

// range of a step typed in the popup, bounds included
export const STEP_LIMITS = Object.freeze({
    time: Object.freeze({
        min: 0.001,
        max: 99999
    }),
    speed: Object.freeze({
        min: 0.001,
        max: 16
    }),
    volume: Object.freeze({
        min: 1,
        max: 100
    })
});
