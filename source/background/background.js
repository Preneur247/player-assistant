'use strict';
// receive msg('action') from generic/netflix-bridge; the popup asks content scripts directly, so this is the only runtime message
chrome.runtime.onMessage.addListener((req, sender) => {
    if (req.msg == 'action') {
        if (req.value == 'on') {
            chrome.action.setPopup({popup: 'popup/popup.html', tabId: sender.tab.id});
            chrome.action.setIcon({path: {"16": "../assets/action_on.png"}, tabId: sender.tab.id});
        }
        else if (req.value == 'off') {
            chrome.action.setPopup({popup: '', tabId: sender.tab.id});
            chrome.action.setIcon({path: {"16": "../assets/action_off.png"}, tabId: sender.tab.id})
        }
        else console.log('[Player Assistant]: BG received an unknown action request.');
    }
    else console.log('[Player Assistant]: BG received an unknown request.');
})

// volume_offset is stored in whole percent (1 or more); a value below 1 is a 0-1 fraction saved by an older version,
// removed so the default applies
chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason != 'update') return;

    chrome.storage.local.get('volume_offset', ({ volume_offset }) => {
        if (volume_offset < 1) chrome.storage.local.remove('volume_offset');
    });
});
