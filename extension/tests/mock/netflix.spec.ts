// Netflix (entry/netflix.ts and netflix-api.ts) on a stand-in watch page whose fake player API records each call:
// turning on with the watch page's video, as on regular sites, off after leaving it, every shortcut, and the
// watched episode's or film's title and image in the status. Each test starts with the
// video clicked, which turns Player Assistant on. Default steps: 5 seconds, 0.25x and 10%.
import type { Page } from '@playwright/test';
import { test, expect, askStatus, getToolbarState, getVideo, leaveWatchPage, openNetflix, setVideo, waitForMedia, MEDIA_SECONDS, VIDEO_SITE } from '../fixtures.ts';

const VIDEO = 'video';

const getCalls = (page: Page) => page.evaluate(() => window.calls);

// replaces the stand-in's subtitle tracks, by language tag; the first one is shown
const setTextTracks = (page: Page, tags: string[]) => page.evaluate((tags) => {
    window.textTracks = tags.map((bcp47) => ({ bcp47 }));
    window.textTrack = window.textTracks[0];
}, tags);

// comes back to a watch page the way Netflix does: an in-app navigation that adds a player, which starts playing
// with `properties` such as `muted`; resolves once it plays
const watchAgain = (page: Page, properties: Partial<HTMLVideoElement> = {}) => page.evaluate((properties) => {
    history.pushState({}, '', '/watch/2');
    const video = document.createElement('video');
    video.src = '/media.wav';
    Object.assign(video, properties);
    document.body.append(video);
    return video.play();
}, properties);

test.beforeEach(async ({ page, background }) => {
    await openNetflix(page, background);
});

test('turns on on a watch page and off after leaving it', async ({ page, background }) => {
    expect(await getToolbarState(background, page)).toBe('on');
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
});

test('turns on again once the next watch page\'s video plays', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await watchAgain(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
});

test('turns on when Netflix starts the episode before adding its video to the page', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await page.evaluate(async () => {
        history.pushState({}, '', '/watch/2');
        const video = document.createElement('video');
        video.src = '/media.wav';
        await video.play();
        document.body.append(video);
    });
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
});

test('turns on when the next watch page\'s video plays muted', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await watchAgain(page, { muted: true });
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
});

test('a click on a watch page\'s video that is not playing turns it on', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await page.evaluate(() => {
        history.pushState({}, '', '/watch/2');
        const video = document.createElement('video');
        video.src = '/media.wav';
        document.body.append(video);
    });
    await page.waitForTimeout(300);
    expect(await getToolbarState(background, page)).toBe('off');
    await page.locator(VIDEO).click();
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
});

test('a trailer playing on the browse page turns it on, but its keys run no player command', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await page.evaluate(() => {
        window.sessionIds = ['preview-1']; // no episode is watched
        const video = document.createElement('video');
        video.src = '/media.wav';
        document.body.append(video);
        return video.play();
    });
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
    await page.keyboard.press('d');
    await page.waitForTimeout(300);
    expect(await getCalls(page)).toEqual([]);
});

test('D and A seek through Netflix\'s player, never before the start', async ({ page }) => {
    await page.keyboard.press('d');
    await page.keyboard.press('a');
    await setVideo(page, { currentTime: 2 }, VIDEO);
    await page.keyboard.press('a');
    await expect.poll(() => getCalls(page)).toEqual([
        ['seek', 5000],
        ['seek', 0],
        ['seek', 0]
    ]);
});

test('W and S set the volume through Netflix\'s player', async ({ page }) => {
    await page.keyboard.press('s');
    await expect.poll(() => getCalls(page)).toEqual([['setVolume', 0.9]]);
    await page.keyboard.press('w');
    await expect.poll(() => getCalls(page)).toEqual([
        ['setVolume', 0.9],
        ['setVolume', 1]
    ]);
});

test('keys typed into Netflix\'s search box are left to it', async ({ page }) => {
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<input id="search">'));
    await page.focus('#search');
    await page.keyboard.type('sad 1');
    await expect(page.locator('#search')).toHaveValue('sad 1');
    await page.waitForTimeout(300);
    expect(await getCalls(page)).toEqual([]);
});

