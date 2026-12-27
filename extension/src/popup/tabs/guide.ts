// The Guide: shown in place of the tabs from the ? button or the Status tab's How to use. settings-steps.ts fills in the
// steps as its amounts.
import { getElement } from '../dom.ts';

// the tabs keep their selection while hidden, so hiding the Guide returns to the same tab; ? is pressed while
// the Guide is shown
const showGuide = (shown: boolean) => {
    getElement('tabs_view').hidden = shown;
    getElement('guide_view').hidden = !shown;
    getElement('guide_button').ariaPressed = String(shown);
};

export const initGuide = () => {
    const guide_button = getElement('guide_button');
    guide_button.addEventListener('click', () => showGuide(guide_button.ariaPressed != 'true'));
    getElement('status_guide').addEventListener('click', () => showGuide(true));
    getElement('guide_back').addEventListener('click', () => showGuide(false));
};
