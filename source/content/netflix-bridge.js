'use strict';
// Relays messages between netflix-page.js (page's main world, no chrome.* APIs) and the extension.
// Loads no shared files: Chrome injects a file once per frame, so a file listed here too would be
// skipped in the main-world entry.

// netflix-page.js may start before or after this script, so offsets are sent on start and on request,
// and again whenever storage changes; it fills in the defaults for anything not stored
const sendOffsetsToPage = () => {
    chrome.storage.local.get(null, (storage) => {
        window.postMessage({
            target: 'netflix-page',
            msg: 'init',
            value: storage
        }, "*");
    });
}

// forward msg('init'/'ask'/'action') from netflix-page to netflix-page/popup/bg
window.addEventListener("message", (event) => {
    if (!event.data.target || event.data.target != 'netflix-bridge') return;

    if (event.data.msg == "init") {
        sendOffsetsToPage();
    }
    else if (event.data.msg == 'ask') {
        chrome.runtime.sendMessage({
            target: 'popup',
            msg: event.data.msg,
            value: event.data.value
        });
    }
    else if (event.data.msg == 'action') {
        chrome.runtime.sendMessage({
            target: 'bg',
            msg: event.data.msg,
            value: event.data.value
        });
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
}, false);

// forward msg('ask') from popup to netflix-page
chrome.runtime.onMessage.addListener((req) => {
    if (!req.target || req.target != 'netflix-bridge') return;

    if (req.msg == 'ask') {
        window.postMessage({target: 'netflix-page', msg: req.msg}, "*");
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
})

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') sendOffsetsToPage();
});
sendOffsetsToPage();
