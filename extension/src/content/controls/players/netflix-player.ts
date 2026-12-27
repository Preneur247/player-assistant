// Netflix's player and the keys only Netflix has, next to netflix-api.ts in the main world.
//   1. Player    Netflix's <video>, its page buttons and its player API
//   2. Keys      NETFLIX_KEYS
//   3. Messages  to netflix-api.ts


import type { Player } from './player.ts';
import type { PlayerCommand } from './netflix-api.ts';


// ==== 1. Player ====

// the button that skips the intro, a recap or the like
const SKIP_BUTTON = '[data-uia^="player-skip-"], .watch-video--skip-content-button';

const NEXT_EPISODE_BUTTONS = [
    '[data-uia="control-next"]',
    '[data-uia="next-episode-seamless-button"]',
    '[data-uia="next-episode-seamless-button-draining"]'
];

// Time in seconds, volume in whole percent. Netflix's playback breaks if currentTime is set, so seeking, the volume
// and the captions go through its player API in netflix-api.ts.
export const netflixPlayer = (video: HTMLVideoElement): Player => ({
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
    toggleCaptions: () => postToPlayer('toggleCaptions'),
    skipIntro: () => document.querySelector<HTMLElement>(SKIP_BUTTON)?.click(),
    playNextEpisode: () => {
        const button = NEXT_EPISODE_BUTTONS
            .map((selector) => document.querySelector<HTMLElement>(selector))
            .find(Boolean);
        if (button) button.click();
        else console.log('[Player Assistant]: No next episode or button has not been loaded.');
    }
});


// ==== 2. Keys ====

const isSkipIntroShown = () => document.querySelector(SKIP_BUTTON) !== null;

// the site keys of Netflix, next to the standard and assistant keys every site shares
export const NETFLIX_KEYS = Object.freeze({
    KeyC: { name: 'toggleCaptions' },
    KeyS: {
        name: 'skipIntro',
        when: isSkipIntroShown
    },
    KeyN: { name: 'playNextEpisode' }
} as const);


// ==== 3. Messages ====

// commands that need Netflix's player API, which only the main world can reach
const CHANNEL = 'player-assistant-netflix-command'; // marks our messages on the window, which Netflix's own scripts use too

const postToPlayer = (command: PlayerCommand, value?: number) => {
    window.postMessage({
        channel: CHANNEL,
        command,
        value
    }, window.location.origin);
};
