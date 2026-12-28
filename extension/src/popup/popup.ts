// Popup: starts the header and what each tab shows, each in its own file in sections/, and the pages shown in place of
// the tabs.
//   1. Tabs    Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Footer  the version
//   3. Start
import { getElement, setText } from './utils/dom.ts';
import { initHeader } from './sections/header.ts';
import { initSettings } from './sections/settings.ts';
import { initStatus } from './sections/status.ts';
import { initSupport } from './sections/support.ts';
import { initViews } from './utils/views.ts';


// ==== 1. Tabs ====

const selectTab = (name: string) => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const selected = tab.dataset.tab == name;
        tab.setAttribute('aria-selected', String(selected));
        getElement(tab.dataset.tab!).hidden = !selected;
    }
};

const initTabs = () => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        tab.addEventListener('click', () => selectTab(tab.dataset.tab!));
    }
    selectTab('status');
};


// ==== 2. Footer ====

const initFooter = () => setText('version', 'v' + chrome.runtime.getManifest().version);


// ==== 3. Start ====

document.addEventListener('DOMContentLoaded', async () => {
    initTabs();
    initViews();
    initHeader();
    initSupport();
    initFooter();
    await initSettings();
    initStatus(); // needs the settings to tell whether the site is excluded
});
