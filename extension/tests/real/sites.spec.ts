// Real sites (generic.ts): the same checks on players the tests did not write. Each site covers a case the
// stand-in pages can only imitate:
//   YouTube     its own player, which handles Space, M and F itself, and starts the video by itself
//   MDN         a plain <video> with the browser's controls, in an iframe from another site
//   w3schools   a plain <video> with the browser's controls, on the page itself
//   Archive.org a <video> inside a web component's shadow root
// A site that cannot be reached, or asks to confirm the visitor is human, skips its tests instead of failing.
// YouTube is skipped on CI, whose cloud servers it treats as bots; it runs locally.
// Default steps: 5 seconds, 0.25x and 10%.
import { test, expect, activate, getToolbarState, getVideoState, setSettings, type Position } from '../fixtures.ts';
import type { Locator, Page, Worker } from '@playwright/test';

// the toggles run this long after the key unless the site handled it (STANDARD_KEY_DELAY), plus a margin for
// a real site
const TOGGLE_WAIT = 1000;

interface RealSite {
    name: string;
    url: string;
    findVideo: (page: Page) => Promise<Locator>; // the video to test, once the page shows it
    clickAt?: Position; // where to click the video, away from anything the site draws over it; the centre if unset
    skipOnCi?: boolean; // the site treats cloud servers such as GitHub's as bots
    playsByItself?: boolean; // the video plays, which turns Player Assistant on, before any click of the user
    leaveVideo?: (page: Page) => Promise<void>; // goes to a page of the site without the video, without a page load
}

// YouTube may ask to confirm the visitor is human, as it does for cloud servers such as GitHub's: with a "not a
// bot" prompt on the watch page, or with Google's "unusual traffic" page in its place. Either skips the test.
const HUMAN_CHECK_SKIPPED = 'YouTube asked to confirm this is not a bot';
const findHumanCheck = (page: Page) => page.getByText(/not a bot|unusual traffic/i).first();

// waits until `video` plays the film rather than an ad, which plays in the same <video>, skipping the ad once
// YouTube offers to; the film runs over 10 minutes
const waitForYouTubeFilm = async (page: Page, video: Locator) => {
    const bot_check = findHumanCheck(page);
    const skip_button = page.locator('.ytp-skip-ad-button, .ytp-ad-skip-button-modern');
    await expect(async () => {
        if (await bot_check.isVisible()) return;
        if (await skip_button.isVisible()) await skip_button.click();
        await expect(page.locator('#movie_player')).not.toHaveClass(/ad-showing/, { timeout: 1000 });
        expect(await video.evaluate((video: HTMLVideoElement) => video.duration)).toBeGreaterThan(600);
    }).toPass({ timeout: 60_000 });
    test.skip(await bot_check.isVisible(), HUMAN_CHECK_SKIPPED);
};

const SITES: RealSite[] = [
    {
        name: 'YouTube',
        url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', // Big Buck Bunny, from the Blender Foundation
        skipOnCi: true,
        playsByItself: true,
        leaveVideo: (page) => page.locator('ytd-topbar-logo-renderer a').first().click(), // the home page
        findVideo: async (page) => {
            const video = page.locator('#movie_player video');
            const human_check = findHumanCheck(page);
            await expect(video.or(human_check).first()).toBeAttached({ timeout: 30_000 });
            test.skip(await human_check.isVisible(), HUMAN_CHECK_SKIPPED);
            await waitForYouTubeFilm(page, video);
            return video;
        }
    },
    {
        name: 'MDN',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video',
        findVideo: async (page) => {
            // the first example's output, a frame MDN adds once the page has loaded
            const findFrame = () => page.frames().find((frame) => frame.url().includes('.mdnplay.dev/run'));
            await expect.poll(() => findFrame() !== undefined, { timeout: 30_000 }).toBe(true);
            const video = findFrame()!.locator('video');
            await video.scrollIntoViewIfNeeded();
            return video;
        },
        clickAt: {
            x: 20,
            y: 20
        }
    },
    {
        name: 'w3schools',
        url: 'https://www.w3schools.com/html/html5_video.asp',
        findVideo: async (page) => {
            const video = page.locator('#video1');
            await video.scrollIntoViewIfNeeded();
            return video;
        },
        clickAt: {
            x: 20,
            y: 20
        }
    },
    {
        name: 'Archive.org',
        url: 'https://archive.org/details/BigBuckBunny_124',
        playsByItself: true, // once findVideo has it play
        findVideo: async (page) => {
            const video = page.locator('play-av video');
            // the film loads once played; a script makes this click, so it is the playing that turns Player Assistant on
            const play_button = page.locator('play-av .jw-display-icon-display .jw-icon-display');
            await expect(async () => {
                await play_button.evaluate((button: HTMLElement) => button.click());
                await expect.poll(() => video.evaluate((video: HTMLVideoElement) => video.readyState), { timeout: 5000 }).toBeGreaterThanOrEqual(1);
            }).toPass({ timeout: 30_000 });
            return video;
        }
    }
];

