// The messages the background worker, the content scripts and the popup send each other. Types only, so nothing of
// this file is left in the bundles.
//   1. Turning on and off   content scripts and background worker
//   2. Status               popup and content scripts


// ==== 1. Turning on and off ====

// content script to background worker: Player Assistant turned on or off in one of the tab's frames
export interface ActiveMessage {
    msg: 'action';
    value: 'on' | 'off';
    frame: string; // made up by each frame, since a frame cannot read the id Chrome gives it
}

// background worker to every frame of a tab when one of them turns on: the others release their video, so one video
// per tab is controlled
export interface ReleaseMessage {
    msg: 'release';
    keep: string; // the frame that turned on
}


// ==== 2. Status ====

// popup to every frame of the tab; the one with the activated video answers with a Status
export interface AskMessage {
    msg: 'ask';
}

export interface Status {
    playback: Playback;
    details: Details;
}

// time and duration in seconds, volume in whole percent
export interface Playback {
    time: number;
    duration: number;
    speed: number;
    volume: number;
    paused: boolean;
}

export interface Details {
    site: string;
    title: string;
    cover: Cover;
}

// a thumbnail of the video, or the site's icon when there is none
export interface Cover {
    src: string;
    kind: 'thumbnail' | 'site-icon';
}
