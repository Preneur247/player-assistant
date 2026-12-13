// Isolated-world content script on Netflix, next to netflix-player.js in the main world.
//   1. Player       Netflix's <video> in the shape shortcuts.js expects
//   2. Activation   on while a watch page shows a <video>, reported to the background worker
//   3. Shortcuts    keys control the player while on
//   4. Messages     with the background worker, the popup and netflix-player.js
//   5. Start        runs last, once every section above is defined
import { getAction, runPlayerAction, getStatus } from '../shared/shortcuts.ts';
import { offsets } from '../shared/storage.ts'; // kept up to date with storage
import type { ActionName, Player, PlayerCommand, RuntimeMessage } from '../shared/types.ts';


// ==== 1. Player ====

// looked up on every use: Netflix replaces the <video> when the episode changes
const getVideo = () => document.querySelector('video');

// Time in seconds, volume in whole percent. Netflix's playback breaks if currentTime is set, so seeking and the
// volume go through its player API in netflix-player.js.
const netflixPlayer = (video: HTMLVideoElement): Player => ({
    getTime: () => video.currentTime,
    seek: (seconds) => postToPlayer('seek', seconds * 1000),
    getDuration: () => video.duration,
    getSpeed: () => video.playbackRate,
    setSpeed: (speed) => { video.playbackRate = speed; },
    getVolume: () => Math.round(video.volume * 100),
    setVolume: (percent) => postToPlayer('setVolume', percent / 100)
});


// ==== 2. Activation ====

const WATCH_PAGE = /^https:\/\/(www\.)?netflix\.com\/watch\//;
const CHECK_DELAY = 100; // ms; Netflix changes the DOM constantly, so checks are coalesced

let watching: boolean | null = null; // last state reported
let check_timer: number | null = null;

const reportWatchingState = () => {
    check_timer = null;
    const now = WATCH_PAGE.test(location.href) && getVideo() !== null;
    if (now === watching) return;

    watching = now;
    reportActive(now);
};

// in-app navigation always adds or removes the player, so DOM changes also cover URL changes
new MutationObserver(() => {
    if (!check_timer) check_timer = setTimeout(reportWatchingState, CHECK_DELAY);
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});


// ==== 3. Shortcuts ====

// the next-episode button, in the order they are tried
const NEXT_EPISODE_BUTTONS = [
    '[data-uia="control-next"]',
    '[data-uia="next-episode-seamless-button"]',
    '[data-uia="next-episode-seamless-button-draining"]'
];

// keys only Netflix has, handled here instead of through runPlayerAction
const NETFLIX_ACTIONS: Readonly<Partial<Record<ActionName, () => void>>> = Object.freeze({
    nextEpisode: () => {
        const button = NEXT_EPISODE_BUTTONS
            .map((selector) => document.querySelector<HTMLElement>(selector))
            .find(Boolean);
        if (button) button.click();
        else console.log('[Player Assistant]: No next episode or button has not been loaded.');
    },
    toggleCaptions: () => postToPlayer('toggleCaptions')
});

// while the skip-intro button shows, S is left to Netflix, which uses it to skip the intro
const isSkipIntroShown = () => document.getElementsByClassName('skip-credits').length != 0;

// bubble phase and no stopPropagation, so Netflix's own keys keep working
const onKeydown = (event: KeyboardEvent) => {
    const video = getVideo();
    if (!watching || !video) return;

    const action = getAction(event);
    if (!action) return;
    if (action.name == 'volumeDown' && isSkipIntroShown()) return;

    const netflixAction = NETFLIX_ACTIONS[action.name];
    if (netflixAction) netflixAction();
    else runPlayerAction(action, netflixPlayer(video), offsets); // the toggles are left to Netflix
};

window.addEventListener('keydown', onKeydown);


// ==== 4. Messages ====

// background worker: Player Assistant turned on or off in this tab, which switches the toolbar icon
const reportActive = (on: boolean) => {
    chrome.runtime.sendMessage<RuntimeMessage>({
        msg: 'action',
        value: on ? 'on' : 'off'
    });
};

// popup: answered while an episode plays; otherwise the popup gets no answer
chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
    const video = getVideo();
    if (message.msg == 'ask' && watching && video) sendResponse(getStatus(netflixPlayer(video)));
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


// ==== 5. Start ====
reportWatchingState();
