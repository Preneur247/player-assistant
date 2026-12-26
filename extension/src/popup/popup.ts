// Popup.
//   1. Tabs      Status, Settings and Support; one main area is shown at a time, Status when the popup opens
//   2. Status    the controlled video and its playback, asked from the tab twice a second
//   3. Settings  the shortcut steps, saved to storage, and the controls for how a video turns on and off
//   4. Support   links to tip, share, rate and star the extension, and the feedback form with its details filled in
//   5. Guide     shown in place of the tabs from the ? button, with the stored steps as its amounts
//   6. Footer    the version


import { DEFAULT_SETTINGS, settings, loadSettings, saveSettings, changeStep } from '../shared/settings.ts';
import type { Settings, Steps, TurnOffWhen, VideoPlaying } from '../shared/settings.ts';
import { PLAYBACK_LIMITS, roundSpeed } from '../shared/limits.ts';
import type { Details, GetStatusMessage, Playback, Status } from '../shared/messages.ts';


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
    volume: (playback: Playback) => [playback.muted ? 0 : playback.volume, PLAYBACK_LIMITS.volume.max]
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
    speed: (playback: Playback) => [String(roundSpeed(playback.speed)), 'x'],
    volume: (playback: Playback) => (playback.muted ? ['Muted', ''] : [String(Math.round(playback.volume)), '%'])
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

// the tab's areas: the controlled video, how to turn one on, and a page Player Assistant does not run on
const STATUS_AREAS = ['status_video', 'status_empty', 'status_unavailable'] as const;

const showArea = (shown: (typeof STATUS_AREAS)[number]) => {
    for (const id of STATUS_AREAS) document.getElementById(id)!.hidden = id != shown;
};

const showStatus = (status: Status) => {
    showArea('status_video');
    showDetails(status.details);
    showPlayback(status.playback);
};

// in Chrome's error when no frame of the tab runs a content script: the page was open before the extension was
// installed or updated, or Chrome does not let extensions run on it
const NO_CONTENT_SCRIPT = 'Receiving end does not exist';

// asks the tab's content scripts for a Status; the frame with the activated video answers, and with none turned on
// Chrome gives another error
const askStatus = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (tab?.id === undefined) return;
        chrome.tabs.sendMessage<GetStatusMessage, Status | undefined>(tab.id, { msg: 'get_status' }, (status) => {
            const error = chrome.runtime.lastError?.message;
            if (error?.includes(NO_CONTENT_SCRIPT)) showArea('status_unavailable');
            else if (error || !status) showArea('status_empty');
            else showStatus(status);
        });
    });
};

const initStatus = () => {
    // the site's first letter in place of an icon that does not load
    const image = document.getElementById('cover_image') as HTMLImageElement;
    image.addEventListener('error', () => { image.hidden = true; });
    document.getElementById('status_guide')!.addEventListener('click', () => showGuide(true));
    // the icon and the button below it reload the tab the popup was opened on
    for (const button of document.querySelectorAll('.reload')) {
        button.addEventListener('click', () => chrome.tabs.reload());
    }
    askStatus();
    setInterval(askStatus, ASK_INTERVAL);
};


// ==== 3. Settings ====

const STEP_KEYS = Object.keys(DEFAULT_SETTINGS.steps) as (keyof Steps)[];
const SWITCH_KEYS = Object.keys(DEFAULT_SETTINGS.turn_off_when) as (keyof TurnOffWhen)[];
const SCROLL_DISTANCE = 60; // px scrolled for each change of a step
const SCROLL_PAUSE = 200; // ms without scrolling that end a scroll

// saves a group, or shows the stored settings again when Chrome refuses it; gives whether it was saved
const save = async (group: keyof Settings) => {
    try {
        await saveSettings(group);
        return true;
    } catch {
        await loadSettings();
        showSettings();
        return false;
    }
};

const showSteps = () => {
    for (const key of STEP_KEYS) (document.getElementById(key + '_step') as HTMLInputElement).value = String(settings.steps[key]);
    showGuideAmounts();
};

// plays the animation of a saved or a refused step; popup.css has both
const showResult = (stepper: HTMLElement, result: 'saved' | 'refused') => {
    stepper.classList.remove('saved', 'refused');
    void stepper.offsetWidth; // applies the removal, so an animation still playing starts again
    stepper.classList.add(result);
};

// saves the steps and shows the result on the steppers they were changed from
const saveSteps = async (...steppers: HTMLElement[]) => {
    const result = await save('steps') ? 'saved' : 'refused';
    for (const stepper of steppers) showResult(stepper, result);
};

// shows and saves the typed step, or puts the current one back when it cannot be used
const enterStep = (stepper: HTMLElement, value: number) => {
    const usable = changeStep(stepper.dataset.key as keyof Steps, value);
    showSteps();
    if (usable) saveSteps(stepper);
    else showResult(stepper, 'refused');
};

