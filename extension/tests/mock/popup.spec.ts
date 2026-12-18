// The popup (popup.ts): the header, the Status, Settings and Support tabs with one main area shown at a time,
// the Guide shown from the ? button, and the footer with the version.
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, openPopup, openVideoPage, setStorage, DIST } from '../fixtures.ts';

const TABS = ['status', 'settings', 'support'];

const expectSelected = async (popup: Page, selected: string) => {
    for (const name of TABS) {
        await expect(popup.locator(`#${name}_tab`)).toHaveAttribute('aria-selected', String(name == selected));
        await expect(popup.locator(`#${name}`)).toHaveJSProperty('hidden', name != selected); // empty, so never visible
    }
};

test.beforeEach(async ({ page }) => {
    await openVideoPage(page);
});

test('shows the header, the three tabs and the footer', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await expect(popup.locator('header')).toHaveText('Player Assistant');
    await expect(popup.locator('header img')).toHaveJSProperty('complete', true);
    expect(await popup.locator('header img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(popup.getByRole('tab')).toHaveText(['Status', 'Settings', 'Support']);

    // the tabs share the width equally
    const widths = await popup.getByRole('tab').evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().width));
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);

    const { version } = JSON.parse(readFileSync(path.join(DIST, 'manifest.json'), 'utf8'));
    await expect(popup.locator('#version')).toHaveText('v' + version);
    await expect(popup.getByRole('button', { name: 'Guide' })).toHaveText('?');
});

test('opens on Status, and a click on a tab selects it', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await expectSelected(popup, 'status');

    await popup.click('#settings_tab');
    await expectSelected(popup, 'settings');

    await popup.click('#support_tab');
    await expectSelected(popup, 'support');

    await popup.click('#status_tab');
    await expectSelected(popup, 'status');
});

test.describe('Guide', () => {
    // the Guide's amounts for seeking, speed and volume
    const getAmounts = (popup: Page) => popup.locator('[data-offset]').allTextContents();

    test('opens from the ? button, and Back returns to the tab selected before', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.click('#settings_tab');
        await popup.getByRole('button', { name: 'Guide' }).click();
        await expect(popup.locator('#guide_view')).toBeVisible();
        await expect(popup.locator('#guide_view h2')).toHaveText('Guide');
        await expect(popup.getByRole('tablist')).toBeHidden();
        await expect(popup.locator('header')).toBeVisible();
        await expect(popup.locator('footer')).toBeVisible();

        await popup.click('#guide_back');
        await expect(popup.locator('#guide_view')).toBeHidden();
        await expect(popup.getByRole('tablist')).toBeVisible();
        await expectSelected(popup, 'settings');
    });

    test('gives the three How to use steps in order', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.getByRole('button', { name: 'Guide' }).click();
        await expect(popup.locator('.steps > li h4')).toHaveText(['Pin to toolbar', 'Turn it on', 'Press any shortcut']);
    });

    test('lists every shortcut key', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.getByRole('button', { name: 'Guide' }).click();
        const keys = new Set(await popup.locator('#guide_view kbd').allTextContents());
        for (const key of ['Space', 'A', 'D', 'Home', 'End', '0', '9', 'Q', 'E', 'R', 'S', 'W', 'M', 'F', 'N', 'C']) {
            expect(keys, key).toContain(key);
        }
    });

    test('gives the default amounts when no offset is stored', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        expect(await getAmounts(popup)).toEqual(['5', '0.25', '10']);
    });

    test('gives the stored offsets as its amounts', async ({ context, page, background, extensionId }) => {
        await setStorage(background, {
            time_offset: 10,
            speed_offset: 0.5,
            volume_offset: 20
        });
        const popup = await openPopup(context, background, extensionId, page);
        await expect.poll(() => getAmounts(popup)).toEqual(['10', '0.5', '20']);
    });
});
