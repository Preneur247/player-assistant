// Content script for regular sites, in every frame: their videos are controlled with the HTML5 player.
import { startActivation } from '../activation/start.ts';
import { html5Player } from '../controls/players/html5-player.ts';

startActivation(html5Player);