// the step with its first digit one up (1) or down (-1): from 0.25, 0.3 or 0.2, and down from 0.1, 0.09
const changeFirstDigit = (step: number, direction: number) => {
    const [digits, exponent] = step.toExponential().split('e').map(Number); // 0.25 is 2.5e-1
    if (direction > 0) return Number(`${Math.floor(digits) + 1}e${exponent}`);
    if (digits == 1) return Number(`9e${exponent - 1}`);
    return Number(`${Math.ceil(digits) - 1}e${exponent}`);
};

// the next multiple of the stepper's increment above (1) or below (-1) the current step: from 6 by 5s, 10 or 5;
// below the increment, the next first digit
const getNextStep = (stepper: HTMLElement, direction: number) => {
    const increment = Number(stepper.dataset.increment);
    const step = settings.steps[stepper.dataset.key as keyof Steps];
    if (step < increment || (step == increment && direction < 0)) {
        return Math.min(changeFirstDigit(step, direction), increment);
    }
    const next_count = direction > 0 ? Math.floor(step / increment) + 1 : Math.ceil(step / increment) - 1;
    return next_count * increment;
};

// changes the step without saving it; false when it stays as it is, at the smallest or the largest
const moveStep = (stepper: HTMLElement, direction: number) => {
    const key = stepper.dataset.key as keyof Steps;
    const step = settings.steps[key];
    changeStep(key, getNextStep(stepper, direction));
    return settings.steps[key] != step;
};

const pressStep = (stepper: HTMLElement, direction: number) => {
    const moved = moveStep(stepper, direction);
    showSteps();
    if (moved) saveSteps(stepper);
    else showResult(stepper, 'refused');
};

// Scrolling up over a stepper raises its step and scrolling down lowers it: once when the scroll starts, so one notch
// of any mouse wheel counts, then once every SCROLL_DISTANCE. The step is saved when the scroll ends, since sync
// storage limits how often it is written.
const initScroll = (stepper: HTMLElement) => {
    let scroll_timer: number | undefined; // set while scrolling
    let distance = 0; // px scrolled since the last change, positive downwards
    let changed = false;

    const endScroll = () => {
        clearTimeout(scroll_timer);
        scroll_timer = undefined;
        distance = 0;
        if (!changed) return;
        changed = false;
        saveSteps(stepper);
    };

    stepper.addEventListener('wheel', (event) => {
        if (!event.deltaY) return;
        event.preventDefault();
        const starting = scroll_timer === undefined;
        clearTimeout(scroll_timer);
        scroll_timer = window.setTimeout(endScroll, SCROLL_PAUSE);
        // leaves the field being typed in, which saves it
        if (starting) (document.activeElement as HTMLElement | null)?.blur();

        distance += event.deltaY;
        if (!starting && Math.abs(distance) < SCROLL_DISTANCE) return;
        const direction = distance < 0 ? 1 : -1;
        distance = 0;
        if (!moveStep(stepper, direction)) return;
        changed = true;
        showSteps();
    });
    window.addEventListener('pagehide', endScroll);
};

// digits with at most one decimal point; NaN for any other text, such as 1e-7
const readNumber = (text: string) => /^(\d+\.?\d*|\.\d+)$/.test(text.trim()) ? Number(text) : NaN;

const initSteps = () => {
    for (const stepper of document.querySelectorAll<HTMLElement>('.stepper')) {
        const input = stepper.querySelector('input')!;
        // on Enter and on leaving the field
        input.addEventListener('change', () => enterStep(stepper, readNumber(input.value)));
        stepper.querySelector('.step_down')!.addEventListener('click', () => pressStep(stepper, -1));
        stepper.querySelector('.step_up')!.addEventListener('click', () => pressStep(stepper, 1));
        stepper.addEventListener('animationend', (event) => {
            if (event.animationName == 'step_saved' || event.animationName == 'step_refused') stepper.classList.remove('saved', 'refused');
        });
        initScroll(stepper);
    }
    document.getElementById('reset_steps')!.addEventListener('click', () => {
        Object.assign(settings.steps, DEFAULT_SETTINGS.steps);
        showSteps();
        saveSteps(...document.querySelectorAll<HTMLElement>('.stepper'));
    });
};

const getChoices = () => [...document.querySelectorAll<HTMLElement>('#auto_on_menu [role="menuitemradio"]')];

const getChosen = () => getChoices().find((option) => option.dataset.value == settings.turn_on_when.video_playing)!;

// checks the chosen option in the menu and shows it on the button
const showChoice = () => {
    const chosen = getChosen();
    for (const option of getChoices()) option.ariaChecked = String(option == chosen);
    setText('auto_on_value', chosen.textContent!);
};

