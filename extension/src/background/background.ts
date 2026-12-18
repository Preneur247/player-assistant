// Service worker.
//   1. Toolbar icon      each tab's icon and popup follow whether Player Assistant is on in it
//   2. Update clean-up   removes a stored value an older version saved in another unit
import type { Offsets } from '../shared/offsets.ts';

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
const POPUP = 'popup/popup.html';

// generic.js and netflix.js report whether Player Assistant is on in their tab; generic.js, which runs in every
// frame, names its frame
export interface ActiveMessage {
    msg: 'action';
    value: 'on' | 'off';
    frame?: string;
}

// sent to every frame of a tab when one of them turns on: the others release their video, so one video per tab
// is controlled
export interface ReleaseMessage {
    msg: 'release';
    keep: string; // the frame that turned on
}

// the popup only opens while Player Assistant is on
chrome.runtime.onMessage.addListener((message: ActiveMessage, sender) => {
    const tabId = sender.tab?.id;
    if (message.msg != 'action' || (message.value != 'on' && message.value != 'off') || tabId === undefined) return;

    const on = message.value == 'on';
    chrome.action.setPopup({
        popup: on ? POPUP : '',
        tabId
    });
    chrome.action.setIcon({
        path: on ? ICON_ON : ICON_OFF,
        tabId
    });
    if (on && message.frame) {
        chrome.tabs.sendMessage<ReleaseMessage>(tabId, {
            msg: 'release',
            keep: message.frame
        }).catch(() => {}); // a tab whose frames have all gone has no one to tell
    }
});


// ==== 2. Update clean-up ====

// volume_offset is stored in whole percent (1 or more); a value below 1 is a 0-1 fraction saved by an older
// version, removed so the default applies
chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason != 'update') return;

    chrome.storage.local.get<Partial<Offsets>>('volume_offset', ({ volume_offset }) => {
        if (volume_offset !== undefined && volume_offset < 1) chrome.storage.local.remove('volume_offset');
    });
});
