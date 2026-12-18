// The background worker (background.ts): the toolbar icon of each tab follows the content scripts' on/off
// reports, the popup opens on every tab, and an update removes a volume offset saved in an older unit.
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
const runOnInstalled = (reason: string, stored: Record<string, unknown>) => {
    const removed: string[] = [];
    let onInstalled = (details: { reason: string }) => {};
    const chrome = {
        runtime: {
            onMessage: { addListener: () => {} },
            onInstalled: { addListener: (listener: typeof onInstalled) => { onInstalled = listener; } }
        },
        storage: {
            local: {
                get: (key: string, callback: (items: Record<string, unknown>) => void) => callback({ [key]: stored[key] }),
                remove: (key: string) => removed.push(key)
            }
        }
    };
    runInNewContext(readFileSync(path.join(DIST, 'background', 'background.js'), 'utf8'), { chrome });
    onInstalled({ reason });
    return removed;
};

test('an update removes a volume offset saved as a 0-1 fraction by an older version', () => {
    expect(runOnInstalled('update', { volume_offset: 0.1 })).toEqual(['volume_offset']);
});

test('an update keeps a volume offset in whole percent, or none', () => {
    expect(runOnInstalled('update', { volume_offset: 15 })).toEqual([]);
    expect(runOnInstalled('update', {})).toEqual([]);
});

test('a first install leaves storage alone', () => {
    expect(runOnInstalled('install', { volume_offset: 0.1 })).toEqual([]);
});
