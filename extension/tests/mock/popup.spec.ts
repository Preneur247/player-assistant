// The popup (popup.ts): the header, the Status, Settings and Support tabs with one main area shown at a time,
// and the footer with the version and the ? button.
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, openPopup, openVideoPage, DIST } from '../fixtures.ts';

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
