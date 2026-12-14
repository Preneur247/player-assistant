// Isolated-world content script on Netflix, next to netflix-player.js in the main world.
//   1. Activation   on while a watch page shows a <video>, reported to the background worker
//   2. Shortcuts    Netflix's <video> as a Player, controlled by the keys while on
//   3. Messages     with the background worker, the popup and netflix-player.js
//   4. Init         runs last, once every section above is defined
import { getAction, runPlayerAction } from '../shared/shortcuts.ts';
import { getStatus } from '../shared/status.ts';
import { offsets, keepOffsetsUpToDate } from '../shared/offsets.ts';
import type { Player } from '../shared/shortcuts.ts';
import type { PlayerCommand } from './netflix-player.ts';
import type { ActiveMessage } from '../background/background.ts';
import type { AskMessage } from '../popup/popup.ts';

// looked up on every use: Netflix replaces the <video> when the episode changes
const getVideo = () => document.querySelector('video');


// ==== 1. Activation ====

const WATCH_PAGE = /^https:\/\/(www\.)?netflix\.com\/watch\//;
const CHECK_DELAY = 100; // ms; Netflix changes the DOM constantly, so checks are coalesced

let is_watching: boolean | null = null; // last state reported
let check_timer: number | null = null;
let shortcuts: AbortController | null = null; // the keydown listener, registered only while watching

const reportWatchingState = () => {
    check_timer = null;
    const is_watching_now = WATCH_PAGE.test(location.href) && getVideo() !== null;
    if (is_watching_now === is_watching) return;

    is_watching = is_watching_now;
    if (is_watching_now) {
        shortcuts = new AbortController();
        window.addEventListener('keydown', onKeydown, { signal: shortcuts.signal });
    }
    else shortcuts?.abort();
    reportActive(is_watching_now);
};

// in-app navigation always adds or removes the player, so DOM changes also cover URL changes
new MutationObserver(() => {
    if (!check_timer) check_timer = setTimeout(reportWatchingState, CHECK_DELAY);
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});


// ==== 2. Shortcuts ====

// Time in seconds, volume in whole percent. Netflix's playback breaks if currentTime is set, so seeking, the volume
// and the captions go through its player API in netflix-player.js.
const netflixPlayer = (video: HTMLVideoElement): Player => ({
    getTime: () => video.currentTime,
    seek: (seconds) => postToPlayer('seek', seconds * 1000),
    getDuration: () => video.duration,
    getSpeed: () => video.playbackRate,
    setSpeed: (speed) => { video.playbackRate = speed; },
    getVolume: () => Math.round(video.volume * 100),
    setVolume: (percent) => postToPlayer('setVolume', percent / 100),
    togglePlay: () => {},
    toggleMute: () => {},
    toggleFullscreen: () => {},
    nextEpisode: () => {
        const button = NEXT_EPISODE_BUTTONS
            .map((selector) => document.querySelector<HTMLElement>(selector))
            .find(Boolean);
        if (button) button.click();
        else console.log('[Player Assistant]: No next episode or button has not been loaded.');
    },
    toggleCaptions: () => postToPlayer('toggleCaptions')
});

// bubble phase and no stopPropagation, so Netflix's own keys keep working
const onKeydown = (event: KeyboardEvent) => {
    const video = getVideo();
    if (!video) return;

    const action = getAction(event);
    if (!action) return;
    if (action.name == 'volumeDown' && isSkipIntroShown()) return;

    runPlayerAction(action, netflixPlayer(video), offsets);
};

const NEXT_EPISODE_BUTTONS = [
    '[data-uia="control-next"]',
    '[data-uia="next-episode-seamless-button"]',
    '[data-uia="next-episode-seamless-button-draining"]'
];

// while the skip-intro button shows, S is left to Netflix, which uses it to skip the intro
const isSkipIntroShown = () => document.getElementsByClassName('skip-credits').length != 0;


// ==== 3. Messages ====

// background worker: Player Assistant turned on or off in this tab, which switches the toolbar icon
const reportActive = (on: boolean) => {
    chrome.runtime.sendMessage<ActiveMessage>({
        msg: 'action',
        value: on ? 'on' : 'off'
    });
};

// popup: answered while an episode plays; otherwise the popup gets no answer
chrome.runtime.onMessage.addListener((message: AskMessage, sender, sendResponse) => {
    const video = getVideo();
    if (message.msg == 'ask' && is_watching && video) sendResponse(getStatus(netflixPlayer(video)));
});

// netflix-player.js: commands that need Netflix's player API, which only the main world can reach
const CHANNEL = 'player-assistant'; // marks our messages on the window, which Netflix's own scripts use too

const postToPlayer = (command: PlayerCommand, value?: number) => {
    console.log(`[Player Assistant]: Sending command ${command} with value ${value} to netflix-player.js`);
    window.postMessage({
        channel: CHANNEL,
        command,
        value
    }, window.location.origin);
};


// ==== 4. Init ====

reportWatchingState();
keepOffsetsUpToDate();
