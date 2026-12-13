'use strict';
// shared/constants.js and shared/shortcuts.js are loaded before this file
const { DEFAULT_OFFSETS, PLAYBACK_LIMITS } = globalThis.PlayerAssistant.constants;
const { getAction, nextSpeed, nextVolume } = globalThis.PlayerAssistant.shortcuts;

// event handler for 'fullscreenchange'/'webkitfullscreenchange'
const detectFullscreenChange = () => {
    if (fullscreen_timer) {
        clearTimeout(fullscreen_timer);
        fullscreen_timer = null;
    }
}

// event handler for 'volumechange'
const detectVolumeChange = () => {
    if (mute_timer) {
        clearTimeout(mute_timer);
        mute_timer = null;
    }
}

// event handler for 'play/pause'
const detectPlayPuaseChange = () => {
    if (play_pause_timer) {
        clearTimeout(play_pause_timer);
        play_pause_timer = null;
    }
}

// event handler for 'progress'
const unstuck = () => {
    if (pa.buffered.length > 0 && pa.buffered.start(0) > pa.currentTime) {
        const temp = pa.currentTime;
        pa.currentTime = pa.buffered.start(0);
        pa.currentTime = temp;
    }
}

// event handler for 'keydown'
const keyboardAction = (event) => { // #functions = 8
    if (is_last_mouse_pos_not_within_video || isEditing(event.target)) return;

    const action = getAction(event);
    if (!action) return;

    switch (action.name) {
        /***** time forward/rewind *****/
        case 'seekForward':
            pa.currentTime += time_offset;
            event.stopImmediatePropagation();
            break;
        case 'seekBackward':
            pa.currentTime -= time_offset;
            event.stopImmediatePropagation();
            break;
        /***** playback speed fast/slow/default *****/
        case 'speedUp':
            pa.playbackRate = nextSpeed(pa.playbackRate, speed_offset);
            event.stopImmediatePropagation();
            break;
        case 'speedDown':
            pa.playbackRate = nextSpeed(pa.playbackRate, -speed_offset);
            event.stopImmediatePropagation();
            break;
        case 'speedReset':
            pa.playbackRate = 1;
            event.stopImmediatePropagation();
            break;
        /***** volume up/down *****/
        case 'volumeUp':
            if (pa.muted) pa.muted = false; // unmute when adjusting volume

            setVolumePercent(nextVolume(getVolumePercent(), volume_offset));
            event.stopImmediatePropagation();
            break;
        case 'volumeDown':
            if (pa.muted) pa.muted = false; // unmute when adjusting volume

            setVolumePercent(nextVolume(getVolumePercent(), -volume_offset));
            event.stopImmediatePropagation();
            break;
        /***** enter/exit fullscreen *****/
        case 'toggleFullscreen':
            fullscreen_timer = setTimeout(() => {
                if (document.fullscreen) document.exitFullscreen();
                else pa.requestFullscreen();
            }, timeout);
            break;
        /***** mute/unmute *****/
        case 'toggleMute':
            mute_timer = setTimeout(() => {
                pa.muted = !pa.muted;
            }, timeout);
            break;
        /***** play/pause *****/
        case 'togglePlay':
            play_pause_timer = setTimeout(() => {
                if (pa.paused) pa.play();
                else pa.pause();
            }, timeout);
            event.preventDefault(); // prevent from scrolling down
            break;
        /***** start/end *****/
        case 'jumpToStart':
            pa.currentTime = 0;
            event.preventDefault(); // prevent from scrolling to the top
            event.stopImmediatePropagation();
            break;
        case 'jumpToEnd':
            pa.currentTime = pa.duration;
            event.preventDefault(); // prevent from scrolling to the bottom
            event.stopImmediatePropagation();
            break;
        /***** jump *****/
        case 'jumpToFraction':
            pa.currentTime = pa.duration * action.fraction;
            break;
        default: break; // Netflix-only actions
    }
}

