// Regular sites (generic.ts): choosing the video by clicking it, and every shortcut on it.
// Default offsets: 5 seconds, 0.25x and 10%.
import { test, expect, activate, getVideo, openVideoPage, setVideo, MEDIA_SECONDS } from '../fixtures.ts';

// the toggles run this long after the key unless the site handled it (SITE_HANDLE_DELAY), plus a margin
const TOGGLE_WAIT = 600;

test.describe('activation', () => {
    test('shortcuts do nothing until a video is clicked', async ({ page }) => {
        await openVideoPage(page);
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(0);
    });

    test('clicking a video hands the shortcuts to it', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.keyboard.press('d');
        expect((await getVideo(page, '#first')).time).toBe(5);
        expect((await getVideo(page, '#second')).time).toBe(0);
    });

    test('after a click outside the video, shortcuts wait until the video is clicked again', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#outside');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(0);

        await page.click('#first');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });

    test('clicking another video moves the shortcuts to it', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#first')).time).toBe(0);
        expect((await getVideo(page, '#second')).time).toBe(5);
    });

    test('a video inside an iframe can be activated', async ({ page, background }) => {
        await openVideoPage(page, '/frame.html');
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, page.frameLocator('#frame').locator('#first'));
        await page.keyboard.press('d');
        expect((await getVideo(frame)).time).toBe(5);
    });
});

test.describe('shortcuts', () => {
    test.beforeEach(async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
    });

    test('D and A seek by the time offset, never before the start', async ({ page }) => {
        await page.keyboard.press('d');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(10);
        await page.keyboard.press('a');
        expect((await getVideo(page)).time).toBe(5);

        await setVideo(page, { currentTime: 3 });
        await page.keyboard.press('a');
        expect((await getVideo(page)).time).toBe(0);
    });

    test('E and Q change the speed by the speed offset within 0-16x, and R resets it', async ({ page }) => {
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1.25);
        await page.keyboard.press('q');
        await page.keyboard.press('q');
        expect((await getVideo(page)).speed).toBe(0.75);
        await page.keyboard.press('r');
        expect((await getVideo(page)).speed).toBe(1);

        await setVideo(page, { playbackRate: 15.9 });
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(16);
        await setVideo(page, { playbackRate: 0.1 });
        await page.keyboard.press('q');
        expect((await getVideo(page)).speed).toBe(0);
    });

    test('W and S change the volume by the volume offset within 0-100%, and unmute', async ({ page }) => {
        await page.keyboard.press('s');
        expect((await getVideo(page)).volume).toBe(90);

        await setVideo(page, { muted: true });
        await page.keyboard.press('w');
        expect(await getVideo(page)).toMatchObject({
            volume: 100,
            muted: false
        });
        await page.keyboard.press('w');
        expect((await getVideo(page)).volume).toBe(100);

        await setVideo(page, { volume: 0.05 });
        await page.keyboard.press('s');
        expect((await getVideo(page)).volume).toBe(0);
    });

    test('number keys jump to tenths of the video, Home and End to its start and end', async ({ page }) => {
        await page.keyboard.press('3');
        expect((await getVideo(page)).time).toBe(MEDIA_SECONDS * 0.3);
        await page.keyboard.press('9');
        expect((await getVideo(page)).time).toBe(MEDIA_SECONDS * 0.9);
        await page.keyboard.press('0');
        expect((await getVideo(page)).time).toBe(0);
        await page.keyboard.press('End');
        expect((await getVideo(page)).time).toBe(MEDIA_SECONDS);
        await page.keyboard.press('Home');
        expect((await getVideo(page)).time).toBe(0);
    });

    test('the keypad\'s number keys jump too, and so do the top-row keys on a layout where they type symbols', async ({ page }) => {
        await page.keyboard.press('Numpad7');
        expect((await getVideo(page)).time).toBe(MEDIA_SECONDS * 0.7);

        // on a French AZERTY keyboard, the 3 key types " without Shift
        await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {
            code: 'Digit3',
            key: '"'
        })));
        expect((await getVideo(page)).time).toBe(MEDIA_SECONDS * 0.3);
    });

    test('M mutes and unmutes', async ({ page }) => {
        await page.keyboard.press('m');
        await expect.poll(async () => (await getVideo(page)).muted).toBe(true);
        await page.keyboard.press('m');
        await expect.poll(async () => (await getVideo(page)).muted).toBe(false);
    });

    test('Space plays and pauses', async ({ page }) => {
        await page.keyboard.press('Space');
        await expect.poll(async () => (await getVideo(page)).paused).toBe(false);
        await page.keyboard.press('Space');
        await expect.poll(async () => (await getVideo(page)).paused).toBe(true);
    });

    test('F enters and leaves fullscreen', async ({ page }) => {
        const getFullscreenId = () => page.evaluate(() => document.fullscreenElement?.id ?? null);
        await page.keyboard.press('f');
        await expect.poll(getFullscreenId).toBe('first');
        await page.keyboard.press('f');
        await expect.poll(getFullscreenId).toBe(null);
    });

    test('a toggle the site handles itself is not done a second time', async ({ page }) => {
        // the site's own player shortcuts, like YouTube's
        await page.evaluate(() => {
            const video = document.querySelector<HTMLVideoElement>('#first')!;
            window.addEventListener('keydown', (event) => {
                if (event.code == 'KeyM') video.muted = !video.muted;
                if (event.code == 'Space') video.play();
            });
        });
        await page.keyboard.press('m');
        await page.keyboard.press('Space');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getVideo(page)).toMatchObject({
            muted: true,
            paused: false
        });
    });

    test('keys with Ctrl, Alt, Shift or Meta are ignored', async ({ page }) => {
        for (const key of ['Control+d', 'Alt+d', 'Shift+D', 'Meta+d', 'Shift+Digit5']) await page.keyboard.press(key);
        expect((await getVideo(page)).time).toBe(0);
    });

    test('keys typed into a text field are ignored', async ({ page }) => {
        await page.focus('#text'); // focus without a click, which would deactivate the video anyway
        await page.keyboard.press('d');
        await page.focus('#editor');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(0);
        await expect(page.locator('#text')).toHaveValue('d');
    });

    test('seek, speed, volume, Home and End keys are kept from the site; the others reach it', async ({ page }) => {
        for (const key of ['d', 'a', 'e', 'q', 'r', 'w', 's', 'Home', 'End', '5', 'm', 'f', 'Space', 'n', 'c']) {
            await page.keyboard.press(key);
        }
        const site_codes = await page.evaluate(() => window.siteKeys.map(({ code }) => code));
        expect(site_codes).toEqual(['Digit5', 'KeyM', 'KeyF', 'Space', 'KeyN', 'KeyC']);
    });

    test('Space, Home and End do not scroll the page', async ({ page }) => {
        await page.keyboard.press('Space');
        await page.keyboard.press('End');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        const space = await page.evaluate(() => window.siteKeys.find(({ code }) => code == 'Space'));
        expect(space?.prevented).toBe(true);
    });

    test('N and C, which only Netflix has, change nothing', async ({ page }) => {
        const before = await getVideo(page);
        await page.keyboard.press('n');
        await page.keyboard.press('c');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getVideo(page)).toEqual(before);
    });
});
