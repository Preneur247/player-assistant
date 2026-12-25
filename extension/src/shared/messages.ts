// The messages the background worker, the content scripts and the popup send each other: their types, and which of
// two frames turned on first.
//   1. Turning on and off   content scripts and background worker
//   2. Status               popup, background worker and content scripts


// ==== 1. Turning on and off ====

// a frame that turned a video on
export interface ActiveFrame {
    id: string; // made up by each frame, since a frame cannot read the id Chrome gives it
    turned_on_at: number; // in milliseconds, as Date.now() gives it
}

// whether `frame` turned on before `other`; two can turn on in the same millisecond, so the id then decides, the same
// way for everyone who compares them
export const isOlder = (frame: ActiveFrame, other: ActiveFrame) => {
    if (frame.turned_on_at != other.turned_on_at) return frame.turned_on_at < other.turned_on_at;
    return frame.id < other.id;
};

// content script to background worker: Player Assistant turned on in one of the tab's frames, or off again
export interface ActiveMessage {
    msg: 'action';
    value: 'on' | 'off';
    frame: ActiveFrame;
}

// background worker to every frame of a tab when one of them turns on or off: the others release a video they turned
// on earlier, so one video per tab is controlled, and send it the shortcuts pressed in them
export interface ActiveFrameMessage {
    msg: 'active_frame';
    frame: ActiveFrame | null; // the one that is on, null for none
}

// content script to background worker: an iframe was removed, hidden or loaded another page, maybe with the
// controlled video. The iframe's own report is lost when the worker is asleep, since Chrome drops a message whose
// sender is gone before the worker is awake.
export interface CheckMessage {
    msg: 'check';
}

// a shortcut pressed in another frame than the video's: from there to the background worker, and on to every frame of
// the tab, where the one with the video runs it; only the content scripts know what an action is
export interface RunMessage<Action = unknown> {
    msg: 'run';
    action: Action;
}


// ==== 2. Status ====

// popup, or background worker, to every frame of the tab; the one with the activated video answers with a Status
export interface AskMessage {
    msg: 'ask';
}

export interface Status {
    playback: Playback;
    details: Details;
}

// time and duration in seconds, volume in whole percent; a muted video keeps its volume
export interface Playback {
    time: number;
    duration: number;
    speed: number;
    volume: number;
    muted: boolean;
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