// the site's video, once it knows its duration
const openSite = async (page: Page, site: RealSite) => {
    const response = await page.goto(site.url, { waitUntil: 'domcontentloaded' }).catch((error: Error) => error);
    test.skip(response instanceof Error, `${site.name} could not be reached`);

    const video = await site.findVideo(page);
    await expect.poll(() => video.evaluate((video: HTMLVideoElement) => video.readyState)).toBeGreaterThanOrEqual(1);
    return video;
};

// paused at the start, at normal speed and full volume, so every site starts the same
const resetVideo = (video: Locator) => video.evaluate((video: HTMLVideoElement) => {
    video.pause();
    video.currentTime = 0;
    video.playbackRate = 1;
    video.volume = 1;
    video.muted = false;
});

// clicks the video until Player Assistant is on, then waits for the site's own click handling, which YouTube
// delays to tell a click from a double-click
const activateAndSettle = async (page: Page, background: Worker, video: Locator, site: RealSite) => {
    await activate(page, background, video, site.clickAt);
    await page.waitForTimeout(TOGGLE_WAIT);
};

const pressAndWait = async (page: Page, key: string) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(TOGGLE_WAIT);
};

for (const site of SITES) {
    test.describe(site.name, () => {
        test.skip(Boolean(process.env.CI) && site.skipOnCi === true, `${site.name} treats CI's cloud servers as bots`);

        test('a click turns Player Assistant on and the keys change the video', async ({ page, background }) => {
            const video = await openSite(page, site);
            if (!site.playsByItself) expect(await getToolbarState(background, page)).toBe('off');
            await activateAndSettle(page, background, video, site);
            await resetVideo(video);
            const getState = () => getVideoState(video);

            await test.step('D and A seek 5 seconds', async () => {
                await page.keyboard.press('d');
                await expect.poll(async () => (await getState()).time).toBeCloseTo(5, 1);
                await page.keyboard.press('a');
                await expect.poll(async () => (await getState()).time).toBeCloseTo(0, 1);
            });

            await test.step('the keys draw no focus ring around the video', async () => {
                expect(await video.evaluate((video) => getComputedStyle(video).outlineStyle)).toBe('none');
            });

            await test.step('E and R change the speed', async () => {
                await page.keyboard.press('e');
                await expect.poll(async () => (await getState()).speed).toBe(1.25);
                await page.keyboard.press('r');
                await expect.poll(async () => (await getState()).speed).toBe(1);
            });

            await test.step('S and W change the volume', async () => {
                await page.keyboard.press('s');
                await expect.poll(async () => (await getState()).volume).toBe(90);
                await page.keyboard.press('w');
                await expect.poll(async () => (await getState()).volume).toBe(100);
            });

            await test.step('5 jumps to the middle', async () => {
                const duration = await video.evaluate((video: HTMLVideoElement) => video.duration);
                await page.keyboard.press('5');
                await expect.poll(async () => (await getState()).time).toBeCloseTo(duration / 2, 0);
            });
        });

        if (site.playsByItself) {
            test('the video playing turns Player Assistant on without a click', async ({ page, background }) => {
                const video = await openSite(page, site);
                await expect.poll(() => getToolbarState(background, page)).toBe('on');

                await resetVideo(video); // paused, which keeps it on
                await page.keyboard.press('d');
                await expect.poll(async () => (await getVideoState(video)).time).toBeCloseTo(5, 1);
            });
        }

        if (site.leaveVideo) {
            test('leaving the video\'s page turns Player Assistant off', async ({ page, background }) => {
                // a preview playing on the page it goes to would turn it on again
                await setSettings(background, { activation: { turn_on_when: { video_playing: 'off' } } });
                const video = await openSite(page, site);
                await activateAndSettle(page, background, video, site);
                await site.leaveVideo!(page);
                await expect.poll(() => getToolbarState(background, page)).toBe('off');
            });
        }

        test('Space, M and F toggle once', async ({ page, background }) => {
            const video = await openSite(page, site);
            await activateAndSettle(page, background, video, site);
            await resetVideo(video);
            const getState = () => getVideoState(video);
            const isFullscreen = () => page.evaluate(() => document.fullscreenElement !== null);

            await test.step('Space plays and pauses', async () => {
                await pressAndWait(page, 'Space');
                expect((await getState()).paused).toBe(false);
                await pressAndWait(page, 'Space');
                expect((await getState()).paused).toBe(true);
            });

            await test.step('M mutes and unmutes', async () => {
                await pressAndWait(page, 'm');
                expect((await getState()).muted).toBe(true);
                await pressAndWait(page, 'm');
                expect((await getState()).muted).toBe(false);
            });

            await test.step('F enters and leaves fullscreen', async (step) => {
                const allowed = await video.evaluate(() => document.fullscreenEnabled);
                step.skip(!allowed, `${site.name} does not allow fullscreen for this video`);
                await pressAndWait(page, 'f');
                expect(await isFullscreen()).toBe(true);
                await pressAndWait(page, 'f');
                expect(await isFullscreen()).toBe(false);
            });
        });
    });
}
