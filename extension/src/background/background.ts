// Service worker.
//   1. Toolbar icon        each tab's icon follows whether Player Assistant is on in it
//   2. Messages            between the frames of a tab, whichever of them has the video
//   3. Settings migration  moves the settings an older version stored to where they are now
import { isOlder } from '../shared/messages.ts';
import type { ActiveFrame, ActiveFrameMessage, ActiveMessage, CheckMessage, FindVideoMessage, RunMessage } from '../shared/messages.ts';
import { fillIn } from '../shared/settings.ts';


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

const tellActiveFrame = (tabId: number, frame: ActiveFrame | null) => sendToFrames(tabId, {
    msg: 'active_frame',
    frame
});

const onTurnedOn = (tabId: number, frame: ActiveFrame) => {
    const active_frame = active_frames.get(tabId);
    if (active_frame && isOlder(frame, active_frame)) return;

    active_frames.set(tabId, frame);
    setIcon(tabId, ICON_ON);
    tellActiveFrame(tabId, frame);
};

const turnOff = (tabId: number) => {
    active_frames.delete(tabId);
    setIcon(tabId, ICON_OFF);
    tellActiveFrame(tabId, null);
};

const onTurnedOff = (tabId: number, frame: ActiveFrame) => {
    const active_frame = active_frames.get(tabId);
    if (!active_frame || frame.id == active_frame.id) turnOff(tabId);
};

// asks the frames where the video is, and tells them if it is not where one of them thinks
const checkFrame = async (tabId: number, expected: ActiveFrame | null) => {
    const active_frame = active_frames.get(tabId);
    const found = await chrome.tabs.sendMessage<FindVideoMessage, ActiveFrame | undefined>(tabId, { msg: 'find_video' }).catch(() => undefined);
    if (active_frames.get(tabId) !== active_frame) return; // one turned on or off meanwhile, which they were told
    if (found?.id == expected?.id) return;

    if (found) tellActiveFrame(tabId, found);
    else turnOff(tabId);
};


// ==== 2. Messages ====

chrome.runtime.onMessage.addListener((message: ActiveMessage | CheckMessage | RunMessage, sender) => {
    const tabId = sender.tab?.id;
    if (tabId === undefined) return;

    // Chrome passes on that the user just pressed a key, so the video's frame may go fullscreen
    if (message.msg == 'run') sendToFrames(tabId, message);
    else if (message.msg == 'check') checkFrame(tabId, message.frame);
    else if (message.value == 'on') onTurnedOn(tabId, message.frame);
    else onTurnedOff(tabId, message.frame);
});


// ==== 3. Settings migration ====

// the keys older versions stored the settings under
const OLD_KEYS = [
    'time_offset', 'speed_offset', 'volume_offset', // before 2.0.0, in local storage
    'time_step', 'speed_step', 'volume_step', 'auto_activation', 'off_click_outside', 'off_out_of_view', // 2.0.0
    'steps', 'turn_on_when', 'turn_off_when' // from 2.0.1
];

// Moves what older versions stored to `settings`, a later version's value before an earlier one's, unless `settings`
// already has it from another computer. A volume_offset below 1 is a 0-1 fraction saved by an even older version,
// dropped so the default applies.
const moveOldSettings = async () => {
    const local = await chrome.storage.local.get<Record<string, any>>(null);
    const synced = await chrome.storage.sync.get<Record<string, any>>(null);
    const old = { ...local, ...synced };
    if (!OLD_KEYS.some((key) => key in old)) return;
    if (old.volume_offset < 1) delete old.volume_offset;

    const moved = {
        shortcut: {
            steps: {
                time: old.time_step ?? old.time_offset,
                speed: old.speed_step ?? old.speed_offset,
                volume: old.volume_step ?? old.volume_offset,
                ...old.steps
            }
        },
        activation: {
            turn_on_when: {
                video_playing: old.auto_activation,
                ...old.turn_on_when
            },
            turn_off_when: {
                click_outside_video: old.off_click_outside,
                video_out_of_view: old.off_out_of_view,
                ...old.turn_off_when
            }
        }
    };
    await chrome.storage.sync.set({ settings: fillIn(moved, synced.settings) });
    await chrome.storage.sync.remove(OLD_KEYS);
    await chrome.storage.local.remove(Object.keys(local));
};

// on an update, and on a new install, since another computer may have synced settings an older version stored
chrome.runtime.onInstalled.addListener(moveOldSettings);
