// The Theme row of the Settings, and the look of the whole popup: data-theme on the page, which popup.css gives its
// colors.
import { getChosenEnglishText, initMenu, showChosen } from '../utils/menu.ts';
import { settings, saveSettings } from '../../shared/settings.ts';
import type { Theme } from '../../shared/settings.ts';

// the last theme, also kept in the popup's own storage, which is read before the popup is first drawn
const LAST_THEME = 'theme';

// all at once, without the buttons fading to their new colors
const setLook = (theme: Theme) => {
    const page = document.documentElement;
    if (page.dataset.theme == theme) return;
    page.classList.add('changing_look');
    page.dataset.theme = theme;
    void page.offsetHeight; // applies the colors before the fades are back
    page.classList.remove('changing_look');
};

export const showTheme = () => {
    const theme = settings.display.theme == 'dark' ? 'dark' : 'light'; // light also for a stored one there is not
    setLook(theme);
    showChosen('theme', theme);
    localStorage.setItem(LAST_THEME, theme);
};

// the chosen option's name in English
export const describeTheme = () => getChosenEnglishText('theme');

export const initTheme = () => {
    settings.display.theme = (localStorage.getItem(LAST_THEME) ?? settings.display.theme) as Theme;
    initMenu('theme', (value) => {
        settings.display.theme = value as Theme;
        showTheme();
        saveSettings().then(showTheme);
    });
};
