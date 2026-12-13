// Shapes shared by more than one script. Types only: nothing here ends up in the bundles.

// stored offsets, also the storage keys; time in seconds, volume in whole percent
export interface Offsets {
    time_offset: number;
    speed_offset: number;
    volume_offset: number;
}

// a range of values
export interface Limit {
    readonly min: number;
    readonly max: number;
}

// actions of a single key
export type KeyActionName =
    | 'seekForward'
    | 'seekBackward'
    | 'speedUp'
    | 'speedDown'
    | 'speedReset'
    | 'volumeUp'
    | 'volumeDown'
    | 'toggleFullscreen'
    | 'toggleMute'
    | 'togglePlay'
    | 'nextEpisode'
    | 'toggleCaptions'
    | 'jumpToStart'
    | 'jumpToEnd';

// the number keys share jumpToFraction
export type ActionName = KeyActionName | 'jumpToFraction';

// what a key does; the number keys also carry the fraction of the video to jump to
export type Action =
    | { name: KeyActionName }
    | {
        name: 'jumpToFraction';
        fraction: number;
    };

// a site's video, as each site script adapts it; time in seconds, volume in whole percent
export interface Player {
    getTime(): number;
    seek(seconds: number): void;
    getDuration(): number;
    getSpeed(): number;
    setSpeed(speed: number): void;
    getVolume(): number;
    setVolume(percent: number): void;
}

// what the popup's status bars show
export interface Status {
    cur_time: number;
    cur_speed: number;
    cur_volume: number;
    duration: number;
    max_speed: number;
    max_volume: number;
}

// chrome.runtime messages: content scripts report to the background worker, and the popup asks the content
// scripts for a Status
export type RuntimeMessage =
    | {
        msg: 'action';
        value: 'on' | 'off';
    }
    | { msg: 'ask' };

// commands netflix.ts sends to netflix-player.ts over window messages
export type PlayerCommand = 'seek' | 'setVolume' | 'toggleCaptions';
