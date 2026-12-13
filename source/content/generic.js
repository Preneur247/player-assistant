'use strict';
// Content script for regular sites, in every frame. Clicking a video activates it; shortcuts then control it.
// shared/constants.js and shared/shortcuts.js are loaded before this file.
const { DEFAULT_OFFSETS, PLAYBACK_LIMITS } = globalThis.PlayerAssistant.constants;
const { getAction, nextSpeed, nextVolume } = globalThis.PlayerAssistant.shortcuts;

// ms to wait before toggling fullscreen, mute or playback ourselves: many sites handle these keys too,
// and the pending toggle is cancelled if the site already did it
const SITE_HANDLE_DELAY = 300;

// ---- state ----

let video = null; // the <video> Player Assistant controls in this frame, set by the last click on a video
let clicked_outside_video = true; // shortcuts are ignored after a click outside the video

// stored offsets; time in seconds, volume in whole percent
let time_offset = 0;
let speed_offset = 0;
let volume_offset = 0;

// listeners of the activated video; abort() removes them all at once
let video_listeners = null;

// ---- helpers ----

// the only place that touches <video>.volume (0-1); everything else uses whole percent
const getVolumePercent = () => Math.round(video.volume * 100);
const setVolumePercent = (percent) => { video.volume = percent / 100; };

const isEditing = (target) => {
    if (target.nodeName == 'INPUT' || target.contentEditable == 'true') {
        return true;
    }
    else return false;
}

const isClickWithinVideo = (click_coord, video_rect) => {
    if ((video_rect.left <= click_coord.x && click_coord.x <= video_rect.right) &&
        (video_rect.top  <= click_coord.y && click_coord.y <= video_rect.bottom)) {
        return true;
    }
    else return false;
}

// stored offsets, defaults for anything not stored; read on start and whenever storage changes
const loadOffsets = () => {
    chrome.storage.local.get({
        ...DEFAULT_OFFSETS
    }, (storage) => {
        time_offset = storage.time_offset;
        speed_offset = storage.speed_offset;
        volume_offset = storage.volume_offset;
    });
}

// Runs `toggle` after SITE_HANDLE_DELAY unless the site handles the key itself first, which shows as one of
// `event_names` firing on `target` (the toggle's own effect fires them too, which only clears a spent timer).
// A toggle still pending when another video is activated is dropped.
const toggleUnlessSiteDoes = (target, event_names, toggle) => {
    const { signal } = video_listeners;
    const timer = setTimeout(() => {
        if (!signal.aborted) toggle();
    }, SITE_HANDLE_DELAY);
    for (const name of event_names) {
        target.addEventListener(name, () => clearTimeout(timer), {
            capture: true,
            once: true,
            signal
        });
    }
}

// 'progress': a video stuck before its buffered range is nudged by seeking away and back
const unstickPlayback = () => {
    if (video.buffered.length > 0 && video.buffered.start(0) > video.currentTime) {
        const current_time = video.currentTime;
        video.currentTime = video.buffered.start(0);
        video.currentTime = current_time;
    }
}

// ---- shortcuts ----

