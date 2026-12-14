// Main-world script on Netflix (see manifest), where Netflix's player API is reachable. netflix.ts handles the
// shortcuts; this script only runs the commands that need the player API.
//   1. Netflix's player   the parts of its undocumented API this script uses, and the player being watched
//   2. Commands           what netflix.ts can ask for, run on that player
//   3. Messages           commands from netflix.ts


// ==== 1. Netflix's player ====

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

interface NetflixVideoPlayers {
    getAllPlayerSessionIds(): string[];
    getVideoPlayerBySessionId(id: string): NetflixPlayer;
}

declare const netflix: { appContext: { state: { playerApp: { getAPI(): { videoPlayer: NetflixVideoPlayers } } } } };

// The player of the episode being watched, or null when nothing is being watched. Looked up on every command:
// Netflix replaces the player when the episode changes.
const getWatchedPlayer = () => {
    const players = netflix.appContext.state.playerApp.getAPI().videoPlayer;
    const session_id = players.getAllPlayerSessionIds().find((id) => id.split('-')[0] == 'watch');
    return session_id === undefined ? null : players.getVideoPlayerBySessionId(session_id);
};


// ==== 2. Commands ====

// subtitle languages the captions command switches between; any region counts
const CAPTION_LANGUAGES = ['zh-Hant', 'en'];

// a tag's language and script, with what it leaves out filled in: zh-TW reads as zh-Hant, en-GB as en-Latn;
// null when it cannot be read
const toLanguageScript = (tag: string) => {
    try {
        const { language, script } = new Intl.Locale(tag).maximize();
        return `${language}-${script}`;
    }
    catch {
        return null; // not a language tag
    }
};

const WANTED_LANGUAGES = CAPTION_LANGUAGES.map(toLanguageScript);

const COMMANDS = Object.freeze({
    seek: (player: NetflixPlayer, ms: number) => player.seek(ms),
    setVolume: (player: NetflixPlayer, volume: number) => player.setVolume(volume), // 0-1
    toggleCaptions: (player: NetflixPlayer) => {
        const current_language = toLanguageScript(player.getTextTrack().bcp47);
        const next_track = Array.from(player.getTextTrackList()).find((track) => {
            const language = toLanguageScript(track.bcp47);
            return language !== null && language != current_language && WANTED_LANGUAGES.includes(language);
        });
        if (next_track) player.setTextTrack(next_track);
    }
});

// what netflix.ts sends over window messages
export type PlayerCommand = keyof typeof COMMANDS;

const runCommand = (command: PlayerCommand, value: number) => {
    try {
        const player = getWatchedPlayer();
        if (player) COMMANDS[command](player, value);
    }
    catch {
        // Netflix's player API is not ready yet or has changed
    }
};


// ==== 3. Messages ====

const CHANNEL = 'player-assistant'; // marks our messages on the window, which Netflix's own scripts use too

// only from this window, not from an iframe, and only with our marker
window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.channel !== CHANNEL) return;
    if (Object.hasOwn(COMMANDS, event.data.command)) runCommand(event.data.command, event.data.value);
});
