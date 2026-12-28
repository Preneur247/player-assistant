// What shows between the header and the footer: the tabs, or in their place the Guide. The Settings tab has a row of
// tabs of its own, one for each category; of every row, one tab is selected and only its panel shown.
//   1. Tabs
//   2. Guide  opened by the ? button and the buttons with data-guide
//   3. Start
import { getElement } from './dom.ts';


// ==== 1. Tabs ====

// by the id of its panel; the other rows of tabs stay as they are
export const selectTab = (panel: string) => {
    const selected = document.querySelector(`[role="tab"][aria-controls="${panel}"]`)!;
    for (const tab of selected.parentElement!.children) {
        tab.ariaSelected = String(tab == selected);
        getElement(tab.getAttribute('aria-controls')!).hidden = tab != selected;
    }
};


// ==== 2. Guide ====

// closing it shows the tabs as they were
export const showGuide = (shown: boolean) => {
    getElement('tabs_view').hidden = shown;
    getElement('guide_view').hidden = !shown;
    getElement('guide_button').ariaPressed = String(shown);
};


// ==== 3. Start ====

export const initViews = () => {
    for (const tab of document.querySelectorAll('[role="tab"]')) {
        tab.addEventListener('click', () => selectTab(tab.getAttribute('aria-controls')!));
    }
    selectTab('status');
    selectTab('general');

    for (const button of document.querySelectorAll('[data-guide]')) button.addEventListener('click', () => showGuide(true));
    getElement('guide_back').addEventListener('click', () => showGuide(false));
    getElement('guide_button').addEventListener('click', () => showGuide(Boolean(getElement('guide_view').hidden)));
};
