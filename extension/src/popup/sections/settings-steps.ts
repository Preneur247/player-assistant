// The Shortcut steps of the Settings tab: a stepper for each, changed by typing, − and +, or scrolling, and saved.
//   1. Next step  the step − and + go to
//   2. Showing    the steps, and whether one was saved
//   3. Changing   typing and − and +
//   4. Scrolling
//   5. Start
import { getElement } from '../utils/dom.ts';
import { DEFAULT_SETTINGS, settings, saveSettings, changeStep } from '../../shared/settings.ts';
import type { Steps } from '../../shared/settings.ts';


// ==== 1. Next step ====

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
    const step = settings.shortcut.steps[stepper.dataset.key as keyof Steps];
    if (step < increment || (step == increment && direction < 0)) {
        return Math.min(changeFirstDigit(step, direction), increment);
    }
    const next_count = direction > 0 ? Math.floor(step / increment) + 1 : Math.ceil(step / increment) - 1;
    return next_count * increment;
};


// ==== 2. Showing ====

const STEP_KEYS = Object.keys(DEFAULT_SETTINGS.shortcut.steps) as (keyof Steps)[];

// in the steppers, and in the Guide, where each amount is marked with its step's name
export const showSteps = () => {
    for (const key of STEP_KEYS) {
        const step = String(settings.shortcut.steps[key]);
        getElement<HTMLInputElement>(key + '_step').value = step;
        for (const amount of document.querySelectorAll(`[data-step="${key}"]`)) amount.textContent = step;
    }
};

// plays the animation of a saved or a refused step; popup.css has both
const showResult = (stepper: HTMLElement, result: 'saved' | 'refused') => {
    stepper.classList.remove('saved', 'refused');
    void stepper.offsetWidth; // applies the removal, so an animation still playing starts again
    stepper.classList.add(result);
};


// ==== 3. Changing ====

// saves the steps and shows the result on the steppers they were changed from, and the stored steps when refused
const saveSteps = async (...steppers: HTMLElement[]) => {
    const saved = await saveSettings();
    if (!saved) showSteps();
    for (const stepper of steppers) showResult(stepper, saved ? 'saved' : 'refused');
};

// shows and saves the stepper's step, or shows it as refused when it could not be changed
const finishChange = (stepper: HTMLElement, changed: boolean) => {
    showSteps();
    if (changed) saveSteps(stepper);
    else showResult(stepper, 'refused');
};

// digits with at most one decimal point; NaN for any other text, such as 1e-7
const readNumber = (text: string) => /^(\d+\.?\d*|\.\d+)$/.test(text.trim()) ? Number(text) : NaN;

// false when the typed step cannot be used
const enterStep = (stepper: HTMLElement, text: string) => changeStep(stepper.dataset.key as keyof Steps, readNumber(text));

// changes the step without saving it; false when it stays as it is, at the smallest or the largest
const moveStep = (stepper: HTMLElement, direction: number) => {
    const key = stepper.dataset.key as keyof Steps;
    const step = settings.shortcut.steps[key];
    changeStep(key, getNextStep(stepper, direction));
    return settings.shortcut.steps[key] != step;
};


// ==== 4. Scrolling ====

const SCROLL_DISTANCE = 60; // px scrolled for each change of a step
const SCROLL_PAUSE = 200; // ms without scrolling that end a scroll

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


// ==== 5. Start ====

export const initSteps = () => {
    const steppers = document.querySelectorAll<HTMLElement>('.stepper');
    for (const stepper of steppers) {
        const input = stepper.querySelector('input')!;
        // on Enter and on leaving the field
        input.addEventListener('change', () => finishChange(stepper, enterStep(stepper, input.value)));
        stepper.querySelector('.step_down')!.addEventListener('click', () => finishChange(stepper, moveStep(stepper, -1)));
        stepper.querySelector('.step_up')!.addEventListener('click', () => finishChange(stepper, moveStep(stepper, 1)));
        stepper.addEventListener('animationend', (event) => {
            if (event.animationName == 'step_saved' || event.animationName == 'step_refused') stepper.classList.remove('saved', 'refused');
        });
        initScroll(stepper);
    }
    getElement('reset_steps').addEventListener('click', () => {
        Object.assign(settings.shortcut.steps, DEFAULT_SETTINGS.shortcut.steps);
        showSteps();
        saveSteps(...steppers);
    });
};
