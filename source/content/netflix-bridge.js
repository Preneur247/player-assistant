'use strict';
// Isolated-world content script on Netflix: reads storage, decides when Player Assistant is on, and relays
// messages between netflix-page.js (main world, no chrome.* APIs) and the extension.
// Loads no shared files: Chrome injects a file once per frame, so a file listed here too would be skipped
// in the main-world entry.

// marks our messages on the page's window, which Netflix's own scripts use too
const CHANNEL = 'player-assistant';

const WATCH_PAGE = /^https:\/\/(www\.)?netflix\.com\/watch\//;

const CHECK_DELAY = 100; // ms; Netflix changes the DOM constantly, so checks are coalesced

// ---- state ----

const pending_asks = []; // sendResponse callbacks of popup requests waiting for the page's status
let watching = null; // last state sent to the background worker
let check_timer = null;

// ---- messages with netflix-page.js ----

const postToPage = (msg, value) => {
    window.postMessage({
        channel: CHANNEL,
        target: 'netflix-page',
        msg,
        value
    }, window.location.origin);
};

// only from this window, not from an iframe
const isFromPage = (event) => event.source === window && event.data?.channel === CHANNEL && event.data.target == 'netflix-bridge';

// the page script runs at document_start, so it is already listening; it fills in defaults for anything not stored
const sendOffsetsToPage = () => {
    chrome.storage.local.get(null, (stored) => postToPage('offsets', stored));
};

// ---- activation ----

// Player Assistant is on while a watch page shows a <video>
const reportWatchingState = () => {
    check_timer = null;
    const now = WATCH_PAGE.test(location.href) && document.querySelector('video') !== null;
    if (now === watching) return;

    watching = now;
    chrome.runtime.sendMessage({ msg: 'action', value: now ? 'on' : 'off' });
};

// ---- start ----

// the page's status answers every popup request waiting for it
window.addEventListener('message', (event) => {
    if (isFromPage(event) && event.data.msg == 'ask') {
        pending_asks.splice(0).forEach((sendResponse) => sendResponse(event.data.value));
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.msg != 'ask') return;

    pending_asks.push(sendResponse);
    postToPage('ask');
    return true; // keep the request open until the page answers
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') sendOffsetsToPage();
});
sendOffsetsToPage();

// in-app navigation always adds or removes the player, so DOM changes also cover URL changes
new MutationObserver(() => {
    if (!check_timer) check_timer = setTimeout(reportWatchingState, CHECK_DELAY);
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});
reportWatchingState();
