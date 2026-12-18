// The ranges the scripts keep the video's playback in.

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
