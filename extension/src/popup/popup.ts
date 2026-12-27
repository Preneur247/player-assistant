// Popup: starts what each tab and the Guide show, each in its own file in tabs/.
//   1. Tabs    Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Footer  the version
//   3. Start
import { getElement, setText } from './dom.ts';
import { initGuide } from './tabs/guide.ts';
import { initSettings } from './tabs/settings.ts';
import { initStatus } from './tabs/status.ts';
import { initSupport } from './tabs/support.ts';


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

document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initStatus();
    initSettings();
    initSupport();
    initGuide();
    initFooter();
});
