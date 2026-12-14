// Messages between the scripts: the popup's status question and who answers it, stored offsets reaching open
// pages, and the window channel from netflix.ts to netflix-player.ts accepting only its own messages.
import type { Page } from '@playwright/test';
import { test, expect, activate, getStatusBars, getVideo, leaveWatchPage, openNetflix, openPopup, openVideoPage, setStorage, setVideo } from '../fixtures.ts';

const EMPTY_BARS = [
    ['', ''],
    ['', ''],
    ['', '']
];

test.describe('popup status', () => {
    test('comes from the frame whose video is activated', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page, '/frame.html');
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, page.frameLocator('#frame').locator('#first'));
        await setVideo(frame, { currentTime: 12 });
        const popup = await openPopup(context, background, extensionId, page);
        await expect.poll(async () => (await getStatusBars(popup))[0]).toEqual(['20', '00:00:12']);
    });

    test('comes from Netflix while an episode plays, and not after leaving it', async ({ context, page, background, extensionId }) => {
        await openNetflix(page, background);
        await setVideo(page, { playbackRate: 2 }, 'video');
        const popup = await openPopup(context, background, extensionId, page);
        await expect.poll(async () => (await getStatusBars(popup))[1]).toEqual(['13', '2x']);
        await popup.close();

        await leaveWatchPage(page);
        const popup_after = await openPopup(context, background, extensionId, page);
        await popup_after.waitForTimeout(500);
        expect(await getStatusBars(popup_after)).toEqual(EMPTY_BARS);
    });
});

test.describe('stored offsets', () => {
    test('reach a regular site without reloading it', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await setStorage(background, { time_offset: 9 });
        await expect(async () => {
            await setVideo(page, { currentTime: 0 });
            await page.keyboard.press('d');
            expect((await getVideo(page)).time).toBe(9);
        }).toPass();
    });

    test('reach Netflix without reloading it', async ({ page, background }) => {
        await openNetflix(page, background);
        await setStorage(background, { speed_offset: 0.5 });
        await expect(async () => {
            await setVideo(page, { playbackRate: 1 }, 'video');
            await page.keyboard.press('e');
            expect((await getVideo(page, 'video')).speed).toBe(1.5);
        }).toPass();
    });
});

test.describe('Netflix window channel', () => {
    const getCalls = (page: Page) => page.evaluate(() => window.calls);

    test.beforeEach(async ({ page, background }) => {
        await openNetflix(page, background);
    });

    test('netflix-player.ts ignores messages without the Player Assistant marker or with an unknown command', async ({ page }) => {
        await page.evaluate(() => {
            window.postMessage({ command: 'seek', value: 1000 }, '*');
            window.postMessage({ channel: 'other', command: 'seek', value: 1000 }, '*');
            window.postMessage({ channel: 'player-assistant', command: 'constructor', value: 1000 }, '*');
            window.postMessage({ channel: 'player-assistant', command: 'seek', value: 3000 }, '*'); // the only valid one
        });
        await expect.poll(() => getCalls(page)).toEqual([['seek', 3000]]);
    });

    test('netflix-player.ts ignores messages from an iframe', async ({ page }) => {
        await page.evaluate(() => new Promise((resolve) => {
            const frame = document.createElement('iframe');
            frame.srcdoc = `<script>
                parent.postMessage({ channel: 'player-assistant', command: 'seek', value: 1000 }, '*');
            </script>`;
            frame.addEventListener('load', () => resolve(null));
            document.body.append(frame);
        }));
        await page.waitForTimeout(300);
        expect(await getCalls(page)).toEqual([]);
    });

    test('a shortcut reaches netflix-player.ts as one message per command', async ({ page }) => {
        await page.evaluate(() => {
            window.addEventListener('message', (event) => {
                if (event.data?.channel == 'player-assistant') window.calls.push(['message', event.data.command, event.data.value]);
            });
        });
        await page.keyboard.press('d');
        await page.keyboard.press('c');
        // netflix-player.ts listens from document_start, so it runs each command before the page's own listener
        await expect.poll(() => getCalls(page)).toEqual([
            ['seek', 5000],
            ['message', 'seek', 5000],
            ['setTextTrack', 'zh-Hant'],
            ['message', 'toggleCaptions', undefined]
        ]);
    });
});
