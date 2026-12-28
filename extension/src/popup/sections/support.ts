// The Support tab.
//   1. Links     to tip, rate and star the extension, and sharing it
//   2. Feedback  the feedback form with its details filled in
//   3. Start
import { getElement } from '../utils/dom.ts';
import { describeSettings } from './settings.ts';


// ==== 1. Links ====

const STORE_URL = 'https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff';

const LINKS = Object.freeze({
    tip_link: 'https://ko-fi.com/playerassistant/?hidefeed=true&widget=true&embed=true',
    rate_link: STORE_URL + '/reviews',
    github_link: 'https://github.com/Preneur247/player-assistant'
});

const SHARE_CONFIRM_TIME = 2000; // ms

// copies the store link and says so for a moment
const shareStore = async () => {
    const label = getElement('share_label');
    await navigator.clipboard.writeText(STORE_URL);
    label.dataset.name ??= label.textContent!;
    label.textContent = 'Link copied';
    setTimeout(() => { label.textContent = label.dataset.name!; }, SHARE_CONFIRM_TIME);
};


// ==== 2. Feedback ====

// the feedback form, and the ids of the answers filled in
const FEEDBACK_FORM = Object.freeze({
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSe654jP8zWixo0l9AqfRu7ip-QZfHJ-4W2N3w3KBd1OrS-qaw/viewform',
    version: 'entry.606574146',
    browser: 'entry.327787348',
    settings: 'entry.33127104'
});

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

const openFeedbackForm = () => {
    const manifest = chrome.runtime.getManifest();
    const url = new URL(FEEDBACK_FORM.url);
    url.searchParams.set('usp', 'pp_url');
    url.searchParams.set(FEEDBACK_FORM.version, manifest.version_name ?? manifest.version);
    url.searchParams.set(FEEDBACK_FORM.browser, describeBrowser());
    url.searchParams.set(FEEDBACK_FORM.settings, describeSettings());
    chrome.tabs.create({ url: url.href });
};


// ==== 3. Start ====

export const initSupport = () => {
    for (const [id, url] of Object.entries(LINKS)) getElement<HTMLAnchorElement>(id).href = url;
    getElement('send_feedback').addEventListener('click', openFeedbackForm);
    getElement('share_store').addEventListener('click', shareStore);
};
