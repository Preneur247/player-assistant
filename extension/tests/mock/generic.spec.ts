// Regular sites (generic.ts): choosing the video by clicking it or by playing it, and letting it go out of view, as
// the settings allow, one per tab, and every shortcut on it. Default steps: 5 seconds, 0.25x and 10%.
import type { Frame, Page, Worker } from '@playwright/test';
import { test, expect, activate, askStatus, getToolbarState, getVideo, getVideoState, openVideoPage, pauseVideo, playVideo, setSettings, setVideo, waitForMedia, MEDIA_SECONDS, VIDEO_SITE } from '../fixtures.ts';

// the toggles run this long after the key unless the site handled it (STANDARD_KEY_DELAY), plus a margin
const TOGGLE_WAIT = 600;

// "You click outside the video", off by default; called before the page opens
const turnOffOnClickOutside = (background: Worker) => setSettings(background, { activation: { turn_off_when: { click_outside_video: true } } });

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

    test('with the setting on, a click outside the video turns Player Assistant off, until the video is clicked again', async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(0);

        await activate(page, background);
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });

    test('with the setting on, a button pressed with the keyboard leaves the video on', async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page);
        await activate(page, background);
        await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<button id="button">button</button>'));
        await page.focus('#button');
        for (const key of ['Enter', 'Space']) await page.keyboard.press(key);
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
    });

    test('clicking another video moves the shortcuts to it', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#first')).time).toBe(0);
        expect((await getVideo(page, '#second')).time).toBe(5);
        expect(await page.locator('#first').evaluate((video) => video.style.outline)).toBe(''); // as the site had it
    });

    test('a video inside an iframe can be activated', async ({ page, background }) => {
        await openVideoPage(page, '/frame.html');
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, page.frameLocator('#frame').locator('#first'));
        await page.keyboard.press('d');
        expect((await getVideo(frame)).time).toBe(5);
    });
});

test('the controlled video shows no focus ring, in the page or in fullscreen, until it is turned off', async ({ page, background }) => {
    const video = page.locator('#first');
    const getOutline = () => video.evaluate((video) => getComputedStyle(video).outlineStyle);
    const isFocusVisible = () => video.evaluate((video) => video.matches(':focus-visible'));
    await turnOffOnClickOutside(background);
    await openVideoPage(page);
    await setVideo(page, { controls: true });
    await page.addStyleTag({ content: 'video:focus-visible { outline: 2px solid green !important; }' });

    await activate(page, background);
    await page.keyboard.press('d');
    expect(await isFocusVisible()).toBe(true);
    expect(await getOutline()).toBe('none');

    await page.keyboard.press('f');
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    expect(await isFocusVisible()).toBe(true);
    expect(await getOutline()).toBe('none');
    await page.keyboard.press('f');
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(false);

    await page.click('#outside');
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
    await video.focus();
    await page.keyboard.press('d');
    expect(await isFocusVisible()).toBe(true);
    expect(await getOutline()).toBe('solid');
});

test.describe('a video inside a shadow root', () => {
    test.beforeEach(async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page, '/shadow.html');
    });

    const CASES = [
        { name: 'a click on a component\'s video turns it on', clicked: '#controls', video: '#first' },
        { name: 'a click on the page\'s play button over a nested component\'s video turns it on', clicked: '#play_button', video: '#second' }
    ];
    for (const { name, clicked, video } of CASES) {
        test(`${name}, and a click outside turns it off`, async ({ page, background }) => {
            await activate(page, background, page.locator(clicked));
            await page.keyboard.press('d');
            expect((await getVideoState(page.locator(video))).time).toBe(5);

            await page.click('#outside');
            await expect.poll(() => getToolbarState(background, page)).toBe('off');
        });
    }
});

