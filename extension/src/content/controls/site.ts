// The site of the tab's page, which decides for every frame of the tab, and whether the user has excluded it.
//   1. Site      its name and icon
//   2. Excluded  whether Player Assistant stays off there
//   3. Start     startSite, which answers the popup's site request
import type { GetSiteMessage, Site } from '../../shared/messages.ts';
import { isExcluded, toSite } from '../../shared/settings.ts';


// ==== 1. Site ====

// this frame's origin, or the top frame's for an iframe; "null" for a page that has none
const getPageOrigin = () => location.ancestorOrigins[location.ancestorOrigins.length - 1] ?? location.origin;

const readSiteName = () => {
    const origin = getPageOrigin();
    return origin == 'null' ? '' : toSite(new URL(origin).hostname);
};

// the icon the page declares; an iframe cannot read the top page's, so it takes the site's /favicon.ico
const getSiteIcon = () => {
    const declared = window == top ? document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href : null;
    return declared || getPageOrigin() + '/favicon.ico';
};

export const getSite = (): Site => ({
    name: readSiteName(),
    icon: getSiteIcon()
});


// ==== 2. Excluded ====

export const isSiteExcluded = () => isExcluded(readSiteName());


// ==== 3. Start ====

const onMessage = (message: GetSiteMessage, sender: chrome.runtime.MessageSender, sendResponse: (site: Site) => void) => {
    if (message.msg == 'get_site') sendResponse(getSite());
};

export const startSite = () => chrome.runtime.onMessage.addListener(onMessage);
