// The header: the button of the current site, and the card it opens, which excludes or includes the site.
import { getElement, setText } from '../utils/dom.ts';
import { getText } from '../utils/language.ts';
import { excludeSite, getCurrentSite, includeSite, isCurrentSiteExcluded, onSitesChange } from '../utils/site.ts';
import { selectTab, showGuide } from '../utils/views.ts';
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

// a long name breaks after a dot
const showName = (name: string) => {
    const parts = name.split(/(?<=\.)/);
    getElement('site_name').replaceChildren(...parts.flatMap((part) => [part, document.createElement('wbr')]));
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
    getElement('site_button').ariaLabel = getText(excluded ? 'header.site_excluded' : 'header.site_included', site.name);
    showName(site.name);
    getElement('site_toggle').ariaLabel = getText('header.use_on_site', site.name);
    getElement('site_toggle').ariaChecked = String(!excluded);
    setText('site_count', String(settings.activation.excluded_sites.length));
};

const toggleSite = () => {
    const { name } = getCurrentSite()!;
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
    // to the list in the Settings, also from the Guide
    getElement('site_list').addEventListener('click', () => {
        showCard(false);
        showGuide(false);
        selectTab('settings');
        selectTab('activation');
        getElement('excluded_title').scrollIntoView();
    });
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