// Pages with the video and what the user clicks in different frames
test.describe('a click in any frame', () => {
    const PAGE = 'https://page.test';
    const OTHER_SITE = 'https://other.test';
    const VIDEO_POINT = { x: 160, y: 90 };
    const COVER = 'position: absolute; left: 0; top: 0; width: 320px; height: 180px; border: 0';
    const VIDEO = `<video src="${VIDEO_SITE}/media.wav" style="display: block; width: 320px; height: 180px; background: black"></video>`;
    const HTML = '<!DOCTYPE html><meta charset="utf-8"><style>body { margin: 0 }</style>';

    const KEY_LISTENER = '<script>window.keys = []; window.addEventListener("keydown", (event) => keys.push([event.code, event.defaultPrevented]));</script>';

    // the pages shown in iframes
    const FRAMES: Record<string, string> = {
        '/player': VIDEO,
        '/ad': '<p>ad</p>',
        '/video-ad': VIDEO.replace('<video', '<video autoplay muted loop'),
        '/keys': KEY_LISTENER,
        '/form': '<input style="width: 320px; height: 180px">',
        '/nested-player': `<iframe src="${OTHER_SITE}/player" style="${COVER}"></iframe>`,
        '/nested-ad': `<iframe src="${OTHER_SITE}/ad" style="${COVER}"></iframe>`
    };
    const frame = (pathname: string, style = COVER) => `<iframe src="${OTHER_SITE}${pathname}" style="${style}"></iframe>`;
    const inShadowRoot = (html: string, mode = 'open') => `<div id="host"></div><script>
        document.querySelector('#host').attachShadow({ mode: '${mode}' }).innerHTML = ${JSON.stringify(html)};
    </script>`;

    const open = async (page: Page, body: string) => {
        await page.route(`${OTHER_SITE}/**`, (route) => route.fulfill({
            contentType: 'text/html',
            body: HTML + FRAMES[new URL(route.request().url()).pathname]
        }));
        await page.route(`${PAGE}/**`, (route) => route.fulfill({
            contentType: 'text/html',
            body: HTML + (FRAMES[new URL(route.request().url()).pathname] ?? body)
        }));
        await page.goto(PAGE);
        for (const frame of page.frames()) await waitForMedia(frame);
        await page.waitForTimeout(TOGGLE_WAIT); // give the content scripts time to load
    };

    // the times of the page's videos, in every frame
    const getTimes = async (page: Page) => {
        const videos = (await Promise.all(page.frames().map((frame) => frame.locator('video').all()))).flat();
        return Promise.all(videos.map(async (video) => (await getVideoState(video)).time));
    };

    const CASES = [
        { name: 'in an iframe', body: frame('/player') },
        { name: 'in an iframe of an iframe', body: frame('/nested-player') },
        { name: 'in an iframe inside a shadow root', body: inShadowRoot(frame('/player')) },
        { name: 'in a srcdoc iframe', body: `<iframe srcdoc="${(HTML + VIDEO).replaceAll('"', '&quot;')}" style="${COVER}"></iframe>` },
        { name: 'in a data: iframe', body: `<iframe src="data:text/html,${encodeURIComponent(HTML + VIDEO)}" style="${COVER}"></iframe>` },
        {
            name: 'in a blob: iframe',
            body: `<iframe style="${COVER}"></iframe><script>
                document.querySelector('iframe').src = URL.createObjectURL(new Blob([${JSON.stringify(HTML + VIDEO)}], { type: 'text/html' }));
            </script>`
        },
        { name: 'under an iframe', body: VIDEO + frame('/ad') },
        { name: 'under an iframe of an iframe', body: VIDEO + frame('/nested-ad') },
        { name: 'under an iframe, both inside a shadow root', body: inShadowRoot(VIDEO + frame('/ad')) },
        { name: 'in an iframe under an element', body: `${frame('/player')}<div style="${COVER}"></div>` },
        { name: 'in an iframe under an element, both inside a closed shadow root', body: inShadowRoot(`${frame('/player')}<div style="${COVER}"></div>`, 'closed') },
        { name: 'in an iframe under another iframe', body: frame('/player') + frame('/ad') },
        { name: 'in an iframe of an iframe under another iframe', body: frame('/nested-player') + frame('/nested-ad') }
    ];
    for (const { name, body } of CASES) {
        test(`turns on a video ${name}, and the shortcuts work at once`, async ({ page, background }) => {
            await open(page, body);
            await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.keyboard.press('d');
            expect(await getTimes(page)).toEqual([5]);
        });
    }

    test('finds the point in iframes with a border and padding that the page scales', async ({ page, background }) => {
        // twice as wide and 1.5 times as high, so the video ends at 660, 285; the ad is over that corner only
        const player = frame('/player', 'position: absolute; left: 0; top: 0; width: 320px; height: 180px; border: 4px solid; padding: 6px; transform: scale(2, 1.5); transform-origin: 0 0');
        const ad = frame('/ad', 'position: absolute; left: 600px; top: 240px; width: 200px; height: 200px; border: 0');
        await open(page, player + ad);

        await page.mouse.click(664, 289); // outside the video by 4 px
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');

        await page.mouse.click(656, 281); // inside it by 4 px
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('leaves the video off when the click is on an iframe beside it', async ({ page, background }) => {
        await open(page, VIDEO + frame('/ad', 'display: block; width: 320px; height: 180px; border: 0'));
        await page.mouse.click(160, 270);
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
    });

    test('leaves the focus in a text field over the video', async ({ page, background }) => {
        await open(page, VIDEO + frame('/form'));
        await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.keyboard.type('dad');
        await expect(page.frameLocator('iframe').locator('input')).toHaveValue('dad');
        expect(await getTimes(page)).toEqual([0]);
    });

    // the video on top, and something else 180 px down, in another frame than the video's
    const BESIDE = 'position: absolute; left: 0; top: 180px; width: 320px; height: 180px; border: 0';
    const OUTSIDE_POINT = { x: 160, y: 270 };
    const LAYOUTS = [
        { name: 'the page around the video\'s iframe', body: `${frame('/player')}<div style="${BESIDE}">text</div>` },
        { name: 'the page around an iframe of an iframe', body: `${frame('/nested-player')}<div style="${BESIDE}">text</div>` },
        { name: 'the page around an iframe inside a shadow root', body: `${inShadowRoot(frame('/player'))}<div style="${BESIDE}">text</div>` },
        { name: 'an iframe beside the video', body: VIDEO + frame('/ad', BESIDE) },
        { name: 'an iframe beside the video\'s iframe', body: frame('/player') + frame('/ad', BESIDE) },
        { name: 'an iframe of an iframe beside the video\'s', body: frame('/nested-player') + frame('/nested-ad', BESIDE) }
    ];
    const clickVideoThenOutside = async (page: Page, background: Worker) => {
        await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.mouse.click(OUTSIDE_POINT.x, OUTSIDE_POINT.y);
        await page.waitForTimeout(100); // the frames tell each other
    };
    for (const { name, body } of LAYOUTS) {
        test(`the shortcuts keep working after a click in ${name}`, async ({ page, background }) => {
            await open(page, body);
            await clickVideoThenOutside(page, background);
            await page.keyboard.press('d');
            await expect.poll(() => getTimes(page)).toEqual([5]);
            expect(await getToolbarState(background, page)).toBe('on');
        });

        test(`with the setting on, a click in ${name} turns the video off`, async ({ page, background }) => {
            await turnOffOnClickOutside(background);
            await open(page, body);
            await clickVideoThenOutside(page, background);
            await expect.poll(() => getToolbarState(background, page)).toBe('off');
            await page.keyboard.press('d');
            await page.waitForTimeout(100);
            expect(await getTimes(page)).toEqual([0]);
        });
    }

    const stopWorker = async (page: Page) => {
        const devtools = await page.context().newCDPSession(page);
        await devtools.send('ServiceWorker.enable');
        await devtools.send('ServiceWorker.stopAllWorkers');
        await page.waitForTimeout(500);
    };

    test.describe('with the video in an iframe and a click in the page around it', () => {
        const PLAYER = `<iframe src="${OTHER_SITE}/player" style="${COVER}" allowfullscreen></iframe>`;
        const getKeys = (page: Page) => page.evaluate('keys');

        test('every kind of shortcut works, kept from the page as in the video\'s own frame', async ({ page, background }) => {
            await open(page, `${KEY_LISTENER}${PLAYER}<div style="${BESIDE}">text</div>`);
            await clickVideoThenOutside(page, background);
            const video = page.frameLocator('iframe').locator('video');

            await page.keyboard.press('e');
            await page.keyboard.press('s');
            await page.keyboard.press('5');
            await expect.poll(() => getVideoState(video)).toMatchObject({ speed: 1.25, volume: 90, time: MEDIA_SECONDS / 2 });
            await page.keyboard.press('m');
            await expect.poll(async () => (await getVideoState(video)).muted).toBe(true);
            await page.keyboard.press('Space');
            await expect.poll(async () => (await getVideoState(video)).paused).toBe(false);
            expect(await getKeys(page)).toEqual([['KeyM', false], ['Space', true]]);
        });

        test('F takes the video to fullscreen and back, long after the last click', async ({ page, background }) => {
            const isFullscreen = () => page.evaluate(() => document.fullscreenElement !== null);
            await open(page, `${PLAYER}<div style="${BESIDE}">text</div>`);
            await clickVideoThenOutside(page, background);
            await page.waitForTimeout(6000); // Chrome counts a click as recent for 5 seconds
            await page.keyboard.press('f');
            await expect.poll(isFullscreen).toBe(true);
            await page.keyboard.press('f');
            await expect.poll(isFullscreen).toBe(false);
        });

        test('typing into the page\'s text field leaves the video alone', async ({ page, background }) => {
            await open(page, `${PLAYER}<input style="${BESIDE}">`);
            await clickVideoThenOutside(page, background);
            await page.keyboard.type('dad');
            await expect(page.locator('input')).toHaveValue('dad');
            expect(await getTimes(page)).toEqual([0]);
        });

        const LEAVING = [
            { name: 'is removed', leave: (iframe: HTMLIFrameElement) => iframe.remove() },
            { name: 'shows another page', leave: (iframe: HTMLIFrameElement) => { iframe.src = 'about:blank'; } },
            { name: 'is hidden', leave: (iframe: HTMLIFrameElement) => { iframe.style.display = 'none'; } }
        ];
        for (const { name, leave } of LEAVING) {
            test(`the page gets its keys back once the iframe ${name}`, async ({ page, background }) => {
                await open(page, `${KEY_LISTENER}${PLAYER}<div style="${BESIDE}">text</div>`);
                await clickVideoThenOutside(page, background);
                await page.locator('iframe').evaluate(leave);
                await expect.poll(() => getToolbarState(background, page)).toBe('off');
                await page.keyboard.press('d');
                expect(await getKeys(page)).toEqual([['KeyD', false]]);
            });
        }

        // Chrome drops the report of a frame that is gone before the worker is awake, so the page around it must notice.
        // The icon cannot be read once the worker restarted; it changes along with the keys.
        const PLACES = [
            { name: 'in the page', body: PLAYER },
            { name: 'inside a shadow root', body: inShadowRoot(PLAYER) }
        ];
        const LEAVING_ASLEEP = [
            ...LEAVING,
            {
                name: 'is hidden, then removed',
                leave: async (iframe: HTMLIFrameElement) => {
                    iframe.style.display = 'none';
                    await new Promise((resolve) => setTimeout(resolve, 1000));
                    iframe.remove();
                }
            }
        ];
        for (const { name: place, body } of PLACES) {
            for (const { name, leave } of LEAVING_ASLEEP) {
                test(`with the worker asleep, the page gets its keys back once the iframe ${place} ${name}`, async ({ page, background }) => {
                    await open(page, `${KEY_LISTENER}${body}<div style="${BESIDE}">text</div>`);
                    await clickVideoThenOutside(page, background);
                    await stopWorker(page);
                    await page.locator('iframe').evaluate(leave);
                    await page.waitForTimeout(500); // the worker wakes up and asks the frames
                    await page.keyboard.press('d');
                    expect(await getKeys(page)).toEqual([['KeyD', false]]);
                });
            }
        }

        test('with the worker asleep, the video stays on when another iframe is removed', async ({ page, background }) => {
            await open(page, `${KEY_LISTENER}${PLAYER}${frame('/ad', BESIDE)}<p style="position: absolute; top: 400px">text</p>`);
            await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.locator('p').click();
            await stopWorker(page);
            await page.locator('iframe').last().evaluate((iframe) => iframe.remove());
            await page.waitForTimeout(500);
            await page.keyboard.press('d');
            await expect.poll(() => getTimes(page)).toEqual([5]);
            expect(await getKeys(page)).toEqual([]);
        });

        test('a video that plays by itself gets the shortcuts, its iframe never clicked', async ({ page, background }) => {
            await open(page, `${KEY_LISTENER}${frame('/video-ad')}<div style="${BESIDE}">text</div>`);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.keyboard.press('e');
            await expect.poll(async () => (await getVideoState(page.frameLocator('iframe').locator('video'))).speed).toBe(1.25);
            expect(await getKeys(page)).toEqual([]);
        });

        test('with "With Sound", a muted video that plays by itself leaves the page its keys', async ({ page, background }) => {
            await setSettings(background, { activation: { turn_on_when: { video_playing: 'sound' } } });
            await open(page, `${KEY_LISTENER}${frame('/video-ad')}<div style="${BESIDE}">text</div>`);
            await page.keyboard.press('Space');
            await page.keyboard.press('d');
            expect(await getKeys(page)).toEqual([['Space', false], ['KeyD', false]]);
        });
    });

    for (const { place, style, point } of [
        { place: 'beside', style: BESIDE, point: OUTSIDE_POINT },
        { place: 'over', style: COVER, point: VIDEO_POINT }
    ]) {
        test(`the shortcuts work from an iframe added ${place} the video after it was turned on`, async ({ page, background }) => {
            await open(page, VIDEO);
            await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), frame('/ad', style));
            await page.waitForTimeout(TOGGLE_WAIT); // give its content script time to load
            await page.mouse.click(point.x, point.y);
            await page.waitForTimeout(100);
            await page.keyboard.press('d');
            await expect.poll(() => getTimes(page)).toEqual([5]);
        });
    }

    // the keyboard focus moves into the iframe without a click, as with Tab or when its page asks for it
    const focusIframe = async (page: Page) => {
        const iframe = page.frames().at(-1)!;
        await iframe.evaluate(() => window.focus());
        await expect.poll(() => iframe.evaluate(() => document.hasFocus())).toBe(true);
    };
    const LATE_IFRAMES = [
        { name: 'added', body: VIDEO, add: (html: string) => document.body.insertAdjacentHTML('beforeend', html) },
        { name: 'loaded again', body: VIDEO + frame('/ad', BESIDE), add: () => { document.querySelector('iframe')!.src += '?again'; } }
    ];
    for (const { name, body, add } of LATE_IFRAMES) {
        for (const asleep of [false, true]) {
            test(`the shortcuts work, without a click, in an iframe ${name} after the video was turned on${asleep ? ', with the worker asleep' : ''}`, async ({ page, background }) => {
                await open(page, body);
                await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
                await expect.poll(() => getToolbarState(background, page)).toBe('on');
                if (asleep) await stopWorker(page);
                await page.evaluate(add, frame('/ad', BESIDE));
                await page.waitForTimeout(TOGGLE_WAIT); // give its content script time to load
                await focusIframe(page);
                await page.keyboard.press('d');
                await expect.poll(() => getTimes(page)).toEqual([5]);
            });
        }
    }

    test('an iframe added after the video was turned off keeps its keys', async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await open(page, `${VIDEO}<p style="${BESIDE}">text</p>`);
        await clickVideoThenOutside(page, background);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), frame('/keys', BESIDE));
        await page.waitForTimeout(TOGGLE_WAIT); // give its content script time to load
        await focusIframe(page);
        await page.keyboard.press('d');
        expect(await page.frames().at(-1)!.evaluate('keys')).toEqual([['KeyD', false]]);
        expect(await getTimes(page)).toEqual([0]);
    });

    test('a button pressed with the keyboard, which clicks at the top-left corner, does not turn on the video there', async ({ page, background }) => {
        await open(page, `${VIDEO}<button>button</button>`);
        await page.focus('button');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
    });

    test('takes over from a video in another iframe, also under an iframe', async ({ page, background }) => {
        await open(page, frame('/player', BESIDE) + frame('/player') + frame('/ad'));
        await page.mouse.click(OUTSIDE_POINT.x, OUTSIDE_POINT.y);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
        await page.waitForTimeout(100);
        await page.keyboard.press('d');
        await expect.poll(() => getTimes(page)).toEqual([0, 5]);
        expect(await getToolbarState(background, page)).toBe('on');
    });

    test('is not passed on to the page\'s own scripts', async ({ page, background }) => {
        const listener = '<script>window.received = []; window.addEventListener("message", (event) => received.push(event.data), true);</script>';
        await open(page, listener + VIDEO + frame('/ad'));
        await page.mouse.click(VIDEO_POINT.x, VIDEO_POINT.y);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        expect(await page.evaluate('received')).toEqual([]);
    });
});

