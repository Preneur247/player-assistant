// The popup (popup.ts): the header, the Status, Settings and Support tabs with one main area shown at a time,
// the Status of the controlled video, the Guide shown from the ? button, and the footer with the version. The
// details the content script gives the Status (status.ts) are tested here too.
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, activate, askStatus, openPopup, openVideoPage, playVideo, setStorage, setVideo, waitForMedia, DIST, VIDEO_SITE } from '../fixtures.ts';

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
        const guide_button = popup.getByRole('button', { name: 'Guide' });
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
        await popup.click('#settings_tab');
        await guide_button.click();
        await expect(guide_button).toHaveAttribute('aria-pressed', 'true');
        await expect(popup.locator('#guide_view')).toBeVisible();
        await expect(popup.locator('#guide_view h2')).toHaveText('Guide');
        await expect(popup.getByRole('tablist')).toBeHidden();
        await expect(popup.locator('header')).toBeVisible();
        await expect(popup.locator('footer')).toBeVisible();

        await popup.click('#guide_back');
        await expect(popup.locator('#guide_view')).toBeHidden();
        await expect(popup.getByRole('tablist')).toBeVisible();
        await expectSelected(popup, 'settings');
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
    });

    test('a second click on ? closes it, back to the tab selected before', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        const guide_button = popup.getByRole('button', { name: 'Guide' });
        await popup.click('#settings_tab');
        await guide_button.click();
        await expect(popup.locator('#guide_view')).toBeVisible();
        await guide_button.click();
        await expect(popup.locator('#guide_view')).toBeHidden();
        await expect(popup.getByRole('tablist')).toBeVisible();
        await expectSelected(popup, 'settings');
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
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

test.describe('Status', () => {
    test('shows how to turn a video on when none is, and How to use opens the Guide', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_empty')).toBeVisible();
        await expect(popup.locator('#status_empty h3')).toHaveText('No video turned on');
        await expect(popup.locator('#status_empty p')).toHaveText('Play or click a video to turn it on.');
        await expect(popup.locator('#status_video')).toBeHidden();

        await popup.getByRole('button', { name: 'How to use' }).click();
        await expect(popup.locator('#guide_view')).toBeVisible();
    });

    test('shows the controlled video and its playback', async ({ context, page, background, extensionId }) => {
        await setVideo(page, {
            currentTime: 12,
            playbackRate: 1.5,
            volume: 0.4
        });
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_video')).toBeVisible();
        await expect(popup.locator('#video_title')).toHaveText('Video test page');
        await expect(popup.locator('#video_site')).toHaveText('video.test');
        await expect(popup.locator('#play_word')).toHaveText('Paused');
        await expect(popup.locator('#time_value')).toHaveText('0:12');
        await expect(popup.locator('#time_unit')).toHaveText('/ 1:00');
        await expect(popup.locator('#speed_value')).toHaveText('1.5');
        await expect(popup.locator('#speed_unit')).toHaveText('x');
        await expect(popup.locator('#volume_value')).toHaveText('40');
        await expect(popup.locator('#volume_unit')).toHaveText('%');
        await expect(popup.locator('#time_bar')).toHaveAttribute('style', 'width: 20%;');
    });

    test('follows the video while open', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#play_word')).toHaveText('Paused');

        await setVideo(page, { playbackRate: 2 });
        await expect(popup.locator('#speed_value')).toHaveText('2', { timeout: 1500 });
        await playVideo(page);
        await expect(popup.locator('#play_word')).toHaveText('Playing', { timeout: 1500 });
    });

    test('shows the site\'s first letter when the site\'s icon does not load', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#now')).toHaveAttribute('data-cover', 'site-icon');
        await expect(popup.locator('#cover_image')).toBeHidden(); // the stand-in site has no icon
        await expect(popup.locator('#cover_letter')).toHaveText('v');
    });
});

test.describe('video details', () => {
    test('give the page\'s title, the site, and the site\'s icon for a video with no thumbnail', async ({ page, background }) => {
        await activate(page, background);
        const { details } = (await askStatus(background, page))!;
        expect(details).toEqual({
            site: 'video.test',
            title: 'Video test page',
            cover: {
                src: VIDEO_SITE + '/favicon.ico',
                kind: 'site-icon'
            }
        });
    });

    test('give the title and the widest artwork the page gives the media controls', async ({ page, background }) => {
        await page.evaluate(() => {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: 'Sunset',
                artwork: [
                    { src: '/small.png', sizes: '96x96' },
                    { src: '/large.png', sizes: '512x512' },
                    { src: '/medium.png', sizes: '256x256' }
                ]
            });
        });
        await activate(page, background);
        const { details } = (await askStatus(background, page))!;
        expect(details.title).toBe('Sunset');
        expect(details.cover).toEqual({
            src: VIDEO_SITE + '/large.png',
            kind: 'thumbnail'
        });
    });

    test('give the poster as the thumbnail', async ({ page, background }) => {
        await setVideo(page, { poster: VIDEO_SITE + '/poster.png' });
        await activate(page, background);
        expect((await askStatus(background, page))!.details.cover).toEqual({
            src: VIDEO_SITE + '/poster.png',
            kind: 'thumbnail'
        });
    });

    test('give the top page\'s site for a video in an iframe', async ({ context, page, background }) => {
        await context.route('https://www.blog.test/**', (route) => route.fulfill({
            contentType: 'text/html',
            body: `<!DOCTYPE html><title>Blog</title><iframe src="${VIDEO_SITE}/video.html" width="400" height="500"></iframe>`
        }));
        await page.goto('https://www.blog.test/');
        await waitForMedia(page.frames()[1]);
        await activate(page, background, page.frameLocator('iframe').locator('#first'));
        const { details } = (await askStatus(background, page))!;
        expect(details.site).toBe('blog.test');
        expect(details.title).toBe('Video test page');
        expect(details.cover.src).toBe('https://www.blog.test/favicon.ico');
    });

    test('are read again for a new source, not on every request', async ({ page, background }) => {
        await activate(page, background);
        expect((await askStatus(background, page))!.details.title).toBe('Video test page');

        await page.evaluate(() => { document.title = 'Renamed page'; });
        expect((await askStatus(background, page))!.details.title).toBe('Video test page');

        await page.locator('#first').evaluate((video: HTMLVideoElement) => new Promise((resolve) => {
            video.addEventListener('loadeddata', resolve, { once: true });
            video.src = '/media.wav?next';
        }));
        expect((await askStatus(background, page))!.details.title).toBe('Renamed page');
    });
});
