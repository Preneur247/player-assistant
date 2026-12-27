// Starts everything that controls a video once it is turned on.
import { checkOutOfView, startActiveVideo } from './active-video.ts';
import { startShortcuts } from './shortcuts.ts';
import { startStatus } from './status.ts';
import type { CreatePlayer, SiteKeys } from './players/player.ts';
import { keepSettingsUpToDate } from '../../shared/settings.ts';


// resolves once the settings are read
export const startControls = (createPlayer: CreatePlayer, site_keys?: SiteKeys) => {
    startActiveVideo(createPlayer);
    startShortcuts(site_keys);
    startStatus();
    return keepSettingsUpToDate(checkOutOfView);
};
