// What shows between the header and the footer, one view at a time: the tabs, the Guide, from the ? button, or a page
// of the Settings. A button with data-view opens the view it names, and Back returns to the one it was opened from.
import { getElement } from './dom.ts';

// the views opened, the last one shown; hiding the tabs keeps the selected one
const opened = ['tabs_view'];

const showLast = () => {
    const shown = opened.at(-1);
    for (const view of document.querySelectorAll<HTMLElement>('.view')) view.hidden = view.id != shown;
    getElement('guide_button').ariaPressed = String(shown == 'guide_view');
};

// one opened before is returned to instead
const openView = (id: string) => {
    if (opened.includes(id)) opened.length = opened.indexOf(id);
    opened.push(id);
    showLast();
};

const closeView = () => {
    opened.pop();
    showLast();
};

export const initViews = () => {
    for (const button of document.querySelectorAll<HTMLElement>('[data-view]')) {
        button.addEventListener('click', () => openView(button.dataset.view!));
    }
    for (const button of document.querySelectorAll('.back')) button.addEventListener('click', closeView);
    // closes the Guide again
    getElement('guide_button').addEventListener('click', () => {
        if (opened.at(-1) == 'guide_view') closeView();
        else openView('guide_view');
    });
};
