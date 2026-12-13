'use strict';
// The stored settings the content scripts use, read on load and kept up to date; needs constants.js.
// Loaded by generic.js and netflix.js.
(() => {
    const PA = globalThis.PlayerAssistant = globalThis.PlayerAssistant || {};
    const { DEFAULT_OFFSETS } = PA.constants;

    // time in seconds, volume in whole percent; the defaults until storage answers
    const offsets = { ...DEFAULT_OFFSETS };

    // stored offsets, defaults for anything not stored
    const loadOffsets = async () => {
        Object.assign(offsets, await chrome.storage.local.get(DEFAULT_OFFSETS));
    };

    chrome.storage.local.onChanged.addListener(loadOffsets);
    loadOffsets();

    PA.storage = Object.freeze({ offsets });
})();