// Netflix removes its button once clicked
for (const button of [
    '<button data-uia="player-skip-intro" onclick="calls.push([\'skip\']); this.remove()">Skip Intro</button>',
    '<button data-uia="player-skip-recap" onclick="calls.push([\'skip\']); this.remove()">Skip Recap</button>',
    '<button class="watch-video--skip-content-button" onclick="calls.push([\'skip\']); this.remove()">Skip Intro</button>'
]) {
    const name = button.match(/(?:data-uia|class)="([^"]+)"/)![1];
    test(`S clicks the ${name} button and leaves the volume, then lowers it once the button is gone`, async ({ page }) => {
        await page.evaluate((button) => document.body.insertAdjacentHTML('beforeend', button), button);
        await page.keyboard.press('s');
        await page.waitForTimeout(300);
        expect(await getCalls(page)).toEqual([['skip']]);

        await page.keyboard.press('s');
        await expect.poll(() => getCalls(page)).toEqual([
            ['skip'],
            ['setVolume', 0.9]
        ]);
        expect(await page.evaluate(() => window.netflixKeys)).toEqual([]);
    });
}

test('S lowers the volume while the end of an episode offers its credits and the next one', async ({ page }) => {
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', `
        <button data-uia="watch-credits-seamless-button" onclick="calls.push(['watchCredits'])">Watch Credits</button>
        <button data-uia="next-episode-seamless-button" onclick="calls.push(['seamlessNextEpisode'])">Next Episode</button>
    `));
    await page.keyboard.press('s');
    await expect.poll(() => getCalls(page)).toEqual([['setVolume', 0.9]]);
});

test('a key Netflix would stop from its first script on still runs its shortcut', async ({ page }) => {
    await page.evaluate(() => { window.stopKeys = true; });
    await page.keyboard.press('d');
    await expect.poll(() => getCalls(page)).toEqual([['seek', 5000]]);
});

test('E, Q and R change the video\'s speed', async ({ page }) => {
    await page.keyboard.press('e');
    expect((await getVideo(page, VIDEO)).speed).toBe(1.25);
    await page.keyboard.press('q');
    await page.keyboard.press('q');
    expect((await getVideo(page, VIDEO)).speed).toBe(0.75);
    await page.keyboard.press('r');
    expect((await getVideo(page, VIDEO)).speed).toBe(1);
    expect(await getCalls(page)).toEqual([]);
});

test('number keys, Home and End seek through Netflix\'s player', async ({ page }) => {
    await page.keyboard.press('5');
    await page.keyboard.press('Home');
    await page.keyboard.press('End');
    await expect.poll(() => getCalls(page)).toEqual([
        ['seek', MEDIA_SECONDS * 0.5 * 1000],
        ['seek', 0],
        ['seek', MEDIA_SECONDS * 1000]
    ]);
});

test('C switches the captions between Traditional Chinese and English', async ({ page }) => {
    await page.keyboard.press('c');
    await expect.poll(() => getCalls(page)).toEqual([['setTextTrack', 'zh-Hant']]);
    await page.keyboard.press('c');
    await expect.poll(() => getCalls(page)).toEqual([
        ['setTextTrack', 'zh-Hant'],
        ['setTextTrack', 'en']
    ]);
});

test('C finds Traditional Chinese tagged with a region, and goes back to English', async ({ page }) => {
    for (const tag of ['zh-TW', 'zh-HK', 'zh-Hant-TW', 'zh-Hant-HK']) {
        await setTextTracks(page, ['en', tag]);
        await page.evaluate(() => { window.calls = []; });
        await page.keyboard.press('c');
        await page.keyboard.press('c');
        await expect.poll(() => getCalls(page), tag).toEqual([
            ['setTextTrack', tag],
            ['setTextTrack', 'en']
        ]);
    }
});

test('C skips Simplified Chinese and Cantonese', async ({ page }) => {
    await setTextTracks(page, ['en', 'zh-CN', 'zh', 'zh-Hans', 'yue', 'zh-HK']);
    await page.keyboard.press('c');
    await expect.poll(() => getCalls(page)).toEqual([['setTextTrack', 'zh-HK']]);
});

test('C uses the first of several Traditional Chinese tracks, and never switches between them', async ({ page }) => {
    await setTextTracks(page, ['en', 'zh-Hant-TW', 'zh-Hant-HK']);
    await page.keyboard.press('c');
    await page.keyboard.press('c');
    await expect.poll(() => getCalls(page)).toEqual([
        ['setTextTrack', 'zh-Hant-TW'],
        ['setTextTrack', 'en']
    ]);
});

test('C passes over a track whose tag cannot be read', async ({ page }) => {
    await setTextTracks(page, ['en', 'zh_TW', 'zh-TW']);
    await page.keyboard.press('c');
    await expect.poll(() => getCalls(page)).toEqual([['setTextTrack', 'zh-TW']]);
});

test('N clicks the next-episode button, also the one shown at the end of an episode', async ({ page, background }) => {
    await page.keyboard.press('n');
    expect(await getCalls(page)).toEqual([['nextEpisode']]);
    await page.waitForTimeout(600);
    expect(await getToolbarState(background, page)).toBe('on'); // a click the page makes is not a click outside

    await page.evaluate(() => {
        document.querySelector('[data-uia="control-next"]')!.remove();
        document.body.insertAdjacentHTML('beforeend',
            '<button data-uia="next-episode-seamless-button" onclick="calls.push([\'seamlessNextEpisode\'])">Next</button>');
    });
    await page.keyboard.press('n');
    expect(await getCalls(page)).toEqual([['nextEpisode'], ['seamlessNextEpisode']]);
});

test('F, M and Space are left to Netflix', async ({ page }) => {
    const before = await getVideo(page, VIDEO);
    for (const key of ['f', 'm', 'Space']) await page.keyboard.press(key);
    await page.waitForTimeout(600);
    expect(await getVideo(page, VIDEO)).toEqual(before);
    expect(await getCalls(page)).toEqual([]);
    expect(await page.evaluate(() => document.fullscreenElement)).toBe(null);
});

test('Netflix keys and assistant keys are kept from Netflix; standard keys and Netflix\'s own reach it', async ({ page }) => {
    for (const key of ['d', 'a', 'e', 'q', 'r', 'w', 's', 'n', 'c', 'Home', 'End', '5', 'm', 'f', 'Space', 'ArrowRight']) {
        await page.keyboard.press(key);
    }
    expect(await page.evaluate(() => window.netflixKeys)).toEqual(['KeyM', 'KeyF', 'Space', 'ArrowRight']);
    expect(await page.evaluate(() => window.netflixKeypresses)).toEqual(['KeyM', 'KeyF']);
});

test('Space, Home and End do not scroll the page', async ({ page }) => {
    await page.evaluate(() => {
        document.body.style.height = '5000px';
        window.scrollTo(0, 100);
    });
    for (const key of ['Space', 'Home', 'End']) {
        await page.keyboard.press(key);
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => window.scrollY), key).toBe(100);
    }
});

test('keys with a modifier are ignored', async ({ page }) => {
    for (const key of ['Control+d', 'Alt+d', 'Shift+D', 'Meta+d']) await page.keyboard.press(key);
    await page.waitForTimeout(300);
    expect(await getCalls(page)).toEqual([]);
});

test('shortcuts stop after leaving the watch page', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await page.keyboard.press('d');
    await page.waitForTimeout(300);
    expect(await getCalls(page)).toEqual([]);
});

test('shortcuts work once again after coming back to a watch page', async ({ page, background }) => {
    await leaveWatchPage(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');

    await watchAgain(page);
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
    await page.evaluate(() => {
        const video = document.querySelector('video')!;
        video.pause();
        video.currentTime = 20;
    });

    await page.keyboard.press('d');
    await expect.poll(() => getCalls(page)).toEqual([['seek', 25000]]);
    await page.waitForTimeout(300);
    expect(await getCalls(page)).toEqual([['seek', 25000]]); // and only once
});

test('shortcuts follow the new video once it plays, when Netflix replaces it for the next episode', async ({ page, background }) => {
    await page.evaluate(() => {
        const video = document.createElement('video');
        video.src = '/media.wav';
        document.querySelector('video')!.replaceWith(video);
        return video.play();
    });
    await page.waitForTimeout(600); // the old video's off, then the new one's on
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
    await page.evaluate(() => {
        const video = document.querySelector('video')!;
        video.pause();
        video.currentTime = 20;
    });
    await page.keyboard.press('d');
    await expect.poll(() => getCalls(page)).toEqual([['seek', 25000]]);
});

test.describe('video details', () => {
    const NETFLIX = 'https://www.netflix.com';

    test.beforeEach(async ({ page }) => {
        await page.evaluate(() => document.querySelector('video')!.play());
    });

    test('the status names the watched episode, with its still', async ({ page, background }) => {
        await expect.poll(async () => (await askStatus(background, page))?.details).toEqual({
            site: 'netflix.com',
            title: 'Episode one',
            cover: {
                src: NETFLIX + '/still-1.jpg',
                kind: 'thumbnail'
            }
        });
    });

    test('the status follows the next episode, which plays in the same video', async ({ page, background }) => {
        await expect.poll(async () => (await askStatus(background, page))?.details.title).toBe('Episode one');
        await page.evaluate(() => window.movieId = 80000002);
        await expect.poll(async () => (await askStatus(background, page))?.details).toMatchObject({
            title: 'Episode two',
            cover: { src: NETFLIX + '/still-2.jpg' }
        });
    });

    test('a film is named by its title, with its artwork', async ({ page, background }) => {
        await page.evaluate(() => window.movieId = 70000001);
        await expect.poll(async () => (await askStatus(background, page))?.details).toMatchObject({
            title: 'Film title',
            cover: { src: NETFLIX + '/film.jpg' }
        });
    });

    test('until Netflix has loaded the episode, the page is named as on other sites, then the episode', async ({ page, background }) => {
        await page.evaluate(() => window.movieId = 80000003);
        await page.waitForTimeout(600);
        expect((await askStatus(background, page))?.details).toMatchObject({
            title: 'Netflix watch page stand-in',
            cover: { kind: 'site-icon' }
        });

        await page.evaluate(() => window.videoMetadata[80000003] = {
            _video: {
                _video: {
                    title: 'Show title',
                    seasons: [{
                        episodes: [{
                            id: 80000003,
                            title: 'Episode three',
                            stills: [{ url: '/still-3.jpg', w: 1920, h: 1080 }]
                        }]
                    }]
                }
            }
        });
        await expect.poll(async () => (await askStatus(background, page))?.details).toMatchObject({
            title: 'Episode three',
            cover: { src: NETFLIX + '/still-3.jpg' }
        });
    });
});

test('the keys control another site\'s video in an iframe on the page while it is on', async ({ page, background }) => {
    await page.route('https://other.test/**', (route) => route.fulfill({
        contentType: 'text/html',
        body: `<!DOCTYPE html><style>body { margin: 0; }</style><video src="${VIDEO_SITE}/media.wav" style="display: block; width: 320px; height: 180px;"></video>`
    }));
    await page.evaluate(() => {
        const iframe = document.createElement('iframe');
        iframe.src = 'https://other.test/';
        iframe.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 320px; height: 180px; border: 0; z-index: 9;';
        document.body.append(iframe);
    });
    const video = page.frameLocator('iframe').locator('video');
    await expect(video).toBeVisible();
    await waitForMedia(page.frames()[1]);
    await video.click();
    await page.waitForTimeout(300);

    const calls = await getCalls(page);
    await page.evaluate(() => window.focus());
    await page.keyboard.press('d');
    await expect.poll(() => video.evaluate((video: HTMLVideoElement) => video.currentTime)).toBe(5);
    expect(await getCalls(page)).toEqual(calls);
    expect(await getToolbarState(background, page)).toBe('on');
});
