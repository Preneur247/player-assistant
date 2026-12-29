// The Language row of the Settings, and the language of the whole popup: Chrome's until the user chooses one.
import { getChromeLanguage, setLanguage } from '../utils/language.ts';
import { getChosenText, initMenu, showChosen } from '../utils/menu.ts';
import { settings, saveSettings } from '../../shared/settings.ts';
import type { Language } from '../../shared/settings.ts';

// the chosen language, also kept in the popup's own storage, which is read before the popup is first drawn
const LAST_LANGUAGE = 'language';

const isLanguage = (value: unknown): value is Language => value == 'en' || value == 'zh_TW';

export const showLanguage = () => {
    const chosen = settings.display.language;
    const language = isLanguage(chosen) ? chosen : getChromeLanguage();
    setLanguage(language);
    showChosen('language', language);
    if (isLanguage(chosen)) localStorage.setItem(LAST_LANGUAGE, chosen);
    else localStorage.removeItem(LAST_LANGUAGE);
};

// the chosen option's name, the same in every language
export const describeLanguage = () => getChosenText('language');

// `showAll` shows the whole popup again, in the language of the settings
export const initLanguage = (showAll: () => void) => {
    settings.display.language = localStorage.getItem(LAST_LANGUAGE) as Language | null;
    initMenu('language', (value) => {
        settings.display.language = value as Language;
        showAll();
        saveSettings().then(showAll);
    });
};
