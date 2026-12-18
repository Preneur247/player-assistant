// Popup.
//   1. Tabs      Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Status    the controlled video and its playback, asked from the tab twice a second
//   3. Settings  the shortcut steps, saved to storage, and the controls for how a video turns on and off
//   4. Guide     shown in place of the tabs from the ? button, with the stored steps as its amounts
//   5. Footer    the version
import { DEFAULT_STEPS, steps, loadSteps, saveStep } from '../shared/steps.ts';
import type { Steps } from '../shared/steps.ts';
import { PLAYBACK_LIMITS } from '../shared/limits.ts';
import { DEFAULT_AUTO_ACTIVATION, DEFAULT_OFF_CLICK_OUTSIDE, DEFAULT_OFF_OUT_OF_VIEW } from '../shared/activation.ts';
import type { AutoActivation } from '../shared/activation.ts';
import type { Details, Playback, Status } from '../shared/status.ts';

// the status request; the frame with the activated video answers it with a Status (see shared/status.ts)
export interface AskMessage {
    msg: 'ask';
}


// ==== 1. Tabs ====

const selectTab = (name: string) => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const selected = tab.dataset.tab == name;
        tab.setAttribute('aria-selected', String(selected));
        document.getElementById(tab.dataset.tab!)!.hidden = !selected;
    }
};

const initTabs = () => {
    for (const tab of document.querySelectorAll<HTMLElement>('[role="tab"]')) {
        tab.addEventListener('click', () => selectTab(tab.dataset.tab!));
    }
    selectTab('status');
};


// ==== 2. Status ====

const ASK_INTERVAL = 500; // ms

// each bar's current value and the value that fills it
const BARS = Object.freeze({
    time: (playback: Playback) => [playback.time, playback.duration],
    speed: (playback: Playback) => [playback.speed, PLAYBACK_LIMITS.speed.max],
    volume: (playback: Playback) => [playback.volume, PLAYBACK_LIMITS.volume.max]
});

// m:ss, or h:mm:ss from an hour; --:-- for a time the video does not know, such as a live stream's duration
const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '--:--';
    const whole = Math.floor(seconds);
    const [hours, minutes, rest] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
    const pad = (value: number) => String(value).padStart(2, '0');
    return hours ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
};

// each row's value and the unit after it
const LABELS = Object.freeze({
    time: (playback: Playback) => [formatTime(playback.time), '/ ' + formatTime(playback.duration)],
    speed: (playback: Playback) => [String(playback.speed), 'x'],
    volume: (playback: Playback) => [String(Math.round(playback.volume)), '%']
});

const setText = (id: string, text: string) => {
    document.getElementById(id)!.textContent = text;
};

// a new source only, so the image does not reload on every answer
const showCover = (details: Details) => {
    const now = document.getElementById('now')!;
    const image = document.getElementById('cover_image') as HTMLImageElement;
    now.dataset.cover = details.cover.kind;
    setText('cover_letter', details.site[0] ?? '');
    if (image.getAttribute('src') != details.cover.src) {
        image.hidden = false;
        image.src = details.cover.src;
    }
};

const showDetails = (details: Details) => {
    showCover(details);
    setText('video_title', details.title);
    setText('video_site', details.site);
};

const showPlayback = (playback: Playback) => {
    document.getElementById('now')!.dataset.paused = String(playback.paused);
    setText('play_symbol', playback.paused ? '❚❚' : '▶');
    setText('play_word', playback.paused ? 'Paused' : 'Playing');

    for (const type of Object.keys(BARS) as (keyof typeof BARS)[]) {
        const [current, full] = BARS[type](playback);
        const [value, unit] = LABELS[type](playback);
        setText(type + '_value', value);
        setText(type + '_unit', unit);
        document.getElementById(type + '_bar')!.style.width = (Math.min(current / full, 1) * 100 || 0) + '%';
    }
};

// null when no frame of the tab answers: no video is turned on, or the page runs no content script
const showStatus = (status: Status | null) => {
    document.getElementById('status_empty')!.hidden = status != null;
    document.getElementById('status_video')!.hidden = status == null;
    if (!status) return;
    showDetails(status.details);
    showPlayback(status.playback);
};

// asks the tab's content scripts for a Status; the frame with the activated video answers
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<AskMessage, Status | undefined>(tab.id, { msg: 'ask' }, (status) => {
            showStatus(!chrome.runtime.lastError && status ? status : null);
        });
    });
};

const initStatus = () => {
    // the site's first letter in place of an icon that does not load
    const image = document.getElementById('cover_image') as HTMLImageElement;
    image.addEventListener('error', () => { image.hidden = true; });
    document.getElementById('status_guide')!.addEventListener('click', () => showGuide(true));
    askStatus();
    setInterval(askStatus, ASK_INTERVAL);
};


// ==== 3. Settings ====

const STEP_KEYS = Object.keys(DEFAULT_STEPS) as (keyof Steps)[];

