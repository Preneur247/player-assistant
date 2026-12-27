// Starts the controls, and then the two ways a video is turned on. An entry script calls it with its site's player, and
// the keys only that site has.
import { startAutoActivation } from './auto-activation.ts';
import { startClickActivation } from './click-activation.ts';
import { startControls } from '../controls/start.ts';
import type { CreatePlayer, SiteKeys } from '../controls/players/player.ts';


// auto activation starts once the settings are read, so that a video already playing is not turned on against them
export const startActivation = async (createPlayer: CreatePlayer, site_keys?: SiteKeys) => {
    const settings_read = startControls(createPlayer, site_keys);
    startClickActivation();
    await settings_read;
    startAutoActivation();
};
