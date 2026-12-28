// Messages between the scripts: the status request and who answers it, stored steps reaching open
// pages, and the window channel from netflix-player.ts to netflix-api.ts accepting only its own messages.
import type { Page } from '@playwright/test';
import { test, expect, activate, askStatus, getVideo, leaveWatchPage, openNetflix, openVideoPage, setSettings, setVideo, MEDIA_SECONDS } from '../fixtures.ts';

test.describe('status request', () => {
    test('is answered by the frame whose video is activated', async ({ page, background }) => {
        await openVideoPage(page, '/frame.html');
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, page.frameLocator('#frame').locator('#first'));
        await setVideo(frame, { currentTime: 12 });
        await expect.poll(async () => (await askStatus(background, page))?.playback).toMatchObject({
            time: 12,
            duration: MEDIA_SECONDS
        });
    });

    test('is answered by no frame while no video is activated', async ({ page, background }) => {
        await openVideoPage(page, '/frame.html');
        await page.waitForTimeout(500); // the content scripts have loaded
        expect(await askStatus(background, page)).toBeNull();
    });

    test('is answered by Netflix while an episode plays, and not after leaving it', async ({ page, background }) => {
        await openNetflix(page, background);
        await setVideo(page, { playbackRate: 2 }, 'video');
        await expect.poll(async () => (await askStatus(background, page))?.playback.speed).toBe(2);

        await leaveWatchPage(page);
        await expect.poll(() => askStatus(background, page)).toBeNull();
    });
});

test.describe('stored steps', () => {
    test('reach a regular site without reloading it', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await setSettings(background, { shortcut: { steps: { time: 9 } } });
        await expect(async () => {
            await setVideo(page, { currentTime: 0 });
            await page.keyboard.press('d');
            expect((await getVideo(page)).time).toBe(9);
        }).toPass();
    });

    test('reach Netflix without reloading it', async ({ page, background }) => {
        await openNetflix(page, background);
        await setSettings(background, { shortcut: { steps: { speed: 0.5 } } });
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

    test('netflix-api.ts ignores messages without the Player Assistant marker or with an unknown command', async ({ page }) => {
        await page.evaluate(() => {
            window.postMessage({ command: 'seek', value: 1000 }, '*');
            window.postMessage({ channel: 'other', command: 'seek', value: 1000 }, '*');
            window.postMessage({ channel: 'player-assistant-netflix-command', command: 'constructor', value: 1000 }, '*');
            window.postMessage({ channel: 'player-assistant-netflix-command', command: 'seek', value: 3000 }, '*'); // the only valid one
        });
        await expect.poll(() => getCalls(page)).toEqual([['seek', 3000]]);
    });

    test('netflix-api.ts ignores messages from an iframe', async ({ page }) => {
        await page.evaluate(() => new Promise((resolve) => {
            const frame = document.createElement('iframe');
            frame.srcdoc = `<script>
                parent.postMessage({ channel: 'player-assistant-netflix-command', command: 'seek', value: 1000 }, '*');
            </script>`;
            frame.addEventListener('load', () => resolve(null));
            document.body.append(frame);
        }));
        await page.waitForTimeout(300);
        expect(await getCalls(page)).toEqual([]);
    });

    test('a shortcut reaches netflix-api.ts as one message per command', async ({ page }) => {
        await page.evaluate(() => {
            window.addEventListener('message', (event) => {
                if (event.data?.channel == 'player-assistant-netflix-command') window.calls.push(['message', event.data.command, event.data.value]);
            });
        });
        await page.keyboard.press('d');
        await page.keyboard.press('c');
        // netflix-api.ts listens from document_start, so it runs each command before the page's own listener
        await expect.poll(() => getCalls(page)).toEqual([
            ['seek', 5000],
            ['message', 'seek', 5000],
            ['setTextTrack', 'zh-Hant'],
            ['message', 'toggleCaptions', undefined]
        ]);
    });
});
