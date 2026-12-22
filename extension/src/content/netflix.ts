// Isolated-world content script on Netflix, next to netflix-player.js in the main world. Which video is active is
// decided in shared/activation.ts, as on regular sites.
//   1. Shortcuts    Netflix's <video> as a Player, controlled by the keys while it is active
//   2. Messages     with netflix-player.js
//   3. Init         runs last, once every section above is defined
import { getActivePlayer, startActivation } from '../shared/activation.ts';
import { getAction, runPlayerAction } from '../shared/shortcuts.ts';
import { steps, keepStepsUpToDate } from '../shared/steps.ts';
import type { Player } from '../shared/shortcuts.ts';
import type { PlayerCommand } from './netflix-player.ts';


// ==== 1. Shortcuts ====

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

// runs before Netflix's own handlers, which may stop the key or remove the skip-intro button; the key is never
// stopped here, so Netflix's own keys keep working
const onKeydown = (event: KeyboardEvent) => {
    const player = getActivePlayer();
    if (!player) return;

    const action = getAction(event);
    if (!action) return;
    if (action.name == 'volumeDown' && isSkipIntroShown()) return;

    runPlayerAction(action, player, steps);
};

const NEXT_EPISODE_BUTTONS = [
    '[data-uia="control-next"]',
    '[data-uia="next-episode-seamless-button"]',
    '[data-uia="next-episode-seamless-button-draining"]'
];

// while the skip-intro button shows, S is left to Netflix, which uses it to skip the intro
const isSkipIntroShown = () => document.getElementsByClassName('skip-credits').length != 0;


// ==== 2. Messages ====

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


// ==== 3. Init ====

keepStepsUpToDate();
window.addEventListener('keydown', onKeydown, true);
startActivation({ createPlayer: netflixPlayer });
