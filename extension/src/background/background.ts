// Service worker.
//   1. Toolbar icon      each tab's icon follows whether Player Assistant is on in it
//   2. Update migration  moves the settings an older version stored in local storage to sync storage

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

chrome.runtime.onMessage.addListener((message: ActiveMessage, sender) => {
    const tabId = sender.tab?.id;
    if (message.msg != 'action' || (message.value != 'on' && message.value != 'off') || tabId === undefined) return;

    const on = message.value == 'on';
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


// ==== 2. Update migration ====

// the keys older versions stored the shortcut steps under, and their keys now
const OLD_STEP_KEYS: Readonly<Record<string, string>> = Object.freeze({
    time_offset: 'time_step',
    speed_offset: 'speed_step',
    volume_offset: 'volume_step'
});

// older versions kept the settings in local storage; each moves to sync storage under its key now, unless sync
// storage already has it from another computer. A volume_offset below 1 is a 0-1 fraction saved by an even older
// version, dropped so the default applies.
const moveLocalSettings = async () => {
    const stored = await chrome.storage.local.get<Record<string, unknown>>(null);
    const old_keys = Object.keys(stored);
    if ((stored.volume_offset as number) < 1) delete stored.volume_offset;

    const settings = Object.fromEntries(Object.entries(stored).map(([key, value]) => [OLD_STEP_KEYS[key] ?? key, value]));
    const synced = await chrome.storage.sync.get(Object.keys(settings));
    for (const key of Object.keys(synced)) delete settings[key];
    await chrome.storage.sync.set(settings);
    await chrome.storage.local.remove(old_keys);
};

chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason == 'update') moveLocalSettings();
});