test.describe('auto activation', () => {
    test.beforeEach(async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page);
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
    });

    test('a video that starts playing turns on by itself, and keeps the shortcuts once paused', async ({ page, background }) => {
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await pauseVideo(page);
        const { time } = await getVideo(page);
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBeCloseTo(time + 5);
    });

    test('a video playing muted or at volume 0 turns on too', async ({ page, background }) => {
        await playVideo(page, { muted: true });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await playVideo(page, { volume: 0 }, '#second');
        await pauseVideo(page, '#second');
        const { time } = await getVideo(page, '#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#second')).time).toBeCloseTo(time + 5);
    });

    test('a video that starts playing takes over from the clicked one', async ({ page, background }) => {
        await activate(page, background);
        await playVideo(page, {}, '#second');
        await pauseVideo(page, '#second');
        const { time } = await getVideo(page, '#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#second')).time).toBeCloseTo(time + 5);
        expect((await getVideo(page, '#first')).time).toBe(0);
    });

    test('a video the page starts before adding it turns on once added', async ({ page, background }) => {
        await page.evaluate(async () => {
            const video = document.createElement('video');
            video.src = '/media.wav';
            await video.play(); // its playing event fires outside the document
            document.body.append(video);
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('a video still playing after a click outside stays off', async ({ page, background }) => {
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
        expect((await getVideo(page)).paused).toBe(false);
    });

    test('after a click outside, the end of a buffering stall keeps it off', async ({ page, background }) => {
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        // what the browser fires when playback goes on after waiting for data
        await page.locator('#first').evaluate((video: HTMLVideoElement) => video.dispatchEvent(new Event('playing')));
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
    });

    test('after a click outside, a video paused and played again turns on', async ({ page, background }) => {
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await pauseVideo(page);
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('after a click outside, a video whose media is replaced and played turns on', async ({ page, background }) => {
        await playVideo(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.locator('#first').evaluate((video: HTMLVideoElement) => {
            video.src = '/media.wav?next'; // the next item, without pausing first
            return video.play();
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('a video paused and played again takes over from the one that started after it', async ({ page }) => {
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await page.waitForTimeout(TOGGLE_WAIT); // #second has taken over
        await pauseVideo(page);
        await playVideo(page);
        await pauseVideo(page);
        await page.waitForTimeout(TOGGLE_WAIT);
        const { time } = await getVideo(page);
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBeCloseTo(time + 5);
    });

    test('a click a page script makes outside the video does not turn it off', async ({ page, background }) => {
        await activate(page, background);
        await page.evaluate(() => document.getElementById('outside')!.click());
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
    });

    test('after a click outside turned it off, a video that starts playing turns on again', async ({ page, background }) => {
        await activate(page, background);
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await playVideo(page, {}, '#second');
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await pauseVideo(page, '#second');
        const { time } = await getVideo(page, '#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#second')).time).toBeCloseTo(time + 5);
    });

    test('a removed video turns Player Assistant off', async ({ page, background }) => {
        await activate(page, background);
        await page.locator('#first').evaluate((video) => video.remove());
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });

    test('a URL change that hides the video turns Player Assistant off', async ({ page, background }) => {
        await activate(page, background);
        await page.evaluate(() => {
            history.pushState({}, '', '/home');
            document.getElementById('first')!.style.display = 'none';
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });

    test('a URL change that leaves the video shown keeps Player Assistant on', async ({ page, background }) => {
        await activate(page, background);
        await page.evaluate(() => history.pushState({}, '', '/next'));
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });
});

// a video that plays on once the controlled one is gone, or once it is back itself
test.describe('a video that plays on', () => {
    test.beforeEach(async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page, '/frame.html');
        await page.waitForTimeout(TOGGLE_WAIT); // give the content scripts time to load
    });

    const getFrame = (page: Page) => page.frame({ url: /video\.html$/ })!;

    const expectControlled = async (page: Page, background: Worker, target: Page | Frame, selector: string) => {
        await page.waitForTimeout(TOGGLE_WAIT); // the videos keep firing timeupdate
        expect(await getToolbarState(background, page)).toBe('on');
        await page.keyboard.press('e');
        await expect.poll(async () => (await getVideo(target, selector)).speed).toBe(1.25);
        await page.keyboard.press('r');
        await expect.poll(async () => (await getVideo(target, selector)).speed).toBe(1);
    };

    const expectOff = async (page: Page, background: Worker) => {
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
    };

    const remove = (video: Element) => video.remove();
    const hide = (element: HTMLElement) => { element.style.display = 'none'; };
    const show = (element: HTMLElement) => { element.style.display = 'block'; };

    // the video that plays on is in the iframe, and one that takes over in the same frame or in the page around it
    for (const [gone, leave] of Object.entries({ removed: remove, hidden: hide })) {
        test(`turns on again once the one that took over in its frame is ${gone}`, async ({ page, background }) => {
            const frame = getFrame(page);
            await playVideo(frame);
            await playVideo(frame, {}, '#second');
            await expectControlled(page, background, frame, '#second');
            await frame.locator('#second').evaluate(leave);
            await expectControlled(page, background, frame, '#first');
        });

        test(`turns on again once the one that took over in the page around its iframe is ${gone}`, async ({ page, background }) => {
            const frame = getFrame(page);
            await playVideo(frame);
            await playVideo(page, {}, '#top');
            await expectControlled(page, background, page, '#top');
            await page.locator('#top').evaluate(leave);
            await expectControlled(page, background, frame, '#first');
        });

        test(`turns on again once the iframe whose video took over is ${gone}`, async ({ page, background }) => {
            await playVideo(page, {}, '#top');
            await playVideo(getFrame(page));
            await expectControlled(page, background, getFrame(page), '#first');
            await page.locator('#frame').evaluate(leave);
            await expectControlled(page, background, page, '#top');
        });
    }

    test('turns off while the page hides it, and on again once shown', async ({ page, background }) => {
        await playVideo(page, {}, '#top');
        await page.locator('#top').evaluate(hide);
        await expectOff(page, background);
        await page.locator('#top').evaluate(show);
        await expectControlled(page, background, page, '#top');
    });

    test('turns off while the page hides its iframe, and on again once shown', async ({ page, background }) => {
        await playVideo(getFrame(page));
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.locator('#frame').evaluate(hide);
        await expectOff(page, background);
        await page.locator('#frame').evaluate(show);
        await expectControlled(page, background, getFrame(page), '#first');
    });

    test('stays off after a click outside, also once another video came and went, until it is clicked', async ({ page, background }) => {
        const frame = getFrame(page);
        const showAd = async () => {
            await playVideo(page, {}, '#top');
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.locator('#top').evaluate(hide);
        };
        await playVideo(frame);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await frame.click('#outside');
        await expectOff(page, background);
        await showAd();
        await expectOff(page, background);

        await page.locator('#top').evaluate((video: HTMLVideoElement) => {
            video.pause();
            video.style.display = 'block';
        });
        await frame.click('#first');
        await expectControlled(page, background, frame, '#first');
        await showAd();
        await expectControlled(page, background, frame, '#first');
    });

    test('taken out of the page, then put back and played, takes over as one that starts', async ({ page, background }) => {
        await playVideo(page, {}, '#top');
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        const video = await page.locator('#top').elementHandle();
        await video!.evaluate(remove);
        await expectOff(page, background);

        await playVideo(getFrame(page));
        await expectControlled(page, background, getFrame(page), '#first');
        await video!.evaluate((video: HTMLVideoElement) => {
            document.body.prepend(video);
            return video.play();
        });
        await expectControlled(page, background, page, '#top');
    });
});

test.describe('a video playing inside a shadow root', () => {
    const VIDEO = '<video src="/media.wav" style="display: block; width: 320px; height: 180px"></video>';

    // opens a page and has it add a shadow root holding a playing video, to an element already in the page
    const addPlayer = async (page: Page, { depth = 1, in_iframe = false } = {}) => {
        await openVideoPage(page, in_iframe ? '/shadow.html' : '/video.html');
        if (in_iframe) {
            await page.evaluate(() => new Promise((resolve) => {
                const iframe = document.createElement('iframe');
                iframe.src = '/video.html';
                iframe.style.cssText = 'width: 400px; height: 400px';
                iframe.onload = resolve;
                document.body.prepend(iframe);
            }));
        }
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load

        const frame = page.frames().at(-1)!;
        await frame.locator('#outside').evaluate((host, { depth, VIDEO }) => {
            let root = host.attachShadow({ mode: 'open' });
            for (let level = 1; level < depth; level++) {
                root.innerHTML = '<div></div>';
                root = root.querySelector('div')!.attachShadow({ mode: 'open' });
            }
            root.innerHTML = VIDEO;
            return root.querySelector('video')!.play();
        }, { depth, VIDEO });
        return frame.locator('#outside video');
    };

    const CASES = [
        { name: 'in the page', place: {} },
        { name: 'nested in others', place: { depth: 3 } },
        { name: 'in an iframe', place: { in_iframe: true } }
    ];
    for (const { name, place } of CASES) {
        test(`turns on, ${name}`, async ({ page, background }) => {
            const video = await addPlayer(page, place);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.keyboard.press('e');
            await expect.poll(async () => (await getVideoState(video)).speed).toBe(1.25);
        });
    }

    test('after a click outside it stays off while it plays on, and turns on once played again', async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        const video = await addPlayer(page);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.click('#text');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');

        await video.evaluate((video: HTMLVideoElement) => {
            video.pause();
            return video.play();
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('with the setting off it stays off, and turns on once the setting allows it', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'off' } } });
        await addPlayer(page);
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');

        await setSettings(background, { activation: { turn_on_when: { video_playing: 'any' } } });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });
});

test.describe('a shadow root the content script is told about', () => {
    const VIDEO = '<video autoplay src="/media.wav" style="display: block; width: 320px; height: 180px"></video>';

    // opens a page with this body
    const open = async (page: Page, body: string) => {
        await page.route('https://video.test/body', (route) => route.fulfill({
            contentType: 'text/html',
            body: `<!DOCTYPE html><body>${body}`
        }));
        await page.goto('https://video.test/body');
    };

    for (const mode of ['open', 'closed']) {
        test(`a video in a ${mode} one the page's HTML declares turns on by playing`, async ({ page, background }) => {
            await open(page, `<div><template shadowrootmode="${mode}">${VIDEO}</template></div>`);
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
        });
    }

    test('a video already playing in an element the page adds later turns on', async ({ page, background }) => {
        await open(page, '');
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
        await page.evaluate(async (html) => {
            const host = document.createElement('div');
            const shadow_root = host.attachShadow({ mode: 'closed' });
            const video = document.createElement('video');
            video.src = '/media.wav';
            video.style.cssText = 'display: block; width: 320px; height: 180px';
            shadow_root.append(video);
            await video.play();
            await new Promise((resolve) => setTimeout(resolve, 500));
            document.body.append(host);
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('the page sees neither the extension\'s events nor a changed attachShadow', async ({ page, background }) => {
        await open(page, '');
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
        const seen = await page.evaluate(async (html) => {
            const events: string[] = [];
            window.addEventListener('player-assistant-shadow-root', ({ type }) => events.push(type), true);
            const host = document.createElement('div');
            document.body.append(host);
            const shadow_root = host.attachShadow({ mode: 'open' });
            shadow_root.innerHTML = html;
            await new Promise((resolve) => setTimeout(resolve, 500));
            return {
                events,
                is_same_root: host.shadowRoot === shadow_root,
                source: Element.prototype.attachShadow.toString(),
                name: Element.prototype.attachShadow.name
            };
        }, VIDEO);
        expect(seen).toEqual({
            events: [],
            is_same_root: true,
            source: expect.stringContaining('[native code]'),
            name: 'attachShadow'
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });
});

// tests cannot look into a closed shadow root either, so these read the video from the status
test.describe('a video inside a closed shadow root', () => {
    const VIDEO = '<video src="/media.wav" style="display: block; width: 320px; height: 180px"></video>';
    const inTemplate = (mode: ShadowRootMode, html: string) => `<div><template shadowrootmode="${mode}">${html}</template></div>`;

    // puts the video in the page, in shadow roots of these modes, the outermost first
    const addVideo = async (page: Page, { modes, declared = false }: { modes: ShadowRootMode[], declared?: boolean }, html: string) => {
        await openVideoPage(page, '/shadow.html');
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
        const declared_html = modes.reduceRight((inner, mode) => inTemplate(mode, inner), html);
        await page.locator('#outside').evaluate((outside, { modes, declared_html, declared, html }) => {
            if (declared) {
                outside.setHTMLUnsafe(declared_html);
                return;
            }
            let parent: Element | ShadowRoot = outside;
            for (const mode of modes) {
                const host = document.createElement('div');
                parent.append(host);
                parent = host.attachShadow({ mode });
            }
            parent.innerHTML = html;
        }, { modes, declared_html, declared, html });
    };

    const CASES: { name: string, place: { modes: ShadowRootMode[], declared?: boolean } }[] = [
        { name: 'in the page', place: { modes: ['closed'] } },
        { name: 'inside an open one', place: { modes: ['open', 'closed'] } },
        { name: 'around an open one', place: { modes: ['closed', 'open'] } },
        { name: 'declared in HTML added later', place: { modes: ['closed'], declared: true } }
    ];
    for (const { name, place } of CASES) {
        test(`turns on by playing, ${name}`, async ({ page, background }) => {
            await addVideo(page, place, VIDEO.replace('<video', '<video autoplay'));
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.keyboard.press('e');
            await expect.poll(async () => (await askStatus(background, page))?.playback.speed).toBe(1.25);
        });

        test(`turns on by a click, ${name}`, async ({ page, background }) => {
            await addVideo(page, place, VIDEO);
            await page.locator('#outside').click({ position: { x: 40, y: 40 } });
            await expect.poll(() => getToolbarState(background, page)).toBe('on');
            await page.keyboard.press('d');
            await expect.poll(async () => (await askStatus(background, page))?.playback.time).toBe(5);
        });
    }
});

test.describe('"Video playing" setting', () => {
    // the toolbar icon once the content script had time to see the video playing
    const expectStaysOff = async (page: Page, background: Worker) => {
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
    };

    test('Off: a video that starts playing stays off until it is clicked', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'off' } } });
        await openVideoPage(page);
        await playVideo(page);
        await expectStaysOff(page, background);
        await activate(page, background);
    });

    test('With Sound: a video playing muted or at volume 0 stays off, one with sound turns on', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'sound' } } });
        await openVideoPage(page);
        await playVideo(page, { muted: true });
        await playVideo(page, { volume: 0 }, '#second');
        await expectStaysOff(page, background);

        await pauseVideo(page, '#second');
        await playVideo(page, { volume: 0.5 }, '#second');
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await pauseVideo(page, '#second');
        const { time } = await getVideo(page, '#second');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#second')).time).toBeCloseTo(time + 5);
    });

    test('With Sound: a video playing muted turns on once unmuted', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'sound' } } });
        await openVideoPage(page);
        await playVideo(page, { muted: true });
        await expectStaysOff(page, background);
        await setVideo(page, { muted: false });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('a change applies at once to a page already open', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'off' } } });
        await openVideoPage(page);
        await playVideo(page);
        await expectStaysOff(page, background);
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'any' } } });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });
});

