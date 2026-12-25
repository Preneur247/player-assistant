// Service worker.
//   1. Toolbar icon        each tab's icon follows whether Player Assistant is on in it
//   2. Messages            between the frames of a tab, whichever of them has the video
//   3. Settings migration  moves the settings an older version stored to where they are now
import { isOlder } from '../shared/messages.ts';
import type { ActiveFrame, ActiveFrameMessage, ActiveMessage, AskMessage, CheckMessage, RunMessage, Status } from '../shared/messages.ts';
import type { Settings } from '../shared/settings.ts';


// ==== 1. Toolbar icon ====

// 32 px for high-density screens
const ICON_ON = {
    16: '../assets/action-on-16.png',
    32: '../assets/action-on-32.png'
};
const ICON_OFF = {
    16: '../assets/action-off-16.png',
    32: '../assets/action-off-32.png'
};

// the last icon change of each tab: Chrome may finish two in another order than it was asked to, so each waits for
// the one before, done or failed
const icon_queues = new Map<number, Promise<void>>();

const setIcon = (tabId: number, path: typeof ICON_ON) => {
    const change = () => chrome.action.setIcon({
        path,
        tabId
    });
    const last_change = icon_queues.get(tabId) ?? Promise.resolve();
    icon_queues.set(tabId, last_change.then(change, change));
};

// the frame each tab's icon follows: the one that turned on last, until it turns off. Reports from two frames can
// arrive in either order. Forgotten when Chrome stops the worker, after which the next report counts whatever its
// frame.
const active_frames = new Map<number, ActiveFrame>();

const sendToFrames = (tabId: number, message: ActiveFrameMessage | RunMessage) => {
    chrome.tabs.sendMessage(tabId, message).catch(() => {}); // a tab whose frames have all gone has no one to tell
};

const onTurnedOn = (tabId: number, frame: ActiveFrame) => {
    const active_frame = active_frames.get(tabId);
    if (active_frame && isOlder(frame, active_frame)) return;

    active_frames.set(tabId, frame);
    setIcon(tabId, ICON_ON);
    sendToFrames(tabId, {
        msg: 'active_frame',
        frame
    });
};

const turnOff = (tabId: number) => {
    active_frames.delete(tabId);
    setIcon(tabId, ICON_OFF);
    sendToFrames(tabId, {
        msg: 'active_frame',
        frame: null
    });
};

const onTurnedOff = (tabId: number, frame: ActiveFrame) => {
    const active_frame = active_frames.get(tabId);
    if (!active_frame || frame.id == active_frame.id) turnOff(tabId);
};

// turns off once no frame has a controlled video, unless one turned on meanwhile
const checkVideo = async (tabId: number) => {
    const active_frame = active_frames.get(tabId);
    const status = await chrome.tabs.sendMessage<AskMessage, Status | undefined>(tabId, { msg: 'ask' }).catch(() => undefined);
    if (!status && active_frames.get(tabId) === active_frame) turnOff(tabId);
};


// ==== 2. Messages ====

chrome.runtime.onMessage.addListener((message: ActiveMessage | CheckMessage | RunMessage, sender) => {
    const tabId = sender.tab?.id;
    if (tabId === undefined) return;

    // Chrome passes on that the user just pressed a key, so the video's frame may go fullscreen
    if (message.msg == 'run') sendToFrames(tabId, message);
    else if (message.msg == 'check') checkVideo(tabId);
    else if (message.value == 'on') onTurnedOn(tabId, message.frame);
    else onTurnedOff(tabId, message.frame);
});


// ==== 3. Settings migration ====

// where a setting is now: its group, and its name in it
type Place = { [Group in keyof Settings]: readonly [Group, keyof Settings[Group]] }[keyof Settings];

// the keys older versions stored each setting under; a later one's value replaces an earlier one's
const OLD_KEYS: Readonly<Record<string, Place>> = Object.freeze({
    // before 2.0.0, in local storage
    time_offset: ['steps', 'time'],
    speed_offset: ['steps', 'speed'],
    volume_offset: ['steps', 'volume'],
    // 2.0.0, in sync storage
    time_step: ['steps', 'time'],
    speed_step: ['steps', 'speed'],
    volume_step: ['steps', 'volume'],
    auto_activation: ['turn_on_when', 'video_playing'],
    off_click_outside: ['turn_off_when', 'click_outside_video'],
    off_out_of_view: ['turn_off_when', 'video_out_of_view']
});

// Moves what older versions stored to its group in sync storage, unless the group already has the setting from another
// computer. A volume_offset below 1 is a 0-1 fraction saved by an even older version, dropped so the default applies.
const moveOldSettings = async () => {
    const local = await chrome.storage.local.get<Record<string, unknown>>(null);
    const synced = await chrome.storage.sync.get<Record<string, unknown>>(null);
    const stored = { ...local, ...synced };
    if ((stored.volume_offset as number) < 1) delete stored.volume_offset;

    const groups: Record<string, Record<string, unknown>> = {};
    for (const [old_key, [group, name]] of Object.entries(OLD_KEYS)) {
        if (old_key in stored) groups[group] = { ...groups[group], [name]: stored[old_key] };
    }
    for (const group of Object.keys(groups)) Object.assign(groups[group], synced[group]);

    await chrome.storage.sync.set(groups);
    await chrome.storage.sync.remove(Object.keys(OLD_KEYS));
    await chrome.storage.local.remove(Object.keys(local));
};

// on an update, and on a new install, since another computer may have synced settings an older version stored
chrome.runtime.onInstalled.addListener(moveOldSettings);
