// The Excluded sites of the Settings tab.
//   1. List    the excluded sites, each with a button that includes it again
//   2. Adding  the row that turns into a field
//   3. Start
import { getElement } from '../utils/dom.ts';
import { getText } from '../utils/language.ts';
import { excludeSite, getCurrentSite, includeSite, isCurrentSiteExcluded, onSitesChange } from '../utils/site.ts';
import { isExcluded, settings, toSite } from '../../shared/settings.ts';


// ==== 1. List ====

const createElement = (tag: string, class_name: string, text: string) => {
    const element = document.createElement(tag);
    element.className = class_name;
    element.textContent = text;
    return element;
};

const createRow = (name: string) => {
    const row = document.createElement('li');
    row.dataset.site = name;
    const label = createElement('span', 'site_label', name);
    label.title = name; // a long one is cut off
    row.append(label);
    if (name == getCurrentSite()?.name) row.append(createElement('span', 'this_site', getText('settings.this_site')));

    const remove = createElement('button', 'remove_site', '×');
    remove.ariaLabel = getText('settings.include_site', name);
    remove.addEventListener('click', () => includeSite(name));
    row.append(remove);
    return row;
};

const showList = () => getElement('excluded_list').replaceChildren(...settings.activation.excluded_sites.map(createRow));


// ==== 2. Adding ====

// a host name with a dot, as every public site has, or localhost
const HOST_NAME = /^(localhost|[\w-]+(\.[\w-]+)+)$/;

const readHostname = (text: string) => {
    try {
        return new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`).hostname;
    } catch {
        return '';
    }
};

// the site typed, also within a whole address; null when it is none. The current site always counts, also one without
// a dot, as on a home network.
const readSite = (text: string) => {
    if (text == getCurrentSite()?.name) return text;
    const hostname = readHostname(text);
    return HOST_NAME.test(hostname) ? toSite(hostname) : null;
};

const showForm = (shown: boolean) => {
    getElement('add_form').hidden = !shown;
    getElement('add_site').hidden = shown;
    getElement('add_hint').hidden = true;
};

const openForm = () => {
    const input = getElement<HTMLInputElement>('add_name');
    input.value = isCurrentSiteExcluded() ? '' : getCurrentSite()?.name ?? '';
    showForm(true);
    input.select();
    input.focus();
};

// plays an animation of popup.css, from its start if it is still playing
const animate = (element: HTMLElement, name: string) => {
    element.classList.remove(name);
    void element.offsetWidth; // applies the removal
    element.classList.add(name);
};

const addSite = async () => {
    const input = getElement<HTMLInputElement>('add_name');
    const name = readSite(input.value.trim());
    if (!name) {
        getElement('add_hint').hidden = false;
        animate(input, 'refused');
        return;
    }
    if (isExcluded(name)) {
        const row = document.querySelector<HTMLElement>(`#excluded_list [data-site="${CSS.escape(name)}"]`)!;
        row.scrollIntoView({ block: 'nearest' });
        animate(row, 'found');
        return;
    }
    if (!await excludeSite(name)) {
        animate(input, 'refused');
        return;
    }
    showForm(false);
    // the new row moved Add a site down, which is last in the tab
    const area = document.querySelector('main')!;
    area.scrollTop = area.scrollHeight;
};


// ==== 3. Start ====

export const initExcludedSites = () => {
    const form = getElement('add_form');
    getElement('add_site').addEventListener('click', openForm);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        addSite();
    });
    form.addEventListener('input', () => { getElement('add_hint').hidden = true; });
    form.addEventListener('keydown', (event) => {
        if (event.key != 'Escape') return;
        event.preventDefault(); // or Chrome closes the popup
        showForm(false);
    });
    form.addEventListener('focusout', (event) => {
        if (!form.contains(event.relatedTarget as Node | null)) showForm(false);
    });
    onSitesChange(showList);
};
