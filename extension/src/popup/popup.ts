// Popup.
//   1. Tabs      Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Guide     shown in place of the tabs from the ? button, with the stored offsets as its amounts
//   3. Footer    the version
import { offsets, loadOffsets } from '../shared/offsets.ts';
import type { Offsets } from '../shared/offsets.ts';

// the status request; the frame with the activated video answers it with a Status (see shared/status.ts)
export interface AskMessage {
    msg: 'ask';
}


// ==== 1. Tabs ====

const selectTab = (name: string) => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const selected = tab.dataset.tab == name;
        tab.setAttribute('aria-selected', String(selected));
        document.getElementById(tab.dataset.tab!)!.hidden = !selected;
    }
};

const initTabs = () => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        tab.addEventListener('click', () => selectTab(tab.dataset.tab!));
    }
    selectTab('status');
};


// ==== 2. Guide ====

// the tabs keep their selection while hidden, so Back returns to the same tab
const showGuide = (shown: boolean) => {
    document.getElementById('tabs_view')!.hidden = shown;
    document.getElementById('guide_view')!.hidden = !shown;
};

// each amount is marked with its offset's storage key, and shows the default until storage is read
const fillGuideAmounts = async () => {
    await loadOffsets();
    for (const amount of document.querySelectorAll<HTMLElement>('[data-offset]')) {
        amount.textContent = String(offsets[amount.dataset.offset as keyof Offsets]);
    }
};

const initGuide = () => {
    document.getElementById('guide_button')!.addEventListener('click', () => showGuide(true));
    document.getElementById('guide_back')!.addEventListener('click', () => showGuide(false));
    fillGuideAmounts();
};


// ==== 3. Footer ====

const initFooter = () => {
    document.getElementById('version')!.textContent = 'v' + chrome.runtime.getManifest().version;
};


document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initGuide();
    initFooter();
});
