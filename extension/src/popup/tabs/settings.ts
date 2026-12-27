// The Settings tab: the shortcut steps, which settings-steps.ts runs, and what turns a video on and off. Each control
// saves its group of settings when it is changed, and shows the stored one again when Chrome refuses to save it.
//   1. Turn on when   the menu of "Video playing"
//   2. Turn off when  the switches
//   3. Description    the settings in words, for the feedback form
//   4. Start
import { getElement, setText } from '../dom.ts';
import { DEFAULT_SETTINGS, settings, loadSettings, saveSettings } from '../../shared/settings.ts';
import type { TurnOffWhen, VideoPlaying } from '../../shared/settings.ts';
import { initSteps, showSteps } from './settings-steps.ts';


// ==== 1. Turn on when ====

const getChoices = () => [...document.querySelectorAll<HTMLElement>('#auto_on_menu [role="menuitemradio"]')];

const getChosen = () => getChoices().find((option) => option.dataset.value == settings.turn_on_when.video_playing)!;

// checks the chosen option in the menu and shows it on the button
const showChoice = () => {
    const chosen = getChosen();
    for (const option of getChoices()) option.ariaChecked = String(option == chosen);
    setText('auto_on_value', chosen.textContent!);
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

const showSwitches = () => {
    for (const key of SWITCH_KEYS) getElement(key).ariaChecked = String(settings.turn_off_when[key]);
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


// ==== 3. Description ====

// one line per section of the tab, in its own words:
//   Shortcut steps: Time 5s · Speed 0.25x · Volume 10%
//   Turn on when: Video playing: Any Video
//   Turn off when: You click outside the video: off · Video out of view: off
export const describeSettings = () => {
    const { steps, turn_off_when } = settings;
    const on_off = (on: boolean) => (on ? 'on' : 'off');
    return [
        `Shortcut steps: Time ${steps.time}s · Speed ${steps.speed}x · Volume ${steps.volume}%`,
        `Turn on when: Video playing: ${getChosen().textContent}`,
        `Turn off when: You click outside the video: ${on_off(turn_off_when.click_outside_video)} · Video out of view: ${on_off(turn_off_when.video_out_of_view)}`
    ].join('\n');
};


// ==== 4. Start ====

const showSettings = () => {
    showSteps();
    showChoice();
    showSwitches();
};

// shows the defaults until storage is read
export const initSettings = async () => {
    initSteps();
    initChoice();
    initSwitches();
    showSettings();
    await loadSettings();
    showSettings();
};
