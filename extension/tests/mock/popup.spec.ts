// The popup (popup.ts): status bars filled from the tab's content script, and the offset fields saved to storage.
import type { Page } from '@playwright/test';
import { test, expect, activate, getStatusBars, getStorage, getVideo, openPopup, openVideoPage, setStorage, setVideo } from '../fixtures.ts';

test.describe('status bars', () => {
    test('show the activated video\'s time, speed and volume', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page);
        await activate(page, background);
        await setVideo(page, {
            currentTime: 30,
            playbackRate: 2,
            volume: 0.4
        });
        const popup = await openPopup(context, background, extensionId, page);
        await expect.poll(() => getStatusBars(popup)).toEqual([
            ['50', '00:00:30'], // of a 60-second video
            ['13', '2x'], // of 16x
            ['40', '40%']
        ]);
    });

    test('stay empty when the tab has no activated video', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page);
        const popup = await openPopup(context, background, extensionId, page);
        await popup.waitForTimeout(500);
        expect(await getStatusBars(popup)).toEqual([
            ['', ''],
            ['', ''],
            ['', '']
        ]);
    });
});

test.describe('offset fields', () => {
    const FIELDS = ['#time_offset', '#speed_offset', '#volume_offset'];

    // types `text` into the field and presses Enter, as the user does
    const enterOffset = async (popup: Page, field: string, text: string) => {
        await popup.locator(field).fill(text);
        await popup.locator(field).press('Enter');
    };

    test.beforeEach(async ({ page }) => {
        await openVideoPage(page);
    });

    test('show the stored offsets, or the defaults for those not stored', async ({ context, page, background, extensionId }) => {
        await setStorage(background, { time_offset: 8 });
        const popup = await openPopup(context, background, extensionId, page);
        for (const [field, text] of [['#time_offset', '8'], ['#speed_offset', '0.25'], ['#volume_offset', '10']]) {
            await expect(popup.locator(field)).toHaveText(text);
        }
    });

    test('Enter saves the typed offset, and the shortcuts use it at once', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await enterOffset(popup, '#time_offset', '12');
        await enterOffset(popup, '#speed_offset', '0.5');
        await enterOffset(popup, '#volume_offset', '25');
        await expect.poll(() => getStorage(background)).toEqual({
            time_offset: 12,
            speed_offset: 0.5,
            volume_offset: 25
        });

        await page.bringToFront();
        await setVideo(page, { volume: 0.5 });
        for (const key of ['d', 'e', 'w']) await page.keyboard.press(key);
        expect(await getVideo(page)).toMatchObject({
            time: 12,
            speed: 1.5,
            volume: 75
        });
    });

    test('an offset above its maximum is saved as the maximum', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await enterOffset(popup, '#time_offset', '99999');
        await enterOffset(popup, '#speed_offset', '17');
        await enterOffset(popup, '#volume_offset', '101');
        await expect.poll(() => getStorage(background)).toEqual({
            time_offset: 99999,
            speed_offset: 16,
            volume_offset: 100
        });
        await expect(popup.locator('#speed_offset')).toHaveText('16');
        await expect(popup.locator('#volume_offset')).toHaveText('100');
    });

    test('the volume offset is rounded to a whole percent', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await enterOffset(popup, '#volume_offset', '5.5');
        await expect.poll(() => getStorage(background)).toEqual({ volume_offset: 6 });
        await expect(popup.locator('#volume_offset')).toHaveText('6');
    });

    test('unusable input puts the stored offset back and saves nothing', async ({ context, page, background, extensionId }) => {
        await setStorage(background, { time_offset: 7 });
        const popup = await openPopup(context, background, extensionId, page);
        for (const text of ['0', '-1', 'abc', '', '123456']) {
            await enterOffset(popup, '#time_offset', text);
            await expect(popup.locator('#time_offset')).toHaveText('7');
        }
        for (const field of FIELDS.slice(1)) {
            await enterOffset(popup, field, 'x');
        }
        await expect(popup.locator('#speed_offset')).toHaveText('0.25');
        await expect(popup.locator('#volume_offset')).toHaveText('10');
        expect(await getStorage(background)).toEqual({ time_offset: 7 });
    });

    test('keys other than Enter save nothing', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.locator('#time_offset').fill('9');
        await popup.locator('#time_offset').press('Tab');
        await popup.waitForTimeout(300);
        expect(await getStorage(background)).toEqual({});
    });
});