test.describe('"Video out of view" setting', () => {
    // the first video spans 55 to 235 pixels down the page, the second 243 to 423
    const scrollTo = (page: Page, y: number) => page.evaluate((y) => window.scrollTo(0, y), y);

    const expectStays = async (page: Page, background: Worker, state: string) => {
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe(state);
    };

    test('off by default: the controlled video stays on out of view', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await scrollTo(page, 1000);
        await expectStays(page, background, 'on');
    });

    test('on: the clicked video turns off fully out of view and on again once back, but not partly out', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page);
        await activate(page, background);
        await scrollTo(page, 150);
        await expectStays(page, background, 'on');
        await scrollTo(page, 1000);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await scrollTo(page, 0);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });

    test('on: a video turned on by playing turns off and on the same way', async ({ page, background }) => {
        await setSettings(background, {
            activation: {
                turn_off_when: {
                    video_out_of_view: true
                },
                turn_on_when: {
                    video_playing: 'off'
                }
            }
        });
        await openVideoPage(page);
        await activate(page, background);
        await playVideo(page);
        await scrollTo(page, 1000);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await scrollTo(page, 0);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });

    test('a click on the page while it is out of view keeps it off once back', async ({ page, background }) => {
        await setSettings(background, {
            activation: {
                turn_off_when: {
                    click_outside_video: true,
                    video_out_of_view: true
                }
            }
        });
        await openVideoPage(page);
        await activate(page, background);
        await scrollTo(page, 1000);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.mouse.click(600, 300); // the empty page below the videos
        await scrollTo(page, 0);
        await expectStays(page, background, 'off');
    });

    test('another video turned on while it is out of view keeps control once it is back', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page);
        await activate(page, background);
        await scrollTo(page, 239); // only the second shows
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.locator('#second').click();
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await scrollTo(page, 0);
        await page.waitForTimeout(TOGGLE_WAIT);
        await page.keyboard.press('d');
        expect((await getVideo(page, '#second')).time).toBe(5);
        expect((await getVideo(page, '#first')).time).toBe(0);
    });

    test('a video in another frame turned on while it is out of view keeps control once it is back', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page, '/frame.html');
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, frame.locator('#first'));
        await frame.evaluate(() => window.scrollTo(0, 1000));
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await activate(page, background, page.locator('#top'));
        await page.waitForTimeout(TOGGLE_WAIT); // the top page reports itself on, then the iframe is told
        await frame.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(TOGGLE_WAIT);
        await page.keyboard.press('d');
        await expect.poll(async () => (await getVideo(page, '#top')).time).toBe(5);
        expect((await getVideo(frame)).time).toBe(0);
    });

    test('a video that starts playing out of view leaves control where it is, and turns on once in view', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page);
        await page.locator('#second').evaluate((video) => { video.style.marginTop = '1500px'; });
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await expectStays(page, background, 'on');
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1.25);
        expect((await getVideo(page, '#second')).speed).toBe(1);

        await scrollTo(page, 1500);
        await expectStays(page, background, 'on');
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1.25);
        expect((await getVideo(page, '#second')).speed).toBe(1.25);
    });

    test('a playing video scrolled out of view stays off until it is back, or hands control to a playing one still in view', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page);
        await playVideo(page);
        await scrollTo(page, 239); // only the second shows
        await expectStays(page, background, 'off');
        await scrollTo(page, 0);
        await expectStays(page, background, 'on');

        await playVideo(page, {}, '#second');
        await pauseVideo(page);
        await playVideo(page); // the first is controlled while both play
        await scrollTo(page, 239);
        await expectStays(page, background, 'on');
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1);
        expect((await getVideo(page, '#second')).speed).toBe(1.25);
    });

    test('turning it on while the controlled video is out of view turns it off', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await scrollTo(page, 1000);
        await expectStays(page, background, 'on');
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });
});

