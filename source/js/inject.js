'use strict';
// shared/constants.js is loaded before this file
const { DEFAULT_OFFSETS } = globalThis.PlayerAssistant.constants;

// run the shared scripts and pa4nf in the page's own context, in this order
for (const file of ['js/shared/constants.js', 'js/shared/shortcuts.js', 'js/pa4nf.js']) {
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = chrome.runtime.getURL(file);
    script.async = false; // keep insertion order
    document.body.appendChild(script);
}

// forward msg('init'/'ask'/'change offset') from pa4nf to pa4nf/popup/bg
window.addEventListener("message", (event) => {
    if (!event.data.target || (event.data.target != 'inject' && event.data.target != 'content')) return;

    if (event.data.msg == "init") {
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
    else console.log('[Player Assistant]: INJECT received an unknown request.');
}, false);

// forward msg('ask'/'change offset') from popup to pa4nf
chrome.runtime.onMessage.addListener((req) => {
    if (!req.target || (req.target != 'inject' && req.target != 'content')) return;

    if (req.msg == 'ask' || req.msg == 'change offset') {
        window.postMessage({target: 'pa4nf', msg: req.msg, for: req.for, value: req.value}, "*");
    }
    else console.log('[Player Assistant]: INJECT received an unknown request.');
})