const onKeydown = (event) => {
    if (clicked_outside_video || isEditing(event.target)) return;

    const action = getAction(event);
    if (!action) return;

    switch (action.name) {
        /***** time forward/rewind *****/
        case 'seekForward':
            video.currentTime += time_offset;
            event.stopImmediatePropagation();
            break;
        case 'seekBackward':
            video.currentTime -= time_offset;
            event.stopImmediatePropagation();
            break;
        /***** playback speed fast/slow/default *****/
        case 'speedUp':
            video.playbackRate = nextSpeed(video.playbackRate, speed_offset);
            event.stopImmediatePropagation();
            break;
        case 'speedDown':
            video.playbackRate = nextSpeed(video.playbackRate, -speed_offset);
            event.stopImmediatePropagation();
            break;
        case 'speedReset':
            video.playbackRate = 1;
            event.stopImmediatePropagation();
            break;
        /***** volume up/down *****/
        case 'volumeUp':
            if (video.muted) video.muted = false; // unmute when adjusting volume

            setVolumePercent(nextVolume(getVolumePercent(), volume_offset));
            event.stopImmediatePropagation();
            break;
        case 'volumeDown':
            if (video.muted) video.muted = false; // unmute when adjusting volume

            setVolumePercent(nextVolume(getVolumePercent(), -volume_offset));
            event.stopImmediatePropagation();
            break;
        /***** enter/exit fullscreen *****/
        case 'toggleFullscreen':
            toggleUnlessSiteDoes(document, ['fullscreenchange', 'webkitfullscreenchange'], () => {
                if (document.fullscreen) document.exitFullscreen();
                else video.requestFullscreen();
            });
            break;
        /***** mute/unmute *****/
        case 'toggleMute':
            toggleUnlessSiteDoes(video, ['volumechange'], () => {
                video.muted = !video.muted;
            });
            break;
        /***** play/pause *****/
        case 'togglePlay':
            toggleUnlessSiteDoes(video, ['play', 'pause'], () => {
                if (video.paused) video.play();
                else video.pause();
            });
            event.preventDefault(); // prevent from scrolling down
            break;
        /***** start/end *****/
        case 'jumpToStart':
            video.currentTime = 0;
            event.preventDefault(); // prevent from scrolling to the top
            event.stopImmediatePropagation();
            break;
        case 'jumpToEnd':
            video.currentTime = video.duration;
            event.preventDefault(); // prevent from scrolling to the bottom
            event.stopImmediatePropagation();
            break;
        /***** jump *****/
        case 'jumpToFraction':
            video.currentTime = video.duration * action.fraction;
            break;
        default: break; // Netflix-only actions
    }
}

// ---- activating a video ----

const deactivateVideo = () => {
    if (video) {
        video_listeners.abort(); // also drops listeners of toggles still pending
        chrome.runtime.sendMessage({ msg: 'action', value: 'off' });
    }
}

const activateVideo = (clicked_video) => {
    video = clicked_video;
    video_listeners = new AbortController();
    const options = {
        capture: true,
        signal: video_listeners.signal
    };

    window.addEventListener('keydown', onKeydown, options);
    video.addEventListener('progress', unstickPlayback, options);

    setTimeout(() => {
        chrome.runtime.sendMessage({ msg: 'action', value: 'on' });
        console.log('[Player Assistant]: PA has been enabled/updated.');
    }, SITE_HANDLE_DELAY);
}

// a click on a video, or on an element holding exactly one video, activates that video
const onClick = (event) => {
    for (let elem of event.target.ownerDocument.elementsFromPoint(event.clientX, event.clientY)) {
        let clicked_video = null;

        if (elem.tagName == 'VIDEO') clicked_video = elem;
        else if (elem.getElementsByTagName('video').length == 1) clicked_video = elem.getElementsByTagName('video')[0];

        if (clicked_video && isClickWithinVideo({x: event.clientX, y: event.clientY}, clicked_video.getBoundingClientRect())) {
            clicked_outside_video = false;
            if (video != clicked_video) { // activate it, or switch to it
                deactivateVideo();
                activateVideo(clicked_video);
            }
            else console.log('[Player Assistant]: Clicked element is within video scope.');
            break;
        }
        else clicked_outside_video = true;
    }
}

// ---- start ----

// receive msg('ask') from popup; this script runs in every frame, and only the frame with an activated video answers
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.msg == 'ask') {
        if (!video) return;
        sendResponse({
            cur_time: video.currentTime,
            cur_speed: video.playbackRate,
            cur_volume: getVolumePercent(),
            duration: video.duration,
            max_speed: PLAYBACK_LIMITS.speed.max,
            max_volume: PLAYBACK_LIMITS.volume.max,
        });
    }
    else console.log('[Player Assistant]: GENERIC received an unknown request.');
})

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') loadOffsets();
});
loadOffsets();

window.addEventListener('load', () => {
    window.addEventListener('click', onClick, true);
});