test.describe('while the page still loads', () => {
    test.beforeEach(async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await page.route('**/slow.js', () => {}); // never answered, so the page never finishes loading
        await page.goto(VIDEO_SITE + '/playing.html', { waitUntil: 'commit' });
        await waitForMedia(page);
    });

    test('a video that plays turns on', async ({ page, background }) => {
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        expect(await page.evaluate(() => document.readyState)).toBe('loading');
    });

    test('a click outside turns it off, and a click on the video on again', async ({ page, background }) => {
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        const video = (await page.locator('#first').boundingBox())!;
        await page.mouse.click(video.x + 20, video.y + video.height + 100);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.mouse.click(video.x + 20, video.y + 20);
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        expect(await page.evaluate(() => document.readyState)).toBe('loading');
    });
});

test('a video that starts playing while the page hides it turns on once shown', async ({ page, background }) => {
    await openVideoPage(page);
    await page.evaluate(() => {
        const video = document.querySelector<HTMLVideoElement>('#first')!;
        video.style.display = 'none';
        return video.play();
    });
    await page.waitForTimeout(TOGGLE_WAIT);
    expect(await getToolbarState(background, page)).toBe('off');

    await page.evaluate(() => { document.querySelector<HTMLVideoElement>('#first')!.style.display = ''; });
    await expect.poll(() => getToolbarState(background, page)).toBe('on');
});