// the only place that touches <video>.volume (0-1); everything else uses whole percent
const getVolumePercent = () => Math.round(pa.volume * 100);
const setVolumePercent = (percent) => { pa.volume = percent / 100; };

const isEditing = (target) => {
    if (target.nodeName == 'INPUT' || target.contentEditable == 'true') {
        return true;
    }
    else return false;
}

// event handler for 'click'
const checkClickedElement = (event) => {
    for (let elem of event.target.ownerDocument.elementsFromPoint(event.clientX, event.clientY)) {
        let video = null;

        if (elem.tagName == 'VIDEO') video = elem;
        else if (elem.getElementsByTagName('video').length == 1) video = elem.getElementsByTagName('video')[0];
        else ;

        if (video && isClickWithinVideo({x: event.clientX, y: event.clientY}, video.getBoundingClientRect())) {
            is_last_mouse_pos_not_within_video = false;
            if (pa != video) { // enable/update pa
                disablePA();
                enablePA(video);
            }
            else console.log('[Player Assistant]: Clicked element is within video scope.');
            break;
        }
        else is_last_mouse_pos_not_within_video = true;
    }
}

const isClickWithinVideo = (click_coord, video_rect) => {
    if ((video_rect.left <= click_coord.x && click_coord.x <= video_rect.right) &&
        (video_rect.top  <= click_coord.y && click_coord.y <= video_rect.bottom)) {
        return true;
    }
    else return false;
}

const disablePA = () => {
    if (pa) {
        window.removeEventListener('keydown', keyboardAction, true);
        document.removeEventListener('fullscreenchange', detectFullscreenChange, true);
        document.removeEventListener('webkitfullscreenchange', detectFullscreenChange, true);
        pa.removeEventListener('volumechange', detectVolumeChange, true);
        pa.removeEventListener('play', detectPlayPuaseChange, true);
        pa.removeEventListener('pause', detectPlayPuaseChange, true);
        pa.removeEventListener('progress', unstuck, true);

        chrome.runtime.sendMessage({ target: 'bg', msg: 'action', value: 'off' });
    }
}

const enablePA = (video) => {
    pa = video;

    window.addEventListener('keydown', keyboardAction, true);
    document.addEventListener('fullscreenchange', detectFullscreenChange, true);
    document.addEventListener('webkitfullscreenchange', detectFullscreenChange, true);
    pa.addEventListener('volumechange', detectVolumeChange, true);
    pa.addEventListener('play', detectPlayPuaseChange, true);
    pa.addEventListener('pause', detectPlayPuaseChange, true);
    pa.addEventListener('progress', unstuck, true);

    setTimeout(() => {
        chrome.runtime.sendMessage({target: 'bg', msg: 'action', value: 'on'});
        console.log('[Player Assistant]: PA has been enabled/updated.');
    }, timeout);
}

let pa = null;

let is_last_mouse_pos_not_within_video = true;

let time_offset = 0;
let speed_offset = 0;
let volume_offset = 0;

const timeout = 300;
let fullscreen_timer = null;
let mute_timer = null;
let play_pause_timer = null;

// receive msg('ask') from popup; this script runs in every frame, and only the frame with an activated video answers
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.msg == 'ask') {
        if (!pa) return;
        sendResponse({
            cur_time: pa.currentTime,
            cur_speed: pa.playbackRate,
            cur_volume: getVolumePercent(),
            duration: pa.duration,
            max_speed: PLAYBACK_LIMITS.speed.max,
            max_volume: PLAYBACK_LIMITS.volume.max,
        });
    }
    else console.log('[Player Assistant]: GENERIC received an unknown request.');
})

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

chrome.storage.onChanged.addListener((changes, area) => {
    if (area == 'local') loadOffsets();
});
loadOffsets();

window.addEventListener('load', () => {
    window.addEventListener('click', checkClickedElement, true);
});
