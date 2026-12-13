// Main-world script on Netflix (see manifest), where Netflix's player API is reachable.
//   1. Player     the commands netflix.ts sends, run on the player of the episode being watched
//   2. Messages   commands from netflix.ts
// netflix.ts handles the shortcuts; this script only does what needs the player API.
import type { PlayerCommand } from '../shared/types.ts';


// ==== 1. Player ====

// the parts of Netflix's undocumented player API this script uses
interface NetflixTextTrack {
    bcp47: string; // language tag
}

interface NetflixPlayer {
    seek(ms: number): void;
    setVolume(volume: number): void; // 0-1
    getTextTrack(): NetflixTextTrack;
    getTextTrackList(): ArrayLike<NetflixTextTrack>;
    setTextTrack(track: NetflixTextTrack): void;
}

declare const netflix: {
    appContext: {
        state: {
            playerApp: {
                getAPI(): {
                    videoPlayer: {
                        getAllPlayerSessionIds(): string[];
                        getVideoPlayerBySessionId(id: string): NetflixPlayer;
                    };
                };
            };
        };
    };
};

// subtitle languages the captions command switches between
const CAPTION_LANGUAGES = ['zh-Hant', 'en'];

// Netflix's player of the episode being watched, or null when nothing is being watched.
// Looked up on every command: Netflix replaces the player when the episode changes.
const getWatchedPlayer = () => {
    const player_api = netflix.appContext.state.playerApp.getAPI().videoPlayer;
    const session_id = player_api.getAllPlayerSessionIds().find((id) => id.split('-')[0] == 'watch');
    return session_id === undefined ? null : player_api.getVideoPlayerBySessionId(session_id);
};

// time in ms, volume 0-1
const COMMANDS: Readonly<Record<PlayerCommand, (player: NetflixPlayer, value: number) => void>> = Object.freeze({
    seek: (player, ms) => player.seek(ms),
    setVolume: (player, volume) => player.setVolume(volume),
    toggleCaptions: (player) => {
        const current_language = player.getTextTrack().bcp47;
        const next_track = Array.from(player.getTextTrackList())
            .find((track) => track.bcp47 != current_language && CAPTION_LANGUAGES.includes(track.bcp47));
        if (next_track) player.setTextTrack(next_track);
    }
});

const runCommand = (command: PlayerCommand, value: number) => {
    try {
        const player = getWatchedPlayer();
        if (player) COMMANDS[command](player, value);
    }
    catch {
        // Netflix's player API is not ready yet or has changed
    }
};


// ==== 2. Messages ====

const CHANNEL = 'player-assistant'; // marks our messages on the window, which Netflix's own scripts use too

// only from this window, not from an iframe, and only with our marker
window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.channel !== CHANNEL) return;
    if (Object.hasOwn(COMMANDS, event.data.command)) runCommand(event.data.command, event.data.value);
});