test.describe('"You click outside the video" setting', () => {
    test('off by default: a click outside leaves the video on, and its shortcuts work', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#outside');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });

    test('off: text typed into a field clicked on the page reaches it, and the shortcuts work again once left', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.click('#text');
        await page.keyboard.type('swde 1');
        await page.keyboard.press('Enter');
        await page.click('#editor');
        await page.keyboard.type('a');
        await expect(page.locator('#text')).toHaveValue('swde 1');
        await expect(page.locator('#editor')).toContainText('a');
        expect(await getVideo(page)).toMatchObject({
            time: 0,
            speed: 1,
            paused: true
        });
        expect(await getToolbarState(background, page)).toBe('on');

        await page.click('#outside');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
    });

    test('a change applies at once to a page already open', async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page);
        await activate(page, background);
        await setSettings(background, { activation: { turn_off_when: { click_outside_video: false } } });
        await page.waitForTimeout(TOGGLE_WAIT);
        await page.click('#outside');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
        await setSettings(background, { activation: { turn_off_when: { click_outside_video: true } } });
        await page.waitForTimeout(TOGGLE_WAIT);
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });

    test('off: a click on the page does not keep a video scrolled out of view off', async ({ page, background }) => {
        await setSettings(background, {
            activation: {
                turn_off_when: {
                    click_outside_video: false,
                    video_out_of_view: true
                }
            }
        });
        await openVideoPage(page);
        await activate(page, background);
        await page.evaluate(() => window.scrollTo(0, 1000));
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.mouse.click(600, 300);
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
    });
});