// each field's id is its storage key
const showSteps = () => {
    for (const key of STEP_KEYS) (document.getElementById(key) as HTMLInputElement).value = String(steps[key]);
    showGuideAmounts();
};

// saves the step, or puts the current one back when it cannot be used
const enterStep = (key: keyof Steps, value: number) => {
    saveStep(key, value);
    showSteps();
};

// − and + move the current step down or up by the stepper's increment, rounded to hundredths to drop floating-point
// error
const incrementStep = (stepper: HTMLElement, direction: number) => {
    const key = stepper.dataset.key as keyof Steps;
    enterStep(key, Math.round((steps[key] + direction * Number(stepper.dataset.increment)) * 100) / 100);
};

const initSteps = async () => {
    for (const stepper of document.querySelectorAll<HTMLElement>('.stepper')) {
        const input = stepper.querySelector('input')!;
        // on Enter and on leaving the field
        input.addEventListener('change', () => enterStep(input.id as keyof Steps, parseFloat(input.value)));
        stepper.querySelector('.step_down')!.addEventListener('click', () => incrementStep(stepper, -1));
        stepper.querySelector('.step_up')!.addEventListener('click', () => incrementStep(stepper, 1));
    }
    document.getElementById('reset_steps')!.addEventListener('click', () => {
        for (const key of STEP_KEYS) saveStep(key, DEFAULT_STEPS[key]);
        showSteps();
    });

    await loadSteps();
    showSteps();
};

// the menu of "When a video starts playing"; its checked option is shown on its button and stored
const initChoice = async () => {
    const button = document.getElementById('auto_on')!;
    const menu = document.getElementById('auto_on_menu')!;
    const options = [...menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];

    const choose = (value: string) => {
        for (const option of options) option.ariaChecked = String(option.dataset.value == value);
        document.getElementById('auto_on_value')!.textContent = options.find((option) => option.dataset.value == value)!.textContent;
    };

    // opens with the checked option over the button, as macOS menus do
    const openMenu = () => {
        menu.hidden = false;
        button.ariaExpanded = 'true';
        const checked = options.find((option) => option.ariaChecked == 'true')!;
        menu.style.top = `${button.offsetTop + (button.offsetHeight - checked.offsetHeight) / 2 - checked.offsetTop}px`;
        checked.focus();
    };

    // focus goes back to the button, unless the user moved it elsewhere
    const closeMenu = (refocus: boolean) => {
        menu.hidden = true;
        button.ariaExpanded = 'false';
        if (refocus) button.focus();
    };

    button.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu(true)));
    for (const option of options) {
        option.addEventListener('click', () => {
            choose(option.dataset.value!);
            chrome.storage.local.set({ auto_activation: option.dataset.value });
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
    choose(DEFAULT_AUTO_ACTIVATION);
    const { auto_activation } = await chrome.storage.local.get<{ auto_activation: AutoActivation }>({ auto_activation: DEFAULT_AUTO_ACTIVATION });
    choose(auto_activation);
};

// a Turn off switch, whose id is its storage key; the always-on switch of Turn on is disabled
const initSwitch = async (key: 'off_click_outside' | 'off_out_of_view', default_on: boolean) => {
    const control = document.getElementById(key)!;
    control.addEventListener('click', () => {
        const on = control.ariaChecked != 'true';
        control.ariaChecked = String(on);
        chrome.storage.local.set({ [key]: on });
    });
    const stored = await chrome.storage.local.get<Record<string, boolean>>({ [key]: default_on });
    control.ariaChecked = String(stored[key]);
};

const initSettings = () => {
    initSteps();
    initChoice();
    initSwitch('off_click_outside', DEFAULT_OFF_CLICK_OUTSIDE);
    initSwitch('off_out_of_view', DEFAULT_OFF_OUT_OF_VIEW);
};


// ==== 4. Guide ====

// the tabs keep their selection while hidden, so hiding the Guide returns to the same tab; ? is pressed while
// the Guide is shown
const showGuide = (shown: boolean) => {
    document.getElementById('tabs_view')!.hidden = shown;
    document.getElementById('guide_view')!.hidden = !shown;
    document.getElementById('guide_button')!.ariaPressed = String(shown);
};

// each amount is marked with its step's storage key, and shows the default until storage is read
const showGuideAmounts = () => {
    for (const amount of document.querySelectorAll<HTMLElement>('[data-step]')) {
        amount.textContent = String(steps[amount.dataset.step as keyof Steps]);
    }
};

const initGuide = () => {
    const guide_button = document.getElementById('guide_button')!;
    guide_button.addEventListener('click', () => showGuide(guide_button.ariaPressed != 'true'));
    document.getElementById('guide_back')!.addEventListener('click', () => showGuide(false));
};


// ==== 5. Footer ====

const initFooter = () => {
    document.getElementById('version')!.textContent = 'v' + chrome.runtime.getManifest().version;
};


document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initStatus();
    initSettings();
    initGuide();
    initFooter();
});
