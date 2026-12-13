'use strict';
// Relays messages between netflix-page.js (page's main world, no chrome.* APIs) and the extension.
// Loads no shared files: Chrome injects a file once per frame, so a file listed here too would be
// skipped in the main-world entry.

// sendResponse callbacks of popup 'ask' requests waiting for netflix-page.js to post the status
const pending_asks = [];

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

// handle msg('init'/'ask') from netflix-page
window.addEventListener("message", (event) => {
    if (!event.data.target || event.data.target != 'netflix-bridge') return;

    if (event.data.msg == "init") {
        sendOffsetsToPage();
    }
    else if (event.data.msg == 'ask') { // status for the popup
        pending_asks.splice(0).forEach((sendResponse) => sendResponse(event.data.value));
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
}, false);

// forward msg('ask') from popup to netflix-page and answer once it posts the status back
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.msg == 'ask') {
        pending_asks.push(sendResponse);
        window.postMessage({target: 'netflix-page', msg: 'ask'}, "*");
        return true; // keep the request open until the status arrives
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
})

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') sendOffsetsToPage();
});
sendOffsetsToPage();

// Player Assistant is on while a watch page shows a <video>. The URL and the DOM are shared with the page,
// so this script decides on its own and tells the background worker whenever the state changes.
const isWatching = () => /^https:\/\/(www\.)?netflix\.com\/watch\//.test(location.href) && document.querySelector('video') !== null;
const CHECK_DELAY = 100; // ms; Netflix changes the DOM constantly, so checks are coalesced

let watching = null; // last state sent to the background worker
let check_timer = null;

const updateAction = () => {
    check_timer = null;
    const now = isWatching();
    if (now === watching) return;

    watching = now;
    chrome.runtime.sendMessage({ target: 'bg', msg: 'action', value: now ? 'on' : 'off' });
}

// in-app navigation always adds or removes the player, so DOM changes also cover URL changes
new MutationObserver(() => {
    if (!check_timer) check_timer = setTimeout(updateAction, CHECK_DELAY);
}).observe(document.documentElement, { childList: true, subtree: true });
updateAction();
