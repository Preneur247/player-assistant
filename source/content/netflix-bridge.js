'use strict';
// Isolated-world content script on Netflix: reads storage, decides when Player Assistant is on, and relays
// messages between netflix-page.js (page's main world, no chrome.* APIs) and the extension.
// Loads no shared files: Chrome injects a file once per frame, so a file listed here too would be
// skipped in the main-world entry.

// messages with netflix-page.js carry this marker, so Netflix's own window messages are never mistaken for them
const CHANNEL = 'player-assistant';

const CHECK_DELAY = 100; // ms; Netflix changes the DOM constantly, so watching checks are coalesced

// ---- state ----

// sendResponse callbacks of popup 'ask' requests waiting for netflix-page.js to post the status
const pending_asks = [];

let watching = null; // last state sent to the background worker
let check_timer = null;

// ---- helpers ----

// netflix-page.js runs at document_start, so it is already listening when this script starts (document_idle).
// Offsets are sent on start and whenever storage changes; the page fills in the defaults for anything not stored.
const sendOffsetsToPage = () => {
    chrome.storage.local.get(null, (storage) => {
        window.postMessage({
            channel: CHANNEL,
            target: 'netflix-page',
            msg: 'offsets',
            value: storage
        }, window.location.origin);
    });
}

// Player Assistant is on while a watch page shows a <video>. The URL and the DOM are shared with the page,
// so this script decides on its own and tells the background worker whenever the state changes.
const isWatching = () => /^https:\/\/(www\.)?netflix\.com\/watch\//.test(location.href) && document.querySelector('video') !== null;

const reportWatchingState = () => {
    check_timer = null;
    const now = isWatching();
    if (now === watching) return;

    watching = now;
    chrome.runtime.sendMessage({ msg: 'action', value: now ? 'on' : 'off' });
}

// ---- start ----

// handle msg('ask') from netflix-page; only from this window, not from an iframe
window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.channel !== CHANNEL || event.data.target != 'netflix-bridge') return;

    if (event.data.msg == 'ask') { // status for the popup
        pending_asks.splice(0).forEach((sendResponse) => sendResponse(event.data.value));
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
}, false);

// forward msg('ask') from popup to netflix-page and answer once it posts the status back
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.msg == 'ask') {
        pending_asks.push(sendResponse);
        window.postMessage({
            channel: CHANNEL,
            target: 'netflix-page',
            msg: 'ask'
        }, window.location.origin);
        return true; // keep the request open until the status arrives
    }
    else console.log('[Player Assistant]: NETFLIX-BRIDGE received an unknown request.');
})

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') sendOffsetsToPage();
});
sendOffsetsToPage();

// in-app navigation always adds or removes the player, so DOM changes also cover URL changes
new MutationObserver(() => {
    if (!check_timer) check_timer = setTimeout(reportWatchingState, CHECK_DELAY);
}).observe(document.documentElement, { childList: true, subtree: true });
reportWatchingState();
