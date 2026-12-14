// The popup's status bars: what the content script with the activated video answers when the popup asks.

import { PLAYBACK_LIMITS } from './limits.ts';
import type { Player } from './shortcuts.ts';

// time in seconds, volume in whole percent
export interface Status {
    cur_time: number;
    cur_speed: number;
    cur_volume: number;
    duration: number;
    max_speed: number;
    max_volume: number;
}

export const getStatus = (player: Player): Status => ({
    cur_time: player.getTime(),
    cur_speed: player.getSpeed(),
    cur_volume: player.getVolume(),
    duration: player.getDuration(),
    max_speed: PLAYBACK_LIMITS.speed.max,
    max_volume: PLAYBACK_LIMITS.volume.max
});