test.describe('several videos playing at once', () => {
    test.beforeEach(async ({ page, background }) => {
        await turnOffOnClickOutside(background);
        await openVideoPage(page);
        await page.waitForTimeout(TOGGLE_WAIT); // give the content script time to load
    });

    // which of the videos `d` seeks; they are paused first, which keeps the controlled one
    const findControlled = async (page: Page, selectors: string[]) => {
        for (const selector of selectors) await pauseVideo(page, selector);
        const times = await Promise.all(selectors.map(async (selector) => (await getVideo(page, selector)).time));
        await page.keyboard.press('d');
        const seeked = await Promise.all(selectors.map(async (selector, index) => (await getVideo(page, selector)).time - times[index]));
        return selectors.filter((selector, index) => Math.abs(seeked[index] - 5) < 0.5);
    };

    test('the video that started last keeps control while both play', async ({ page, background }) => {
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await page.waitForTimeout(TOGGLE_WAIT); // both keep firing timeupdate
        expect(await getToolbarState(background, page)).toBe('on');
        expect(await findControlled(page, ['#first', '#second'])).toEqual(['#second']);
    });

    test('a third video that starts later takes over, and the others do not take it back', async ({ page }) => {
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await page.evaluate(() => {
            const video = document.createElement('video');
            video.id = 'third';
            video.src = '/media.wav';
            document.body.append(video);
        });
        await playVideo(page, {}, '#third');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await findControlled(page, ['#first', '#second', '#third'])).toEqual(['#third']);
    });

    test('clicking one of the playing videos hands it control while the other plays on', async ({ page }) => {
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await page.click('#first');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect((await getVideo(page, '#second')).paused).toBe(false);
        expect(await findControlled(page, ['#first', '#second'])).toEqual(['#first']);
    });

    test('after a click outside, none of the playing videos turns on', async ({ page, background }) => {
        await playVideo(page);
        await playVideo(page, {}, '#second');
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
        expect(await findControlled(page, ['#first', '#second'])).toEqual([]);
    });
});

// a page like a feed: three videos playing in the page, the third started last, and one in an iframe
test('a page with several videos playing: the last started, the clicked or the replayed one is controlled', async ({ page, background }) => {
    await turnOffOnClickOutside(background);
    await openVideoPage(page, '/multi.html');
    const frame = page.frame({ url: /multi-frame\.html$/ })!;
    const videos = {
        a: page.locator('#a'),
        b: page.locator('#b'),
        c: page.locator('#c'),
        d: frame.locator('#d')
    };

    // which videos `d` seeks, while they all keep playing: those jumping by about 5 seconds
    const findSeeked = async () => {
        const times = await Promise.all(Object.values(videos).map(async (video) => (await getVideoState(video)).time));
        await page.keyboard.press('d');
        const after = await Promise.all(Object.values(videos).map(async (video) => (await getVideoState(video)).time));
        return Object.keys(videos).filter((name, index) => after[index] - times[index] > 3);
    };

    await test.step('the video that starts last takes over', async () => {
        // the iframe can load much later than the page
        for (const video of [videos.a, videos.b, videos.d]) {
            await expect.poll(async () => (await getVideoState(video)).time).toBeGreaterThan(0);
        }
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.waitForTimeout(TOGGLE_WAIT); // give the content scripts time to load
        await playVideo(page, {}, '#c');
        await page.waitForTimeout(TOGGLE_WAIT); // the others keep firing timeupdate
        expect(await findSeeked()).toEqual(['c']);
    });

    await test.step('a click hands control to that video', async () => {
        await page.click('#a');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await findSeeked()).toEqual(['a']);
    });

    await test.step('a click outside turns off, and the playing videos stay off', async () => {
        await page.click('#outside');
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('off');
        expect(await findSeeked()).toEqual([]);
    });

    await test.step('a video paused and played again turns on', async () => {
        await pauseVideo(page, '#b');
        await playVideo(page, {}, '#b');
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await findSeeked()).toEqual(['b']);
    });

    await test.step('a click on the video in the iframe hands it control', async () => {
        await videos.d.click();
        await page.waitForTimeout(TOGGLE_WAIT);
        expect(await getToolbarState(background, page)).toBe('on');
        expect(await findSeeked()).toEqual(['d']);
    });
});

test.describe('one video per tab', () => {
    test.beforeEach(async ({ page }) => {
        await openVideoPage(page, '/frame.html');
    });

    test('with videos playing in the top page and an iframe, the last to start keeps control', async ({ page, background }) => {
        const frame = page.frame({ url: /video\.html$/ })!;
        await page.waitForTimeout(TOGGLE_WAIT); // give the content scripts time to load
        await playVideo(page, {}, '#top');
        await playVideo(frame);
        await page.waitForTimeout(TOGGLE_WAIT); // both keep firing timeupdate

        // the top page keeps the keyboard, but its video stays released
        await pauseVideo(page, '#top');
        const { time } = await getVideo(page, '#top');
        await page.keyboard.press('d');
        expect((await getVideo(page, '#top')).time).toBe(time);
        expect(await getToolbarState(background, page)).toBe('on');
        await pauseVideo(frame);
        await setVideo(frame, { currentTime: 12 });
        await expect.poll(async () => (await askStatus(background, page))?.playback.time).toBe(12);
    });

    test('a video in an iframe that starts playing takes over from the top page\'s', async ({ page, background }) => {
        const frame = page.frame({ url: /video\.html$/ })!;
        await activate(page, background, page.locator('#top'));
        await playVideo(frame);
        // the iframe's script may still be reading its settings; the top page's video stays at 0
        await expect.poll(async () => (await askStatus(background, page))?.playback.time).toBeGreaterThan(0);
        await pauseVideo(frame);
        await setVideo(frame, { currentTime: 12 });
        await page.waitForTimeout(TOGGLE_WAIT); // the iframe reports itself on, then the top page is told

        // the top page keeps the keyboard, but its video was released, so the key goes to the iframe's
        await page.keyboard.press('d');
        await expect.poll(async () => (await askStatus(background, page))?.playback.time).toBe(17);
        expect((await getVideo(page, '#top')).time).toBe(0);
        expect(await getToolbarState(background, page)).toBe('on');
    });
});

