// A menu button, which shows the chosen option of its menu. popup.html gives the three their ids by one name, such as
// auto_on for the button, auto_on_value for its text and auto_on_menu for the menu.
import { getElement, setText } from './dom.ts';
import { getEnglishText } from './language.ts';
import type { TextName } from './language.ts';

const getOptions = (name: string) => [...getElement(name + '_menu').querySelectorAll<HTMLElement>('[role="menuitemradio"]')];

const getChosen = (name: string) => getOptions(name).find((option) => option.ariaChecked == 'true')!;

// the chosen option in the menu's words
export const getChosenText = (name: string) => getChosen(name).textContent!;

// and in English, for an option that has its text from _locales/
export const getChosenEnglishText = (name: string) => getEnglishText(getChosen(name).dataset.text as TextName);

// checks the option in the menu, and shows it on the button
export const showChosen = (name: string, value: string) => {
    for (const option of getOptions(name)) option.ariaChecked = String(option.dataset.value == value);
    setText(name + '_value', getChosenText(name));
};

// `choose` gets the value of the option the user clicks
export const initMenu = (name: string, choose: (value: string) => void) => {
    const button = getElement(name);
    const menu = getElement(name + '_menu');

    // opens with the checked option over the button, as macOS menus do
    const openMenu = () => {
        menu.hidden = false;
        button.ariaExpanded = 'true';
        const chosen = getChosen(name);
        menu.style.top = `${button.offsetTop + (button.offsetHeight - chosen.offsetHeight) / 2 - chosen.offsetTop}px`;
        chosen.focus();
    };

    // focus goes back to the button, unless the user moved it elsewhere
    const closeMenu = (refocus: boolean) => {
        menu.hidden = true;
        button.ariaExpanded = 'false';
        if (refocus) button.focus();
    };

    button.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu(true)));
    for (const option of getOptions(name)) {
        option.addEventListener('click', () => {
            choose(option.dataset.value!);
            closeMenu(true);
        });
    }
    document.addEventListener('keydown', (event) => {
        if (event.key != 'Escape' || menu.hidden) return;
        event.preventDefault(); // or Chrome closes the popup
        closeMenu(true);
    });
    document.addEventListener('click', (event) => {
        if (!menu.hidden && !button.parentElement!.contains(event.target as Node)) closeMenu(false);
    });
    menu.addEventListener('focusout', (event) => {
        if (!button.parentElement!.contains(event.relatedTarget as Node)) closeMenu(false);
    });
};