// the menu of "Video playing"
const initChoice = () => {
    const button = document.getElementById('auto_on')!;
    const menu = document.getElementById('auto_on_menu')!;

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
            save('turn_on_when');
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

// each switch's id is its setting's name
const showSwitches = () => {
    for (const key of SWITCH_KEYS) document.getElementById(key)!.ariaChecked = String(settings.turn_off_when[key]);
};

// the Turn off switches; the always-on switch of Turn on is disabled
const initSwitches = () => {
    for (const key of SWITCH_KEYS) {
        document.getElementById(key)!.addEventListener('click', () => {
            settings.turn_off_when[key] = !settings.turn_off_when[key];
            showSwitches();
            save('turn_off_when');
        });
    }
};

const showSettings = () => {
    showSteps();
    showChoice();
    showSwitches();
};

// shows the defaults until storage is read
const initSettings = async () => {
    initSteps();
    initChoice();
    initSwitches();
    showSettings();
    await loadSettings();
    showSettings();
};


// ==== 4. Support ====

const STORE_URL = 'https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff';

const LINKS = Object.freeze({
    tip_link: 'https://ko-fi.com/playerassistant/?hidefeed=true&widget=true&embed=true',
    rate_link: STORE_URL + '/reviews',
    github_link: 'https://github.com/Preneur247/player-assistant'
});

// the feedback form, and the ids of the answers filled in
const FEEDBACK_FORM = Object.freeze({
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSe654jP8zWixo0l9AqfRu7ip-QZfHJ-4W2N3w3KBd1OrS-qaw/viewform',
    version: 'entry.606574146',
    browser: 'entry.327787348',
    settings: 'entry.33127104'
});

const SHARE_CONFIRM_TIME = 2000; // ms

interface UserAgentData {
    brands: { brand: string; version: string }[];
    platform: string;
}

// "Chrome 143 · macOS"; the browser's own brand, or Chromium for one that hides it
const describeBrowser = () => {
    const agent = (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData;
    if (!agent) return navigator.userAgent;
    const brands = agent.brands.filter((entry) => !/not.?a.?brand/i.test(entry.brand));
    const brand = brands.find((entry) => entry.brand != 'Chromium') ?? brands[0];
    return `${brand ? `${brand.brand.replace('Google ', '')} ${brand.version}` : 'Unknown browser'} · ${agent.platform}`;
};

// one line per Settings section, in the tab's own words:
//   Shortcut steps: Time 5s · Speed 0.25x · Volume 10%
//   Turn on when: Video playing: Any Video
//   Turn off when: You click outside the video: off · Video out of view: off
const describeSettings = () => {
    const { steps, turn_off_when } = settings;
    const on_off = (on: boolean) => (on ? 'on' : 'off');
    return [
        `Shortcut steps: Time ${steps.time}s · Speed ${steps.speed}x · Volume ${steps.volume}%`,
        `Turn on when: Video playing: ${getChosen().textContent}`,
        `Turn off when: You click outside the video: ${on_off(turn_off_when.click_outside_video)} · Video out of view: ${on_off(turn_off_when.video_out_of_view)}`
    ].join('\n');
};

const openFeedbackForm = () => {
    const manifest = chrome.runtime.getManifest();
    const url = new URL(FEEDBACK_FORM.url);
    url.searchParams.set('usp', 'pp_url');
    url.searchParams.set(FEEDBACK_FORM.version, manifest.version_name ?? manifest.version);
    url.searchParams.set(FEEDBACK_FORM.browser, describeBrowser());
    url.searchParams.set(FEEDBACK_FORM.settings, describeSettings());
    chrome.tabs.create({ url: url.href });
};

// copies the store link and says so for a moment
const shareStore = async () => {
    const label = document.getElementById('share_label')!;
    await navigator.clipboard.writeText(STORE_URL);
    label.dataset.name ??= label.textContent!;
    label.textContent = 'Link copied';
    setTimeout(() => { label.textContent = label.dataset.name!; }, SHARE_CONFIRM_TIME);
};

const initSupport = () => {
    for (const [id, url] of Object.entries(LINKS)) {
        if (url) (document.getElementById(id) as HTMLAnchorElement).href = url;
    }
    document.getElementById('send_feedback')!.addEventListener('click', openFeedbackForm);
    document.getElementById('share_store')!.addEventListener('click', shareStore);
};


// ==== 5. Guide ====

// the tabs keep their selection while hidden, so hiding the Guide returns to the same tab; ? is pressed while
// the Guide is shown
const showGuide = (shown: boolean) => {
    document.getElementById('tabs_view')!.hidden = shown;
    document.getElementById('guide_view')!.hidden = !shown;
    document.getElementById('guide_button')!.ariaPressed = String(shown);
};

// each amount is marked with its step's name
const showGuideAmounts = () => {
    for (const amount of document.querySelectorAll<HTMLElement>('[data-step]')) {
        amount.textContent = String(settings.steps[amount.dataset.step as keyof Steps]);
    }
};

const initGuide = () => {
    const guide_button = document.getElementById('guide_button')!;
    guide_button.addEventListener('click', () => showGuide(guide_button.ariaPressed != 'true'));
    document.getElementById('guide_back')!.addEventListener('click', () => showGuide(false));
};


// ==== 6. Footer ====

const initFooter = () => {
    document.getElementById('version')!.textContent = 'v' + chrome.runtime.getManifest().version;
};


document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initStatus();
    initSettings();
    initSupport();
    initGuide();
    initFooter();
});
