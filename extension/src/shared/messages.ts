// The messages the background worker, the content scripts and the popup send each other, and their types.
//
// A tab has one controlled video, in one of its frames. The frames know best whether that is them, so the worker only
// passes on what they tell it, and asks them when in doubt:
//   action        frame to worker              my video turned on, or off
//   active_frame  worker to every frame        the video is in this frame now, or in none
//   run           frame to worker to frames    a shortcut for the video's frame to run
//   check         frame to worker              I think the video is in this frame, or in none: is it?
//   find_video    worker to every frame        who has the video? That frame answers with itself
//   get_status    popup to every frame         how is the video doing? The frame that has it answers
//   get_site      popup to the top frame       which site is this? It answers with a Site
//
//   1. Controlled video   all but the last two
//   2. Status             get_status and its answer
//   3. Site               get_site and its answer


// ==== 1. Controlled video ====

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

export interface ActiveMessage {
    msg: 'action';
    value: 'on' | 'off';
    frame: ActiveFrame; // the one reporting
}

// the frame named keeps its video, the others release one they turned on earlier and pass their shortcuts on
export interface ActiveFrameMessage {
    msg: 'active_frame';
    frame: ActiveFrame | null; // null for none
}

// only the content scripts know what an action is
export interface RunMessage<Action = unknown> {
    msg: 'run';
    action: Action;
}

// From an iframe that has just loaded, and so missed where the video is, and from a frame whose iframe was removed,
// hidden or loaded another page, maybe with the video: the iframe's own report is lost when the worker is asleep, since
// Chrome drops a message whose sender is gone before the worker is awake. The worker tells the frames if it is not so.
export interface CheckMessage {
    msg: 'check';
    frame: ActiveFrame | null; // where the sender thinks the video is, null for none
}

// answered with an ActiveFrame; a frame without the controlled video stays silent
export interface FindVideoMessage {
    msg: 'find_video';
}


// ==== 2. Status ====

// answered with a Status; a frame without the controlled video stays silent
export interface GetStatusMessage {
    msg: 'get_status';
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


// ==== 3. Site ====

// answered with a Site
export interface GetSiteMessage {
    msg: 'get_site';
}

// the site of the tab's page
export interface Site {
    name: string; // as toSite gives it; empty for a page without a host, such as a local file
    icon: string; // its address
}
