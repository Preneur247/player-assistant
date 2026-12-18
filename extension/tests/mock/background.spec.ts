// The background worker (background.ts): the toolbar icon of each tab follows the content scripts' on/off
// reports, the popup opens on every tab, and an update moves the shortcut steps an older version stored to their
// keys now.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { test, expect, activate, getToolbarState, openVideoPage, DIST, VIDEO_SITE } from '../fixtures.ts';

test('the toolbar icon is on only on tabs where Player Assistant is on', async ({ context, page, background }) => {
    await openVideoPage(page, '/first-tab.html');
    const other_page = await context.newPage();
    await openVideoPage(other_page, '/second-tab.html');
    expect(await getToolbarState(background, page)).toBe('off');
    expect(await getToolbarState(background, other_page)).toBe('off');

    await activate(page, background);
    expect(await getToolbarState(background, other_page)).toBe('off');
});

test('the toolbar icon stays on when another video on the page is clicked', async ({ page, background }) => {
    await openVideoPage(page);
    await activate(page, background);
    await page.click('#second');
    await page.waitForTimeout(600); // time for an "off" report to arrive, if one were sent
    expect(await getToolbarState(background, page)).toBe('on');
});

test('the toolbar icon is off again after the tab loads another page', async ({ page, background }) => {
    await openVideoPage(page);
    await activate(page, background);
    await page.goto(`${VIDEO_SITE}/other.html`);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
});

test('the popup opens on every tab, whether Player Assistant is off or on there', async ({ page, background }) => {
    const getPopup = async () => {
        await page.bringToFront(); // the extension has no tabs permission to find a tab by its URL
        return background.evaluate(async () => {
            const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
            return new URL(await chrome.action.getPopup({ tabId: tab.id })).pathname;
        });
    };
    await openVideoPage(page);
    expect(await getPopup()).toBe('/popup/popup.html');

    await activate(page, background);
    expect(await getPopup()).toBe('/popup/popup.html');
});

// Chromium cannot be made to update an extension loaded from a folder: reloading it unloads it, and a new version
// number at the next launch counts as a fresh install. So the update clean-up runs the built worker script with a
// stand-in chrome API and calls its onInstalled listener the way Chrome does.
// runs the built worker's install listener on `stored` and gives what storage holds once it is done
const runOnInstalled = async (reason: string, stored: Record<string, unknown>) => {
    let onInstalled = (details: { reason: string }) => {};
    const chrome = {
        runtime: {
            onMessage: { addListener: () => {} },
            onInstalled: { addListener: (listener: typeof onInstalled) => { onInstalled = listener; } }
        },
        storage: {
            local: {
                get: async (keys: string[]) => Object.fromEntries(keys.filter((key) => key in stored).map((key) => [key, stored[key]])),
                set: async (items: Record<string, unknown>) => { Object.assign(stored, items); },
                remove: async (keys: string[]) => { for (const key of keys) delete stored[key]; }
            }
        }
    };
    runInNewContext(readFileSync(path.join(DIST, 'background', 'background.js'), 'utf8'), { chrome });
    onInstalled({ reason });
    await new Promise((resolve) => setTimeout(resolve)); // after the listener's storage calls
    return stored;
};

test('an update moves the steps stored under the old keys to the new ones', async () => {
    expect(await runOnInstalled('update', {
        time_offset: 8,
        speed_offset: 0.5,
        volume_offset: 20,
        auto_activation: 'sound'
    })).toEqual({
        time_step: 8,
        speed_step: 0.5,
        volume_step: 20,
        auto_activation: 'sound'
    });
});

test('an update drops a volume offset saved as a 0-1 fraction by an even older version', async () => {
    expect(await runOnInstalled('update', {
        time_offset: 8,
        volume_offset: 0.1
    })).toEqual({ time_step: 8 });
});

test('an update leaves steps already under the new keys alone', async () => {
    expect(await runOnInstalled('update', { volume_step: 15 })).toEqual({ volume_step: 15 });
    expect(await runOnInstalled('update', {})).toEqual({});
});

test('a first install leaves storage alone', async () => {
    expect(await runOnInstalled('install', { volume_offset: 0.1 })).toEqual({ volume_offset: 0.1 });
});
