// Shared setup for the end-to-end tests: a Chromium with the built extension loaded, the stand-in sites of
// mock/ served from mock/pages/, and helpers that read what the extension did. The tests in real/ visit real
// sites, which these routes leave alone.
//   video.test        a regular site; any .html path not in mock/pages/ serves video.html
//   www.netflix.com   a stand-in watch page with a fake player API (netflix-watch.html)
import { test as base, expect, chromium, type BrowserContext, type Frame, type Locator, type Page, type Route, type Worker } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Status } from '../src/shared/messages.ts';
import { DEFAULT_SETTINGS, fillIn, type Settings, type Stored } from '../src/shared/settings.ts';

export const DIST = path.join(__dirname, '..', 'dist');
const PAGES = path.join(__dirname, 'mock', 'pages');

export const VIDEO_SITE = 'https://video.test';
export const NETFLIX_WATCH_PAGE = 'https://www.netflix.com/watch/80000001';
export const MEDIA_SECONDS = 60;

// variables the test pages keep, read with page.evaluate
declare global {
    interface Window {
        siteKeys: { code: string; prevented: boolean }[];
        siteKeypresses: string[];
        stopKeys: boolean;
        calls: [string, ...unknown[]][];
        netflixKeys: string[];
        netflixKeypresses: string[];
        textTracks: { bcp47: string }[];
        sessionIds: string[];
        movieId: number;
        videoMetadata: Record<number, unknown>;
        textTrack: { bcp47: string };
        copied: string[];
    }
}


// ==== Test sites ====

// silent 8-bit mono PCM; a <video> plays it like a video without a picture
const silentWav = (seconds: number) => {
    const rate = 8000;
    const size = rate * seconds;
    const wav = Buffer.alloc(44 + size, 128); // 128 is silence in 8-bit PCM
    wav.write('RIFF', 0);
    wav.writeUInt32LE(36 + size, 4);
    wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); // PCM
    wav.writeUInt16LE(1, 22); // mono
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate, 28); // bytes per second
    wav.writeUInt16LE(1, 32); // bytes per sample
    wav.writeUInt16LE(8, 34); // bits per sample
    wav.write('data', 36);
    wav.writeUInt32LE(size, 40);
    return wav;
};

const MEDIA = silentWav(MEDIA_SECONDS);

