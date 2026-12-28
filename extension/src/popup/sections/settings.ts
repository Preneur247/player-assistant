// The Settings tab and its pages: the shortcut steps, which settings-steps.ts runs, what turns a video on and off, the
// excluded sites, which settings-sites.ts runs, and the theme, which settings-theme.ts runs. Each control saves its
// group of settings when it is changed, and shows the stored one again when Chrome refuses to save it.
//   1. Turn on when    the menu of "Video playing"
//   2. Turn off when   the switches
//   3. Excluded sites  their number
//   4. Description     the settings in words, for the feedback form
//   5. Start
import { getElement, setText } from '../utils/dom.ts';
import { DEFAULT_SETTINGS, settings, loadSettings, saveSettings } from '../../shared/settings.ts';
import type { TurnOffWhen, VideoPlaying } from '../../shared/settings.ts';
import { onSitesChange, showSites } from '../utils/site.ts';
import { initExcludedSites } from './settings-sites.ts';
import { initSteps, showSteps } from './settings-steps.ts';
import { describeTheme, initTheme, showTheme } from './settings-theme.ts';


// ==== 1. Turn on when ====

const getChoices = () => [...document.querySelectorAll<HTMLElement>('#auto_on_menu [role="menuitemradio"]')];

const getChosen = () => getChoices().find((option) => option.dataset.value == settings.turn_on_when.video_playing)!;

// what the row in the tab adds to "You click a video"
const PLAYING_SUMMARIES: Readonly<Record<VideoPlaying, string>> = Object.freeze({
    off: '',
    any: ' · Any video plays',
    sound: ' · A video with sound plays'
});

// checks the chosen option in the menu, and shows it on the button and in the tab
const showChoice = () => {
    const chosen = getChosen();
    for (const option of getChoices()) option.ariaChecked = String(option == chosen);
    setText('auto_on_value', chosen.textContent!);
    setText('turn_on_summary', 'You click a video' + PLAYING_SUMMARIES[settings.turn_on_when.video_playing]);
};

const initChoice = () => {
    const button = getElement('auto_on');
    const menu = getElement('auto_on_menu');

    // opens with the checked option over the button, as macOS menus do
    const openMenu = () => {
        menu.hidden = false;
        button.ariaExpanded = 'true';
        const chosen = getChosen();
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
    for (const option of getChoices()) {
        option.addEventListener('click', () => {
            settings.turn_on_when.video_playing = option.dataset.value as VideoPlaying;
            showChoice();
            saveSettings('turn_on_when').then(showChoice);
            closeMenu(true);
        });
    }
    document.addEventListener('keydown', (event) => {
        if (event.key != 'Escape' || menu.hidden) return;
        event.preventDefault();
        closeMenu(true);
    });
    document.addEventListener('click', (event) => {
        if (!menu.hidden && !button.parentElement!.contains(event.target as Node)) closeMenu(false);
    });
    menu.addEventListener('focusout', (event) => {
        if (!button.parentElement!.contains(event.relatedTarget as Node)) closeMenu(false);
    });
};


// ==== 2. Turn off when ====

// each switch's id is its setting's name; the always-on switch of Turn on is disabled
const SWITCH_KEYS = Object.keys(DEFAULT_SETTINGS.turn_off_when) as (keyof TurnOffWhen)[];

const SWITCH_NAMES: Readonly<Record<keyof TurnOffWhen, string>> = Object.freeze({
    click_outside_video: 'You click outside the video',
    video_out_of_view: 'Video out of view'
});

const showSwitches = () => {
    for (const key of SWITCH_KEYS) getElement(key).ariaChecked = String(settings.turn_off_when[key]);
    const names = SWITCH_KEYS.filter((key) => settings.turn_off_when[key]).map((key) => SWITCH_NAMES[key]);
    setText('turn_off_summary', names.join(' · ') || 'Never by itself');
};

const initSwitches = () => {
    for (const key of SWITCH_KEYS) {
        getElement(key).addEventListener('click', () => {
            settings.turn_off_when[key] = !settings.turn_off_when[key];
            showSwitches();
            saveSettings('turn_off_when').then(showSwitches);
        });
    }
};


// ==== 3. Excluded sites ====

const showExcludedCount = () => {
    const count = settings.sites.excluded.length;
    setText('excluded_summary', count ? `${count} ${count == 1 ? 'site' : 'sites'}` : 'None');
};


// ==== 4. Description ====

// one line per setting of the tab, in its own words; of the excluded sites only the number, since the form is sent:
//   Shortcut steps: Time 5s · Speed 0.25x · Volume 10%
//   Turn on when: Video playing: Any Video
//   Turn off when: You click outside the video: off · Video out of view: off
//   Excluded sites: 2
//   Theme: Light
export const describeSettings = () => {
    const { steps, turn_off_when, sites } = settings;
    const switches = SWITCH_KEYS.map((key) => `${SWITCH_NAMES[key]}: ${turn_off_when[key] ? 'on' : 'off'}`);
    return [
        `Shortcut steps: Time ${steps.time}s · Speed ${steps.speed}x · Volume ${steps.volume}%`,
        `Turn on when: Video playing: ${getChosen().textContent}`,
        `Turn off when: ${switches.join(' · ')}`,
        `Excluded sites: ${sites.excluded.length}`,
        `Theme: ${describeTheme()}`
    ].join('\n');
};


// ==== 5. Start ====

const showSettings = () => {
    showTheme();
    showSteps();
    showChoice();
    showSwitches();
    showSites();
};

// shows the defaults, and the last theme, until storage is read, and resolves then
export const initSettings = async () => {
    initTheme();
    initSteps();
    initChoice();
    initSwitches();
    initExcludedSites();
    onSitesChange(showExcludedCount);
    showSettings();
    await loadSettings();
    showSettings();
};
