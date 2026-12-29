// The Settings tab, a category at a time: General, the shortcut steps, which settings-steps.ts runs, the theme, which
// settings-theme.ts runs, and the language, which settings-language.ts runs; and Activation, what turns a video on and
// off, and the excluded sites, which settings-sites.ts runs. Each control saves the settings when it is changed, and
// shows the stored one again when Chrome refuses to save them.
//   1. Turn on when   the menu of "Video playing"
//   2. Turn off when  the switches
//   3. Description    the settings in words, for the feedback form
//   4. Start
import { getElement } from '../utils/dom.ts';
import { getEnglishText } from '../utils/language.ts';
import { getChosenEnglishText, initMenu, showChosen } from '../utils/menu.ts';
import { DEFAULT_SETTINGS, settings, loadSettings, saveSettings } from '../../shared/settings.ts';
import type { TurnOffWhen, VideoPlaying } from '../../shared/settings.ts';
import { showSites } from '../utils/site.ts';
import { describeLanguage, initLanguage, showLanguage } from './settings-language.ts';
import { initExcludedSites } from './settings-sites.ts';
import { initSteps, showSteps } from './settings-steps.ts';
import { describeTheme, initTheme, showTheme } from './settings-theme.ts';


// ==== 1. Turn on when ====

const showVideoPlaying = () => showChosen('auto_on', settings.activation.turn_on_when.video_playing);

const initVideoPlaying = () => initMenu('auto_on', (value) => {
    settings.activation.turn_on_when.video_playing = value as VideoPlaying;
    showVideoPlaying();
    saveSettings().then(showVideoPlaying);
});


// ==== 2. Turn off when ====

// each switch's id, and its text, is its setting's name; the always-on switch of Turn on is disabled
const SWITCH_KEYS = Object.keys(DEFAULT_SETTINGS.activation.turn_off_when) as (keyof TurnOffWhen)[];

const showSwitches = () => {
    for (const key of SWITCH_KEYS) getElement(key).ariaChecked = String(settings.activation.turn_off_when[key]);
};

const initSwitches = () => {
    for (const key of SWITCH_KEYS) {
        getElement(key).addEventListener('click', () => {
            settings.activation.turn_off_when[key] = !settings.activation.turn_off_when[key];
            showSwitches();
            saveSettings().then(showSwitches);
        });
    }
};


// ==== 3. Description ====

// one line per setting of the tab, in its own words in English; of the excluded sites only the number, since the form
// is sent:
//   Shortcut steps: Time 5s · Speed 0.25x · Volume 10%
//   Turn on when: Video playing: Any Video
//   Turn off when: You click outside the video: off · Video out of view: off
//   Excluded sites: 2
//   Theme: Light
//   Language: English
export const describeSettings = () => {
    const { steps } = settings.shortcut;
    const { turn_off_when, excluded_sites } = settings.activation;
    const switches = SWITCH_KEYS.map((key) => `${getEnglishText(`settings.${key}`)}: ${turn_off_when[key] ? 'on' : 'off'}`);
    return [
        `Shortcut steps: Time ${steps.time}s · Speed ${steps.speed}x · Volume ${steps.volume}%`,
        `Turn on when: Video playing: ${getChosenEnglishText('auto_on')}`,
        `Turn off when: ${switches.join(' · ')}`,
        `Excluded sites: ${excluded_sites.length}`,
        `Theme: ${describeTheme()}`,
        `Language: ${describeLanguage()}`
    ].join('\n');
};


// ==== 4. Start ====

const showSettings = () => {
    showLanguage(); // first, since the others show their texts in it
    showTheme();
    showSteps();
    showVideoPlaying();
    showSwitches();
    showSites();
};

// shows the defaults, and the last theme and language, until storage is read, and resolves then
export const initSettings = async () => {
    initLanguage(showSettings);
    initTheme();
    initSteps();
    initVideoPlaying();
    initSwitches();
    initExcludedSites();
    showSettings();
    await loadSettings();
    showSettings();
};