// answers byte ranges like a real server, so the video can seek
const fulfillMedia = (route: Route) => {
    const range = route.request().headers()['range']?.match(/^bytes=(\d+)-(\d*)$/);
    if (!range) {
        return route.fulfill({
            headers: {
                'Content-Type': 'audio/wav',
                'Accept-Ranges': 'bytes'
            },
            body: MEDIA
        });
    }

    const start = Number(range[1]);
    const end = range[2] ? Number(range[2]) : MEDIA.length - 1;
    return route.fulfill({
        status: 206,
        headers: {
            'Content-Type': 'audio/wav',
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${MEDIA.length}`
        },
        body: MEDIA.subarray(start, end + 1)
    });
};

const fulfillPage = async (route: Route, file: string) => route.fulfill({
    contentType: 'text/html',
    body: await readFile(path.join(PAGES, file))
});

const serveVideoSite = (route: Route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname == '/media.wav') return fulfillMedia(route);

    const file = path.basename(pathname);
    return fulfillPage(route, existsSync(path.join(PAGES, file)) ? file : 'video.html');
};

const serveNetflix = (route: Route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname == '/media.wav') return fulfillMedia(route);
    if (pathname.startsWith('/watch/')) return fulfillPage(route, 'netflix-watch.html');
    return route.fulfill({
        contentType: 'text/html',
        body: '<!DOCTYPE html><title>Netflix</title><p>Not a watch page'
    });
};


// ==== Fixtures ====

export const test = base.extend<{
    keepsPages: boolean;
    context: BrowserContext;
    background: Worker; // the extension's service worker
    extensionId: string;
}>({
    // whether the browser keeps a page it leaves and shows it again on going back, as Chrome does (its back/forward
    // cache); Playwright turns this off
    keepsPages: [false, { option: true }],
    // a fresh browser, and so fresh storage, for every test
    context: async ({ keepsPages }, use) => {
        const context = await chromium.launchPersistentContext('', {
            channel: 'chromium', // the full Chromium, which runs extensions also when headless
            ignoreDefaultArgs: keepsPages ? ['--disable-back-forward-cache'] : [],
            args: [
                `--disable-extensions-except=${DIST}`,
                `--load-extension=${DIST}`,
                '--autoplay-policy=no-user-gesture-required'
            ]
        });
        await context.route(`${VIDEO_SITE}/**`, serveVideoSite);
        await context.route('https://www.netflix.com/**', serveNetflix);
        await use(context);
        await context.close();
    },
    background: async ({ context }, use) => {
        const background = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
        await recordToolbarIcons(background);
        await use(background);
    },
    extensionId: async ({ background }, use) => {
        await use(new URL(background.url()).host);
    }
});

export { expect };


// ==== Pages ====

// a point within an element, from its top-left corner
export interface Position {
    x: number;
    y: number;
}

export const waitForMedia = (target: Page | Frame) => target.waitForFunction(() => {
    return Array.from(document.querySelectorAll('video')).every((video) => video.readyState >= 1);
});

// a page of the regular test site, once its videos know their duration
export const openVideoPage = async (page: Page, pathname = '/video.html') => {
    await page.goto(VIDEO_SITE + pathname);
    for (const frame of page.frames()) await waitForMedia(frame);
};

// the Netflix stand-in, once a click on its video has turned Player Assistant on; the video stays paused
export const openNetflix = async (page: Page, background: Worker) => {
    await page.goto(NETFLIX_WATCH_PAGE);
    await waitForMedia(page);
    await activate(page, background, page.locator('video'));
};

// leaves the watch page the way Netflix does: an in-app navigation that removes the player
export const leaveWatchPage = (page: Page) => page.evaluate(() => {
    history.pushState({}, '', '/browse');
    document.querySelector('video')?.remove();
});

// clicks `video`, at `position` if given, until the background worker reports Player Assistant on for the tab:
// the content script may still be loading when the page is ready. Each click waits for the report, which comes
// a moment later, before clicking again, since a real site may play or pause on every click.
export const activate = async (page: Page, background: Worker, video = page.locator('#first'), position?: Position) => {
    await expect(async () => {
        await video.click({ position });
        await expect.poll(() => getToolbarState(background, page), { timeout: 1000 }).toBe('on');
    }).toPass();
};

// the extension popup, in a background tab next to `page` so that the popup's "active tab" is still `page`, once
// its script has run
export const openPopup = async (context: BrowserContext, background: Worker, extensionId: string, page: Page) => {
    const popup_url = `chrome-extension://${extensionId}/popup/popup.html`;
    const opened = context.waitForEvent('page', (opened_page) => opened_page.url() == popup_url);
    await page.bringToFront(); // the extension has no tabs permission to find a tab by its URL
    await background.evaluate(async (popup_url) => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        await chrome.tabs.create({ url: popup_url, windowId: tab.windowId, active: false });
    }, popup_url);
    const popup = await opened;
    await expect(popup.locator('#version')).not.toBeEmpty();
    return popup;
};


// ==== State ====

export interface VideoState {
    time: number; // seconds
    speed: number;
    volume: number; // whole percent
    muted: boolean;
    paused: boolean;
}

export const getVideoState = (video: Locator): Promise<VideoState> => {
    return video.evaluate((video: HTMLVideoElement) => ({
        time: video.currentTime,
        speed: video.playbackRate,
        volume: Math.round(video.volume * 100),
        muted: video.muted,
        paused: video.paused
    }));
};

export const getVideo = (target: Page | Frame, selector = '#first') => getVideoState(target.locator(selector));

// sets the video's own properties: currentTime in seconds, volume 0-1
export const setVideoProperties = (video: Locator, properties: Partial<HTMLVideoElement>) => {
    return video.evaluate((video, properties) => {
        Object.assign(video, properties);
    }, properties);
};

export const setVideo = (target: Page | Frame, properties: Partial<HTMLVideoElement>, selector = '#first') => {
    return setVideoProperties(target.locator(selector), properties);
};

// starts the video with its own properties set first, such as `muted`, and waits for its first timeupdate while
// playing, which is when the content script sees it playing
export const playVideo = (target: Page | Frame, properties: Partial<HTMLVideoElement> = {}, selector = '#first') => {
    return target.locator(selector).evaluate((video: HTMLVideoElement, properties) => new Promise<void>((resolve) => {
        const onTimeupdate = () => {
            if (video.paused) return;
            video.removeEventListener('timeupdate', onTimeupdate);
            resolve();
        };
        video.addEventListener('timeupdate', onTimeupdate);
        Object.assign(video, properties);
        video.play();
    }), properties);
};

export const pauseVideo = (target: Page | Frame, selector = '#first') => {
    return target.locator(selector).evaluate((video: HTMLVideoElement) => video.pause());
};

// Chrome cannot read a tab's toolbar icon back, so the worker's setIcon is wrapped, before any page opens, to
// also give the tab a title naming the icon. Chrome resets both when the tab loads another page.
const recordToolbarIcons = (background: Worker) => background.evaluate(() => {
    const setIcon = chrome.action.setIcon.bind(chrome.action);
    chrome.action.setIcon = ((details: chrome.action.TabIconDetails) => {
        const on = JSON.stringify(details.path).includes('action-on');
        if (details.tabId != null) chrome.action.setTitle({
            title: on ? 'on' : 'off',
            tabId: details.tabId
        });
        return setIcon(details);
    }) as typeof chrome.action.setIcon;
});

// whether the tab shows the on icon, which the background worker sets from the content scripts' reports
export const getToolbarState = async (background: Worker, page: Page) => {
    await page.bringToFront(); // the extension has no tabs permission to find a tab by its URL
    return background.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        return (await chrome.action.getTitle({ tabId: tab.id })) == 'on' ? 'on' : 'off';
    });
};

export const getStorage = (background: Worker) => background.evaluate(() => chrome.storage.sync.get());

// stores the settings, with those stored already that `changed` does not have; no defaults are added
export const setSettings = async (background: Worker, changed: Stored<Settings>) => {
    const { settings = {} } = await getStorage(background) as { settings?: Stored<Settings> };
    await background.evaluate((settings) => chrome.storage.sync.set({ settings }), fillIn(settings, changed));
};

// all that is in storage once the popup has saved: the settings, with the defaults for those not given
export const saved = (settings: Stored<Settings>) => ({ settings: fillIn(DEFAULT_SETTINGS, settings) });

// the answer to a status request sent to the page's tab, as the popup sends it, or null when no frame answers
export const askStatus = async (background: Worker, page: Page) => {
    await page.bringToFront(); // the extension has no tabs permission to find a tab by its URL
    return background.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        const status: Status | undefined = await chrome.tabs.sendMessage(tab.id!, { msg: 'get_status' }).catch(() => undefined);
        return status ?? null;
    });
};
