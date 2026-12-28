// Starts everything that controls a video once it is turned on.
import { checkOutOfView, deactivateIfExcluded, startActiveVideo } from './active-video.ts';
import { startShortcuts } from './shortcuts.ts';
import { startSite } from './site.ts';
import { startStatus } from './status.ts';
import type { CreatePlayer, SiteKeys } from './players/player.ts';
import { keepSettingsUpToDate } from '../../shared/settings.ts';


// a changed setting may turn the video off
const onSettingsRead = () => {
    deactivateIfExcluded();
    checkOutOfView();
};

// resolves once the settings are read
export const startControls = (createPlayer: CreatePlayer, site_keys?: SiteKeys) => {
    startActiveVideo(createPlayer);
    startShortcuts(site_keys);
    startStatus();
    startSite();
    return keepSettingsUpToDate(onSettingsRead);
};
