// The header: the button of the current site, and the card it opens, which excludes or includes the site.
import { getElement, setText } from '../utils/dom.ts';
import { excludeSite, getCurrentSite, includeSite, isCurrentSiteExcluded, onSitesChange } from '../utils/site.ts';
import type { Site } from '../../shared/messages.ts';
import { settings } from '../../shared/settings.ts';


// on the button and on the card; the site's first letter shows in place of an icon that does not load
const showIcons = (site: Site, excluded: boolean) => {
    for (const icon of document.querySelectorAll<HTMLElement>('.site_icon')) {
        const image = icon.querySelector('img')!;
        icon.dataset.letter = site.name[0];
        icon.classList.toggle('excluded', excluded);
        if (image.getAttribute('src') == site.icon) continue; // not loaded again
        image.hidden = false;
        image.src = site.icon;
    }
};

const isCardOpen = () => !getElement('site_card').hidden;

const showCard = (shown: boolean) => {
    getElement('site_card').hidden = !shown;
    getElement('site_button').ariaExpanded = String(shown);
};

const showSite = () => {
    const site = getCurrentSite();
    getElement('site_button').hidden = !site;
    if (!site) return showCard(false);

    const excluded = isCurrentSiteExcluded();
    showIcons(site, excluded);
    getElement('site_button').ariaLabel = `${site.name}, Player Assistant is ${excluded ? 'off' : 'on'}`;
    setText('site_name', site.name);
    setText('site_state', `Player Assistant is ${excluded ? 'off' : 'on'}`);
    setText('site_toggle', excluded ? 'Include this site' : 'Exclude this site');
    getElement('site_toggle').classList.toggle('include', excluded);
    setText('site_count', String(settings.sites.excluded.length));
};

const toggleSite = () => {
    const { name } = getCurrentSite()!;
    showCard(false);
    getElement('site_button').focus();
    if (isCurrentSiteExcluded()) includeSite(name);
    else excludeSite(name);
};

export const initHeader = () => {
    const button = getElement('site_button');
    const card = getElement('site_card');
    for (const image of document.querySelectorAll<HTMLElement>('.site_icon img')) {
        image.addEventListener('error', () => { image.hidden = true; });
    }

    button.addEventListener('click', () => {
        showCard(!isCardOpen());
        if (isCardOpen()) getElement('site_toggle').focus();
    });
    getElement('site_toggle').addEventListener('click', toggleSite);
    getElement('site_list').addEventListener('click', () => showCard(false));
    document.addEventListener('click', ({ target }) => {
        if (!card.contains(target as Node) && !button.contains(target as Node)) showCard(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key != 'Escape' || !isCardOpen()) return;
        event.preventDefault(); // or Chrome closes the popup
        showCard(false);
        button.focus();
    });
    onSitesChange(showSite);
};
