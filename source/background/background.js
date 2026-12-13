'use strict';
// Service worker: the toolbar icon and popup of each tab, and a one-time storage clean-up on update.

// toolbar popup and icon while Player Assistant is on or off in a tab
const ACTION_STATES = Object.freeze({
    on: Object.freeze({
        popup: 'popup/popup.html',
        icon: '../assets/action_on.png'
    }),
    off: Object.freeze({
        popup: '',
        icon: '../assets/action_off.png'
    })
});

// 'action' from generic.js or netflix-bridge.js, the only runtime message sent to this worker
chrome.runtime.onMessage.addListener((request, sender) => {
    if (request.msg != 'action' || !Object.hasOwn(ACTION_STATES, request.value)) return;

    const { popup, icon } = ACTION_STATES[request.value];
    const tabId = sender.tab.id;
    chrome.action.setPopup({
        popup,
        tabId
    });
    chrome.action.setIcon({
        path: {
            16: icon
        },
        tabId
    });
});

// volume_offset is stored in whole percent (1 or more); a value below 1 is a 0-1 fraction saved by an older
// version, removed so the default applies
chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason != 'update') return;

    chrome.storage.local.get('volume_offset', ({ volume_offset }) => {
        if (volume_offset < 1) chrome.storage.local.remove('volume_offset');
    });
});
