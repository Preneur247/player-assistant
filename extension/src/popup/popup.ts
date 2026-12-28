// Popup: starts the header, the tabs and the Guide, and what each tab shows, each in its own file in sections/.
//   1. Footer  the version
//   2. Start
import { setText } from './utils/dom.ts';
import { initHeader } from './sections/header.ts';
import { initSettings } from './sections/settings.ts';
import { initStatus } from './sections/status.ts';
import { initSupport } from './sections/support.ts';
import { initViews } from './utils/views.ts';


// ==== 1. Footer ====

const initFooter = () => setText('version', 'v' + chrome.runtime.getManifest().version);


// ==== 2. Start ====

document.addEventListener('DOMContentLoaded', async () => {
    initViews();
    initHeader();
    initSupport();
    initFooter();
    await initSettings();
    initStatus(); // needs the settings to tell whether the site is excluded
});
