// The popup's language, and its texts, which _locales/ has in each language. popup.html names the text an element shows
// in data-text, and the one screen readers read for it in data-label, by its file and its name there.
import en_common from '../../_locales/en/common.json';
import en_header from '../../_locales/en/header.json';
import en_status from '../../_locales/en/status.json';
import en_settings from '../../_locales/en/settings.json';
import en_support from '../../_locales/en/support.json';
import en_guide from '../../_locales/en/guide.json';
import zh_TW_common from '../../_locales/zh_TW/common.json';
import zh_TW_header from '../../_locales/zh_TW/header.json';
import zh_TW_status from '../../_locales/zh_TW/status.json';
import zh_TW_settings from '../../_locales/zh_TW/settings.json';
import zh_TW_support from '../../_locales/zh_TW/support.json';
import zh_TW_guide from '../../_locales/zh_TW/guide.json';
import type { Language } from '../../shared/settings.ts';

// the files of _locales/, one for each part of the popup, and common for the texts more than one part has
const ENGLISH = {
    common: en_common,
    header: en_header,
    status: en_status,
    settings: en_settings,
    support: en_support,
    guide: en_guide
};

type Texts = typeof ENGLISH;

// a file and a text in it, such as status.paused
export type TextName = { [File in keyof Texts]: `${File}.${keyof Texts[File] & string}` }[keyof Texts];

// each has every text, or the type check fails
const TEXTS: Readonly<Record<Language, Texts>> = Object.freeze({
    en: ENGLISH,
    zh_TW: {
        common: zh_TW_common,
        header: zh_TW_header,
        status: zh_TW_status,
        settings: zh_TW_settings,
        support: zh_TW_support,
        guide: zh_TW_guide
    }
});

// as the page's lang attribute names them, also for the fonts of the system
const LANGUAGE_TAGS: Readonly<Record<Language, string>> = Object.freeze({
    en: 'en',
    zh_TW: 'zh-Hant-TW'
});

let current_language: Language | undefined;

// Chrome's own, when the popup has it
export const getChromeLanguage = (): Language => {
    const { language, script } = new Intl.Locale(chrome.i18n.getUILanguage()).maximize(); // zh-TW and zh-HK are Hant
    return language == 'zh' && script == 'Hant' ? 'zh_TW' : 'en';
};

const readText = (language: Language, name: TextName) => {
    const [file, text] = name.split('.');
    return (TEXTS[language] as Record<string, Record<string, string>>)[file][text];
};

// the text in the popup's language, with `site` in place of {site}
export const getText = (name: TextName, site = '') => readText(current_language!, name).replace('{site}', () => site);

export const getEnglishText = (name: TextName) => readText('en', name);

// puts the texts of popup.html in the language; the scripts show their own again after it
export const setLanguage = (language: Language) => {
    if (language == current_language) return;
    current_language = language;
    document.documentElement.lang = LANGUAGE_TAGS[language];
    for (const element of document.querySelectorAll<HTMLElement>('[data-text]')) element.textContent = getText(element.dataset.text as TextName);
    for (const element of document.querySelectorAll<HTMLElement>('[data-label]')) element.ariaLabel = getText(element.dataset.label as TextName);
};
