'use strict';
// Runs in the page's main world (see manifest) to reach Netflix's player API; no chrome.* APIs here,
// so netflix-bridge.js relays its messages. The manifest loads shared/constants.js and shared/shortcuts.js
// right before this file, where Netflix's scripts can see them: keep them in this scope and remove the global
const { constants: { DEFAULT_OFFSETS, PLAYBACK_LIMITS }, shortcuts: { getAction, nextSpeed, nextVolume } } = globalThis.PlayerAssistant;
delete globalThis.PlayerAssistant;

// event handler for 'keydown'
const keyboardAction = (event) => { // #functions = 7
    try {
        if (!/https:\/\/(www\.)?netflix\.com\/watch\/.*/.test(window.location.href)) return;

        vp = getVideoPlayerAPI();
        if (getSessionID() == -1) return;

        const action = getAction(event);
        if (!action) return;

        pa = vp.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[getSessionID()]);
        video = document.getElementsByTagName('video')[0];

        switch (action.name) {
            /***** time forward/rewind *****/
            case 'seekForward':
                pa.seek(pa.getCurrentTime() + time_offset);
                break;
            case 'seekBackward':
                pa.seek(pa.getCurrentTime() - time_offset);
                break;
            /***** playback speed fast/slow/default *****/
            case 'speedUp':
                video.playbackRate = nextSpeed(video.playbackRate, speed_offset);
                break;
            case 'speedDown':
                video.playbackRate = nextSpeed(video.playbackRate, -speed_offset);
                break;
            case 'speedReset':
                video.playbackRate = 1;
                break;
            /***** volume up/down *****/
            case 'volumeUp':
                setVolumePercent(nextVolume(getVolumePercent(), volume_offset));
                break;
            case 'volumeDown':
                if (document.getElementsByClassName('skip-credits').length != 0) break; // skip intro

                setVolumePercent(nextVolume(getVolumePercent(), -volume_offset));
                break;
            /***** next episode *****/
            case 'nextEpisode':
                try {
                    const next_btn = document.querySelector('[data-uia="control-next"]') || document.querySelector('[data-uia="next-episode-seamless-button"]') || document.querySelector('[data-uia="next-episode-seamless-button-draining"]');
                    next_btn.click();
                }
                catch (exception) {
                    console.log('[Player Assistant]: No next episode or button has not been loaded.');
                }
                break;
            /***** switch text track *****/
            case 'toggleCaptions':
                const lang_set = ['zh-Hant', 'en'];
                const cur_track_bcp47 = pa.getTextTrack().bcp47;
                for (let tmp_track of pa.getTextTrackList()) {
                    if (tmp_track.bcp47 != cur_track_bcp47 && lang_set.includes(tmp_track.bcp47)) {
                        pa.setTextTrack(tmp_track);
                        break;
                    }
                }
                break;
            /***** start/end *****/
            case 'jumpToStart':
                pa.seek(0);
                break;
            case 'jumpToEnd':
                pa.seek(pa.getDuration());
                break;
            /***** jump *****/
            case 'jumpToFraction':
                pa.seek(pa.getDuration() * action.fraction);
                break;
            default: break; // actions for regular sites only
        }
    }
    catch (exception) { }
}

// the only place that touches the Netflix player's volume (0-1); everything else uses whole percent
const getVolumePercent = () => Math.round(pa.getVolume() * 100);
const setVolumePercent = (percent) => pa.setVolume(percent / 100);

const getSessionID = () => {
    for (let index in vp.getAllPlayerSessionIds()) {
        if (vp.getAllPlayerSessionIds()[index].split('-')[0] == 'watch') {
            return index;
        }
    }

    return -1;
}

// looked up on use: the netflix global may not be ready when this script starts
const getVideoPlayerAPI = () => netflix.appContext.state.playerApp.getAPI().videoPlayer;

let vp = null;
let pa = null;
let video = null;

let time_offset = 0; // ms, as the player API uses
let speed_offset = 0;
let volume_offset = 0;

// stored values, defaults for the rest
const applyOffsets = (stored) => {
    const offsets = { ...DEFAULT_OFFSETS, ...stored };
    time_offset = offsets.time_offset * 1000;
    speed_offset = offsets.speed_offset;
    volume_offset = offsets.volume_offset;
}

// this script runs at document_start (see manifest), before netflix-bridge.js: use the defaults until
// the bridge sends the stored offsets
applyOffsets({});

// messages with netflix-bridge.js carry this marker, so Netflix's own window messages are never mistaken for them
const CHANNEL = 'player-assistant';

// receive msg('offsets'/'ask') from netflix-bridge; only from this window, not from an iframe
window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.channel !== CHANNEL || event.data.target != 'netflix-page') return;

    if (event.data.msg == 'offsets') {
        applyOffsets(event.data.value);
    }
    else if (event.data.msg == "ask") {
        vp = getVideoPlayerAPI();
        pa = vp.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[getSessionID()]);
        video = document.getElementsByTagName('video')[0];

        window.postMessage({
            channel: CHANNEL,
            target: 'netflix-bridge',
            msg: 'ask',
            value: {
                cur_time: pa.getCurrentTime() / 1000,
                cur_speed: video.playbackRate,
                cur_volume: getVolumePercent(),
                duration: pa.getDuration() / 1000,
                max_speed: PLAYBACK_LIMITS.speed.max,
                max_volume: PLAYBACK_LIMITS.volume.max,
            }
        }, window.location.origin);
    }
    else console.log('[Player Assistant]: NETFLIX-PAGE received an unknown request.');
}, false);

window.addEventListener('keydown', keyboardAction, false);