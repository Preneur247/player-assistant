// Content script for Netflix: its videos are controlled with its own player, which adds keys of its own.
import { startActivation } from '../activation/start.ts';
import { NETFLIX_KEYS, netflixPlayer } from '../controls/players/netflix-player.ts';

startActivation(netflixPlayer, NETFLIX_KEYS);
