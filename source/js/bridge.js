'use strict';
// Relays messages between pa4nf.js (page's main world, no chrome.* APIs) and the extension.
// shared/constants.js is loaded before this file
const { DEFAULT_OFFSETS } = globalThis.PlayerAssistant.constants;

// pa4nf.js may start before or after this script, so offsets are sent on start and on request
const sendOffsetsToPage = () => {
    chrome.storage.local.get({
        ...DEFAULT_OFFSETS
    }, (storage) => { // get back saved/default value
        window.postMessage({
            target: 'pa4nf',
            msg: 'init',
            value: {
                time_offset: storage.time_offset,
                speed_offset: storage.speed_offset,
                volume_offset: storage.volume_offset
            }
        }, "*");
    });
}

// forward msg('init'/'ask'/'action') from pa4nf to pa4nf/popup/bg
window.addEventListener("message", (event) => {
    if (!event.data.target || (event.data.target != 'bridge' && event.data.target != 'content')) return;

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
    else console.log('[Player Assistant]: BRIDGE received an unknown request.');
}, false);

// forward msg('ask'/'change offset') from popup to pa4nf
chrome.runtime.onMessage.addListener((req) => {
    if (!req.target || (req.target != 'bridge' && req.target != 'content')) return;

    if (req.msg == 'ask' || req.msg == 'change offset') {
        window.postMessage({target: 'pa4nf', msg: req.msg, for: req.for, value: req.value}, "*");
    }
    else console.log('[Player Assistant]: BRIDGE received an unknown request.');
})

sendOffsetsToPage();
