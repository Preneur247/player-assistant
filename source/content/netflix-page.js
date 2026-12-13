'use strict';
// Runs in the page's main world (see manifest) to reach Netflix's player API; no chrome.* APIs here,
// so netflix-bridge.js relays its messages. The manifest loads shared/constants.js and shared/shortcuts.js
// right before this file, where Netflix's scripts can see them: keep them in this scope and remove the global
const { constants: { DEFAULT_OFFSETS, PLAYBACK_LIMITS }, shortcuts: { getAction, nextSpeed, nextVolume } } = globalThis.PlayerAssistant;
delete globalThis.PlayerAssistant;

// messages with netflix-bridge.js carry this marker, so Netflix's own window messages are never mistaken for them
const CHANNEL = 'player-assistant';

// subtitle languages the captions shortcut switches between
const CAPTION_LANGUAGES = ['zh-Hant', 'en'];

// ---- state ----

// looked up on every key press and status request: Netflix replaces them when the episode changes
let player_api = null; // Netflix's video player API
let player = null; // the player of the episode being watched
let video = null; // its <video>, used for the playback rate

// time in ms, as the player API uses; volume in whole percent
let time_offset = 0;
let speed_offset = 0;
let volume_offset = 0;

// ---- helpers ----

// looked up on use: the netflix global may not be ready when this script starts
const getPlayerApi = () => netflix.appContext.state.playerApp.getAPI().videoPlayer;

// index of the watch session among the player's sessions, or -1 when nothing is being watched
const getWatchSessionIndex = () => {
    for (let index in player_api.getAllPlayerSessionIds()) {
        if (player_api.getAllPlayerSessionIds()[index].split('-')[0] == 'watch') {
            return index;
        }
    }

    return -1;
}

// the only place that touches the Netflix player's volume (0-1); everything else uses whole percent
const getVolumePercent = () => Math.round(player.getVolume() * 100);
const setVolumePercent = (percent) => player.setVolume(percent / 100);

// stored values, defaults for the rest
const applyOffsets = (stored) => {
    const offsets = { ...DEFAULT_OFFSETS, ...stored };
    time_offset = offsets.time_offset * 1000;
    speed_offset = offsets.speed_offset;
    volume_offset = offsets.volume_offset;
}

// ---- shortcuts ----

const onKeydown = (event) => {
    try {
        if (!/https:\/\/(www\.)?netflix\.com\/watch\/.*/.test(window.location.href)) return;

        player_api = getPlayerApi();
        if (getWatchSessionIndex() == -1) return;

        const action = getAction(event);
        if (!action) return;

        player = player_api.getVideoPlayerBySessionId(player_api.getAllPlayerSessionIds()[getWatchSessionIndex()]);
        video = document.getElementsByTagName('video')[0];

        switch (action.name) {
            /***** time forward/rewind *****/
            case 'seekForward':
                player.seek(player.getCurrentTime() + time_offset);
                break;
            case 'seekBackward':
                player.seek(player.getCurrentTime() - time_offset);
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
                // while the skip-intro button shows, leave S to Netflix, which uses it to skip the intro
                if (document.getElementsByClassName('skip-credits').length != 0) break;

                setVolumePercent(nextVolume(getVolumePercent(), -volume_offset));
                break;
            /***** next episode *****/
            case 'nextEpisode':
                try {
                    const next_button = document.querySelector('[data-uia="control-next"]') || document.querySelector('[data-uia="next-episode-seamless-button"]') || document.querySelector('[data-uia="next-episode-seamless-button-draining"]');
                    next_button.click();
                }
                catch (exception) {
                    console.log('[Player Assistant]: No next episode or button has not been loaded.');
                }
                break;
            /***** switch text track *****/
            case 'toggleCaptions':
                const current_language = player.getTextTrack().bcp47;
                for (let track of player.getTextTrackList()) {
                    if (track.bcp47 != current_language && CAPTION_LANGUAGES.includes(track.bcp47)) {
                        player.setTextTrack(track);
                        break;
                    }
                }
                break;
            /***** start/end *****/
            case 'jumpToStart':
                player.seek(0);
                break;
            case 'jumpToEnd':
                player.seek(player.getDuration());
                break;
            /***** jump *****/
            case 'jumpToFraction':
                player.seek(player.getDuration() * action.fraction);
                break;
            default: break; // actions for regular sites only
        }
    }
    catch (exception) { }
}

// ---- start ----

// this script runs at document_start (see manifest), before netflix-bridge.js: use the defaults until
// the bridge sends the stored offsets
applyOffsets({});

// receive msg('offsets'/'ask') from netflix-bridge; only from this window, not from an iframe
window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.channel !== CHANNEL || event.data.target != 'netflix-page') return;

    if (event.data.msg == 'offsets') {
        applyOffsets(event.data.value);
    }
    else if (event.data.msg == "ask") {
        player_api = getPlayerApi();
        player = player_api.getVideoPlayerBySessionId(player_api.getAllPlayerSessionIds()[getWatchSessionIndex()]);
        video = document.getElementsByTagName('video')[0];

        window.postMessage({
            channel: CHANNEL,
            target: 'netflix-bridge',
            msg: 'ask',
            value: {
                cur_time: player.getCurrentTime() / 1000,
                cur_speed: video.playbackRate,
                cur_volume: getVolumePercent(),
                duration: player.getDuration() / 1000,
                max_speed: PLAYBACK_LIMITS.speed.max,
                max_volume: PLAYBACK_LIMITS.volume.max,
            }
        }, window.location.origin);
    }
    else console.log('[Player Assistant]: NETFLIX-PAGE received an unknown request.');
}, false);

window.addEventListener('keydown', onKeydown, false);
