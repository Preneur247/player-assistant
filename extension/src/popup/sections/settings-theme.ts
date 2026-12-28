// The Theme row of the Settings, and the look of the whole popup: data-theme on the page, which popup.css gives its
// colors.
import { settings, saveSettings } from '../../shared/settings.ts';
import type { Theme } from '../../shared/settings.ts';

const system_dark = matchMedia('(prefers-color-scheme: dark)');

// the last theme, also kept in the popup's own storage, which is read before the popup is first drawn
const LAST_THEME = 'theme';

const getOptions = () => [...document.querySelectorAll<HTMLInputElement>('[name="theme"]')];

// all at once, without the buttons fading to their new colors
const setLook = (look: 'light' | 'dark') => {
    const page = document.documentElement;
    if (page.dataset.theme == look) return;
    page.classList.add('changing_look');
    page.dataset.theme = look;
    void page.offsetHeight; // applies the colors before the fades are back
    page.classList.remove('changing_look');
};

export const showTheme = () => {
    const { theme } = settings.appearance;
    const dark = theme == 'dark' || (theme == 'system' && system_dark.matches);
    setLook(dark ? 'dark' : 'light');
    for (const option of getOptions()) option.checked = option.value == theme;
    localStorage.setItem(LAST_THEME, theme);
};

// the chosen option's name
export const describeTheme = () => getOptions().find((option) => option.checked)!.parentElement!.textContent!;

export const initTheme = () => {
    settings.appearance.theme = (localStorage.getItem(LAST_THEME) ?? settings.appearance.theme) as Theme;
    for (const option of getOptions()) {
        option.addEventListener('change', () => {
            settings.appearance.theme = option.value as Theme;
            showTheme();
            saveSettings('appearance').then(showTheme);
        });
    }
    system_dark.addEventListener('change', showTheme);
};
