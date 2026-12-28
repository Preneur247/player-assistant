// The site of the browser tab the popup was opened on, and the excluded sites, for every part of the popup that shows
// them. Such a part passes onSitesChange what shows them, which runs again on each change.
//   1. Showing        again on each change
//   2. Current site   asked from the browser tab
//   3. Excluded       whether the current site is, and excluding or including one
import type { GetSiteMessage, Site } from '../../shared/messages.ts';
import { isExcluded, saveSettings, settings } from '../../shared/settings.ts';


// ==== 1. Showing ====

const shows: (() => void)[] = [];

export const onSitesChange = (show: () => void) => shows.push(show);

export const showSites = () => {
    for (const show of shows) show();
};


// ==== 2. Current site ====

// null on a page without a site, and on one Player Assistant does not run on
let current_site: Site | null = null;

export const getCurrentSite = () => current_site;

// only the tab's top frame knows its page
const requestSite = async () => {
    const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });
    if (tab?.id === undefined) return null;
    const site = await chrome.tabs.sendMessage<GetSiteMessage, Site | undefined>(tab.id, { msg: 'get_site' }, { frameId: 0 }).catch(() => undefined);
    return site?.name ? site : null;
};

export const askSite = async () => {
    const site = await requestSite();
    const changed = site?.name != current_site?.name || site?.icon != current_site?.icon;
    current_site = site;
    if (changed) showSites();
};


// ==== 3. Excluded ====

export const isCurrentSiteExcluded = () => current_site !== null && isExcluded(current_site.name);

// shows the change at once, and the stored sites again when Chrome refuses to save it, which gives false
const saveExcluded = async (names: string[]) => {
    settings.activation.excluded_sites = names;
    showSites();
    const saved = await saveSettings();
    if (!saved) showSites();
    return saved;
};

export const excludeSite = (name: string) => saveExcluded([...settings.activation.excluded_sites, name]);

export const includeSite = (name: string) => saveExcluded(settings.activation.excluded_sites.filter((excluded) => excluded != name));
