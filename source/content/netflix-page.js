'use strict';
// Main-world script on Netflix (see manifest), where Netflix's player API is reachable; it has no chrome.* APIs,
// so netflix-bridge.js relays its messages. The shared files are loaded right before it, where Netflix's scripts
// can see them: keep what is needed in this scope and remove the global.
const { constants: { DEFAULT_OFFSETS }, shortcuts: { getAction, runPlayerAction, getStatus } } = globalThis.PlayerAssistant;
delete globalThis.PlayerAssistant;

// marks our messages on the page's window, which Netflix's own scripts use too
const CHANNEL = 'player-assistant';

const WATCH_PAGE = /^https:\/\/(www\.)?netflix\.com\/watch\//;

// subtitle languages the captions shortcut switches between
const CAPTION_LANGUAGES = ['zh-Hant', 'en'];

// the next-episode button, in the order they are tried
const NEXT_EPISODE_BUTTONS = [
    '[data-uia="control-next"]',
    '[data-uia="next-episode-seamless-button"]',
    '[data-uia="next-episode-seamless-button-draining"]'
];

// ---- state ----

// time in seconds, volume in whole percent; the defaults apply until the bridge sends the stored offsets,
// since this script runs at document_start, before the bridge
let offsets = { ...DEFAULT_OFFSETS };

// ---- player adapter ----

// Netflix's player of the episode being watched and its <video>, or null when nothing is being watched.
// Looked up on every use: Netflix replaces the player when the episode changes.
const getWatched = () => {
    const player_api = netflix.appContext.state.playerApp.getAPI().videoPlayer;
    const session_id = player_api.getAllPlayerSessionIds().find((id) => id.split('-')[0] == 'watch');
    if (session_id === undefined) return null;

    return {
        player: player_api.getVideoPlayerBySessionId(session_id),
        video: document.getElementsByTagName('video')[0]
    };
};

// Netflix's player in the shape shortcuts.js expects: time in seconds (the API uses ms), volume in whole percent.
// The playback rate is set on the <video>.
const netflixPlayer = ({ player, video }) => ({
    getTime: () => player.getCurrentTime() / 1000,
    seek: (seconds) => player.seek(seconds * 1000),
    getDuration: () => player.getDuration() / 1000,
    getSpeed: () => video.playbackRate,
    setSpeed: (speed) => { video.playbackRate = speed; },
    getVolume: () => Math.round(player.getVolume() * 100),
    setVolume: (percent) => player.setVolume(percent / 100)
});

// ---- shortcuts ----

// keys only Netflix has, handled here instead of through runPlayerAction
const NETFLIX_ACTIONS = Object.freeze({
    nextEpisode: () => {
        const button = NEXT_EPISODE_BUTTONS.map((selector) => document.querySelector(selector)).find(Boolean);
        if (button) button.click();
        else console.log('[Player Assistant]: No next episode or button has not been loaded.');
    },
    toggleCaptions: ({ player }) => {
        const current_language = player.getTextTrack().bcp47;
        const next_track = Array.from(player.getTextTrackList())
            .find((track) => track.bcp47 != current_language && CAPTION_LANGUAGES.includes(track.bcp47));
        if (next_track) player.setTextTrack(next_track);
    }
});

// while the skip-intro button shows, S is left to Netflix, which uses it to skip the intro
const isSkipIntroShown = () => document.getElementsByClassName('skip-credits').length != 0;

const onKeydown = (event) => {
    try {
        if (!WATCH_PAGE.test(window.location.href)) return;

        const watched = getWatched();
        if (!watched) return;

        const action = getAction(event);
        if (!action) return;
        if (action.name == 'volumeDown' && isSkipIntroShown()) return;

        if (Object.hasOwn(NETFLIX_ACTIONS, action.name)) NETFLIX_ACTIONS[action.name](watched);
        else runPlayerAction(action, netflixPlayer(watched), offsets); // the toggles are left to Netflix
    }
    catch {
        // Netflix's player API is not ready yet or has changed; the key is left to Netflix
    }
};

// ---- messages with netflix-bridge.js ----

const postToBridge = (msg, value) => {
    window.postMessage({
        channel: CHANNEL,
        target: 'netflix-bridge',
        msg,
        value
    }, window.location.origin);
};

// only from this window, not from an iframe
const isFromBridge = (event) => event.source === window && event.data?.channel === CHANNEL && event.data.target == 'netflix-page';

const BRIDGE_MESSAGES = Object.freeze({
    // stored values, defaults for the rest
    offsets: (stored) => {
        offsets = { ...DEFAULT_OFFSETS, ...stored };
    },
    // status for the popup; no answer while nothing is being watched
    ask: () => {
        const watched = getWatched();
        if (watched) postToBridge('ask', getStatus(netflixPlayer(watched)));
    }
});

// ---- start ----

window.addEventListener('message', (event) => {
    if (isFromBridge(event) && Object.hasOwn(BRIDGE_MESSAGES, event.data.msg)) BRIDGE_MESSAGES[event.data.msg](event.data.value);
});

window.addEventListener('keydown', onKeydown);