test.describe('shortcuts', () => {
    test.beforeEach(async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
    });

    test('D and A seek by the time step, never before the start', async ({ page }) => {
        await page.keyboard.press('d');
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(10);
        await page.keyboard.press('a');
        expect((await getVideo(page)).time).toBe(5);

        await setVideo(page, { currentTime: 3 });
        await page.keyboard.press('a');
        expect((await getVideo(page)).time).toBe(0);
    });

    test('E and Q change the speed by the speed step within 0-16x, and R resets it', async ({ page }) => {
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

    // once the page has the stored step, with the speed back at 1
    const setSpeedStep = async (page: Page, background: Worker, step: number) => {
        await setSettings(background, { shortcut: { steps: { speed: step } } });
        await expect(async () => {
            await setVideo(page, { playbackRate: 1 });
            await page.keyboard.press('e');
            expect((await getVideo(page)).speed).toBe(1 + step);
        }).toPass();
        await page.keyboard.press('r');
    };

    const pressForSpeeds = async (page: Page, key: string, times: number) => {
        const speeds: number[] = [];
        for (let i = 0; i < times; i++) {
            await page.keyboard.press(key);
            speeds.push((await getVideo(page)).speed);
        }
        return speeds;
    };

    test('a decimal speed step adds up as on paper, down to 0 and back', async ({ page, background }) => {
        await setSpeedStep(page, background, 0.1);
        expect(await pressForSpeeds(page, 'q', 11)).toEqual([0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0, 0]);
        expect(await pressForSpeeds(page, 'e', 11)).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1]);

        await setSpeedStep(page, background, 0.125);
        expect(await pressForSpeeds(page, 'q', 8)).toEqual([0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0]);
    });

    test('E and Q pass over the speeds between 0 and 0.0625, which Chrome refuses', async ({ page, background }) => {
        await setSpeedStep(page, background, 0.05);
        await setVideo(page, { playbackRate: 0.1 });
        expect(await pressForSpeeds(page, 'q', 2)).toEqual([0, 0]);
        expect(await pressForSpeeds(page, 'e', 2)).toEqual([0.0625, 0.1125]);
    });

    test('W and S change the volume by the volume step within 0-100%, and unmute', async ({ page }) => {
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

    test('keys typed into a text area, a drop-down, text inside an editable element, a text or search box role or a shadow tree are ignored', async ({ page }) => {
        await page.evaluate(() => {
            document.body.insertAdjacentHTML('beforeend', `
                <textarea id="area"></textarea>
                <select id="drop_down"><option>Canada<option>Denmark</select>
                <div contenteditable="true"><p id="paragraph">text</p></div>
                <div id="text_role" role="textbox" tabindex="0"></div>
                <div id="search_role" role="searchbox" tabindex="0"></div>
                <div id="host"></div>`);
            document.getElementById('host')!.attachShadow({ mode: 'open' }).innerHTML = '<input id="shadow_input">';
        });
        await page.focus('#area');
        await page.keyboard.type('d w');
        await page.keyboard.press('Enter');
        await page.locator('#paragraph').click({ position: { x: 1, y: 1 } });
        await page.keyboard.press('d');
        for (const id of ['drop_down', 'text_role', 'search_role']) {
            await page.focus('#' + id);
            await page.keyboard.press('d');
        }
        await page.locator('#host').evaluate((host) => host.shadowRoot!.querySelector('input')!.focus());
        await page.keyboard.type('se');
        await expect(page.locator('#area')).toHaveValue('d w\n');
        expect(await page.locator('#host').evaluate((host) => host.shadowRoot!.querySelector('input')!.value)).toBe('se');
        expect(await getVideo(page)).toMatchObject({
            time: 0,
            speed: 1,
            paused: true
        });
    });

    test('the shortcuts work after a click on a slider over the video, which the arrow keys still move', async ({ page }) => {
        await page.evaluate(() => {
            document.body.insertAdjacentHTML('beforeend', `
                <input id="progress" type="range" value="0" style="position: absolute; top: 200px; left: 20px; width: 200px">`);
        });
        await page.click('#progress');
        await expect(page.locator('#progress')).toBeFocused();
        const value = Number(await page.locator('#progress').inputValue());

        await page.keyboard.press('d');
        await page.keyboard.press('e');
        expect(await getVideo(page)).toMatchObject({
            time: 5,
            speed: 1.25
        });
        await page.keyboard.press('Home');
        expect((await getVideo(page)).time).toBe(0);
        await expect(page.locator('#progress')).toHaveValue(String(value));
        await page.keyboard.press('ArrowRight');
        await expect(page.locator('#progress')).toHaveValue(String(value + 1));
        expect((await getVideo(page)).time).toBe(0);
        await page.keyboard.press('Space');
        await expect.poll(async () => (await getVideo(page)).paused).toBe(false);
    });

    test('keys typed into a text field inside closed shadow roots are ignored', async ({ page }) => {
        const input = await page.evaluateHandle(() => {
            const outer_host = document.createElement('div');
            const inner_host = document.createElement('div');
            const input = document.createElement('input');
            document.body.append(outer_host);
            outer_host.attachShadow({ mode: 'closed' }).append(inner_host);
            inner_host.attachShadow({ mode: 'closed' }).append(input);
            input.focus();
            return input;
        });
        await page.keyboard.type('de');
        expect(await input.evaluate((input) => input.value)).toBe('de');
        expect(await getVideo(page)).toMatchObject({
            time: 0,
            speed: 1
        });
    });

    test('assistant keys are kept from the site; standard keys, and N and C, reach it', async ({ page }) => {
        for (const key of ['d', 'a', 'e', 'q', 'r', 'w', 's', 'Home', 'End', '5', 'Numpad7', 'm', 'f', 'Space', 'n', 'c']) {
            await page.keyboard.press(key);
        }
        const site_codes = await page.evaluate(() => window.siteKeys.map(({ code }) => code));
        expect(site_codes).toEqual(['KeyM', 'KeyF', 'Space', 'KeyN', 'KeyC']);
        expect(await page.evaluate(() => window.siteKeypresses)).toEqual(['KeyM', 'KeyF', 'KeyN', 'KeyC']);
    });

    test('a key the site stops from its first script on still runs its shortcut', async ({ page }) => {
        await page.evaluate(() => { window.stopKeys = true; });
        await page.keyboard.press('d');
        expect((await getVideo(page)).time).toBe(5);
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
