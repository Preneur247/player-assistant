// The background worker (background.ts): the toolbar icon of each tab follows the content scripts' on/off
// reports, the popup opens on every tab, and an update moves the settings an older version stored in local storage
// to sync storage.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import type { ActiveFrame, ActiveMessage, CheckMessage } from '../../src/shared/messages.ts';
import type { Steps } from '../../src/shared/settings.ts';
import { test, expect, activate, askStatus, getToolbarState, getVideo, openVideoPage, DIST, VIDEO_SITE } from '../fixtures.ts';

test('the toolbar icon is on only on tabs where Player Assistant is on', async ({ context, page, background }) => {
    await openVideoPage(page, '/first-tab.html');
    const other_page = await context.newPage();
    await openVideoPage(other_page, '/second-tab.html');
    expect(await getToolbarState(background, page)).toBe('off');
    expect(await getToolbarState(background, other_page)).toBe('off');

    await activate(page, background);
    expect(await getToolbarState(background, other_page)).toBe('off');
});

test('the toolbar icon stays on when another video on the page is clicked', async ({ page, background }) => {
    await openVideoPage(page);
    await activate(page, background);
    await page.click('#second');
    await page.waitForTimeout(600); // time for an "off" report to arrive, if one were sent
    expect(await getToolbarState(background, page)).toBe('on');
});

test('switching to another video on the page never turns the tab off', async ({ page, background }) => {
    await background.evaluate(() => {
        const icons: string[] = [];
        const setIcon = chrome.action.setIcon;
        chrome.action.setIcon = ((details: chrome.action.TabIconDetails) => {
            icons.push(JSON.stringify(details.path).includes('action-on') ? 'on' : 'off');
            return setIcon(details);
        }) as typeof chrome.action.setIcon;
        Object.assign(globalThis, { icons });
    });
    await openVideoPage(page);
    await activate(page, background);
    await page.click('#second');
    await page.waitForTimeout(600);
    expect(await background.evaluate('icons')).toEqual(['on', 'on']);
});

test.describe('with the controlled video in an iframe', () => {
    test.beforeEach(async ({ page, background }) => {
        await openVideoPage(page, '/frame.html');
        await activate(page, background, page.frameLocator('#frame').locator('#first'));
    });

    test('the toolbar icon turns off when the page removes the iframe', async ({ page, background }) => {
        await page.locator('#frame').evaluate((frame) => frame.remove());
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });

    test('the toolbar icon turns off when the iframe loads another page', async ({ page, background }) => {
        await page.locator('#frame').evaluate((frame: HTMLIFrameElement) => { frame.src = 'about:blank'; });
        await expect.poll(() => getToolbarState(background, page)).toBe('off');
    });
});

test('one of two videos that start together in different frames stays on', async ({ page, background }) => {
    for (let i = 0; i < 5; i++) {
        await openVideoPage(page, '/frame.html');
        await page.waitForTimeout(300); // the content scripts have loaded
        await page.evaluate(() => {
            document.querySelector('video')!.play();
            document.querySelector('iframe')!.contentDocument!.querySelector('video')!.play();
        });
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.waitForTimeout(300); // time for the frames to release their videos
        expect(await askStatus(background, page)).not.toBeNull();
    }
});

test.describe('in a browser that keeps pages', () => {
    test.use({ keepsPages: true });

    test('the toolbar icon is on after going back to a page whose video was on', async ({ page, background }) => {
        await openVideoPage(page);
        await activate(page, background);
        await page.evaluate(() => { document.body.dataset.kept = 'yes'; });
        await page.goto(`${VIDEO_SITE}/other.html`);
        await expect.poll(() => getToolbarState(background, page)).toBe('off');

        await page.goBack({ waitUntil: 'commit' });
        await expect(page.locator('body')).toHaveAttribute('data-kept', 'yes'); // not loaded again
        await expect.poll(() => getToolbarState(background, page)).toBe('on');
        await page.keyboard.press('KeyE');
        await expect.poll(async () => (await getVideo(page)).speed).toBe(1.25);
    });
});

test('the toolbar icon is off again after the tab loads another page', async ({ page, background }) => {
    await openVideoPage(page);
    await activate(page, background);
    await page.goto(`${VIDEO_SITE}/other.html`);
    await expect.poll(() => getToolbarState(background, page)).toBe('off');
});

test('the popup opens on every tab, whether Player Assistant is off or on there', async ({ page, background }) => {
    const getPopup = async () => {
        await page.bringToFront(); // the extension has no tabs permission to find a tab by its URL
        return background.evaluate(async () => {
            const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
            return new URL(await chrome.action.getPopup({ tabId: tab.id })).pathname;
        });
    };
    await openVideoPage(page);
    expect(await getPopup()).toBe('/popup/popup.html');

    await activate(page, background);
    expect(await getPopup()).toBe('/popup/popup.html');
});

// Chrome cannot be made to deliver reports late or to be slow at changing the icon, so these run the built worker
// script with a stand-in chrome API.
test.describe('reports out of order', () => {
    // `finish` stands for the time Chrome takes to change the icon; `icons` lists the changes as they are done
    // `answer`: what the frames answer the worker's question who has the video; `told` lists the frames it names to them
    const startWorker = (finish = async (icon: string) => {}, answer = async (): Promise<ActiveFrame | undefined> => undefined) => {
        let onMessage = (message: ActiveMessage | CheckMessage, sender: object) => {};
        const icons: string[] = [];
        const told: (string | undefined)[] = [];
        const chrome = {
            runtime: {
                onMessage: { addListener: (listener: typeof onMessage) => { onMessage = listener; } },
                onInstalled: { addListener: () => {} }
            },
            action: {
                setIcon: async ({ path }: { path: object }) => {
                    const icon = JSON.stringify(path).includes('action-on') ? 'on' : 'off';
                    await finish(icon);
                    icons.push(icon);
                }
            },
            tabs: {
                sendMessage: async (tabId: number, { msg, frame }: { msg: string, frame?: ActiveFrame | null }) => {
                    if (msg == 'find_video') return answer();
                    if (msg == 'active_frame') told.push(frame?.id);
                }
            }
        };
        runInNewContext(readFileSync(path.join(DIST, 'background', 'background.js'), 'utf8'), { chrome, structuredClone });
        const report = (value: 'on' | 'off', id: string, turned_on_at: number) => {
            onMessage({ msg: 'action', value, frame: { id, turned_on_at } }, { tab: { id: 1 } });
        };
        // a frame checks that the video is in the frame `id`, or in none
        const check = (id?: string) => onMessage({ msg: 'check', frame: id ? { id, turned_on_at: 1 } : null }, { tab: { id: 1 } });
        return { icons, told, report, check };
    };
    const settle = () => new Promise((resolve) => setTimeout(resolve, 100)); // after every change

    test('the icon ends on when Chrome takes longer to turn it off than on', async () => {
        const { icons, report } = startWorker((icon) => new Promise((resolve) => setTimeout(resolve, icon == 'off' ? 30 : 0)));
        report('off', 'page', 1);
        report('on', 'page', 2);
        await expect.poll(() => icons).toEqual(['off', 'on']);
    });

    test('a change Chrome fails to make does not hold up the next one', async () => {
        const { icons, report } = startWorker(async (icon) => { if (icon == 'off') throw new Error('No tab with id'); });
        report('off', 'page', 1);
        report('on', 'page', 2);
        await settle();
        expect(icons).toEqual(['on']);
    });

    test('an off report of a video another frame took over from leaves the icon on', async () => {
        const { icons, report } = startWorker();
        report('on', 'page', 1);
        report('on', 'iframe', 2);
        report('off', 'page', 1);
        await settle();
        expect(icons).toEqual(['on', 'on']);
    });

    test('the icon follows the video that turned on last, also when its report arrives first', async () => {
        const { icons, report } = startWorker();
        report('on', 'iframe', 2);
        report('on', 'page', 1);
        report('off', 'page', 1);
        await settle();
        expect(icons).toEqual(['on']);

        report('off', 'iframe', 2);
        await settle();
        expect(icons).toEqual(['on', 'off']);
    });

    test('of two videos that turned on at the same time, one counts as the later in either order', async () => {
        for (const [first, second] of [['a', 'b'], ['b', 'a']]) {
            const { icons, report } = startWorker();
            report('on', first, 1);
            report('on', second, 1);
            report('off', 'a', 1);
            await settle();
            expect(icons).not.toContain('off');

            report('off', 'b', 1);
            await settle();
            expect(icons.at(-1)).toBe('off');
        }
    });

    test('an off report turns the icon off after the worker was restarted', async () => {
        const { icons, report } = startWorker();
        report('off', 'page', 1);
        await settle();
        expect(icons).toEqual(['off']);
    });

    test('a check turns the icon off when no frame has the video, also after the worker was restarted', async () => {
        const { icons, told, check } = startWorker();
        check('iframe');
        await settle();
        expect(icons).toEqual(['off']);
        expect(told).toEqual([undefined]);
    });

    test('a check that finds the video where it was changes nothing', async () => {
        const { icons, told, report, check } = startWorker(undefined, async () => ({ id: 'iframe', turned_on_at: 1 }));
        report('on', 'iframe', 1);
        check('iframe');
        await settle();
        expect(icons).toEqual(['on']);
        expect(told).toEqual(['iframe']);
    });

    test('a check of an iframe that has just loaded tells it where the video is, also after the worker was restarted', async () => {
        const { icons, told, check } = startWorker(undefined, async () => ({ id: 'page', turned_on_at: 1 }));
        check();
        await settle();
        expect(icons).toEqual([]);
        expect(told).toEqual(['page']);
    });

    test('a check of an iframe that has just loaded changes nothing while no video is on', async () => {
        const { icons, told, check } = startWorker();
        check();
        await settle();
        expect(icons).toEqual([]);
        expect(told).toEqual([]);
    });

    test('a check leaves the icon on when a video turns on before the frames have answered', async () => {
        const { icons, report, check } = startWorker(undefined, () => new Promise((resolve) => setTimeout(resolve, 30, undefined)));
        check('iframe');
        report('on', 'page', 1);
        await settle();
        expect(icons).toEqual(['on']);
    });
});

// Chromium cannot be made to update an extension loaded from a folder: reloading it unloads it, and a new version
// number at the next launch counts as a fresh install. So the update clean-up runs the built worker script with a
// stand-in chrome API and calls its onInstalled listener the way Chrome does.
// a stand-in for one storage area, over `stored`
const fakeStorageArea = (stored: Record<string, unknown>) => ({
    get: async (keys: string[] | null) => {
        const wanted = keys ?? Object.keys(stored);
        return Object.fromEntries(wanted.filter((key) => key in stored).map((key) => [key, stored[key]]));
    },
    set: async (items: Record<string, unknown>) => { Object.assign(stored, items); },
    remove: async (keys: string[]) => { for (const key of keys) delete stored[key]; }
});

// runs the built worker's install listener on what local and sync storage hold, and gives both once it is done
const runOnInstalled = async (reason: string, local: Record<string, unknown>, sync: Record<string, unknown> = {}) => {
    let onInstalled = (details: { reason: string }) => {};
    const chrome = {
        runtime: {
            onMessage: { addListener: () => {} },
            onInstalled: { addListener: (listener: typeof onInstalled) => { onInstalled = listener; } }
        },
        storage: {
            local: fakeStorageArea(local),
            sync: fakeStorageArea(sync)
        }
    };
    runInNewContext(readFileSync(path.join(DIST, 'background', 'background.js'), 'utf8'), { chrome, structuredClone });
    onInstalled({ reason });
    await new Promise((resolve) => setTimeout(resolve, 10)); // after the listener's storage calls
    return { local, sync };
};

test('an update from 2.0.0 moves each setting to `settings` in sync storage', async () => {
    expect(await runOnInstalled('update', {}, {
        time_step: 8,
        speed_step: 0.5,
        volume_step: 20,
        auto_activation: 'sound',
        off_click_outside: false,
        off_out_of_view: true
    })).toEqual({
        local: {},
        sync: {
            settings: {
                shortcut: {
                    steps: {
                        time: 8,
                        speed: 0.5,
                        volume: 20
                    }
                },
                activation: {
                    turn_on_when: {
                        video_playing: 'sound'
                    },
                    turn_off_when: {
                        click_outside_video: false,
                        video_out_of_view: true
                    }
                }
            }
        }
    });
});

test('an update from 2.0.2 moves its groups, and prefers them to what 2.0.0 stored', async () => {
    expect(await runOnInstalled('update', {}, {
        time_step: 8,
        volume_step: 20,
        steps: {
            time: 15,
            speed: 0.5
        },
        turn_on_when: {
            click_video: true,
            video_playing: 'off'
        },
        turn_off_when: {
            click_outside_video: true,
            video_out_of_view: false
        }
    })).toEqual({
        local: {},
        sync: {
            settings: {
                shortcut: {
                    steps: {
                        time: 15,
                        speed: 0.5,
                        volume: 20
                    }
                },
                activation: {
                    turn_on_when: {
                        click_video: true,
                        video_playing: 'off'
                    },
                    turn_off_when: {
                        click_outside_video: true,
                        video_out_of_view: false
                    }
                }
            }
        }
    });
});

// what `settings` holds once only shortcut steps have been moved
const movedSteps = (steps: Partial<Steps>) => ({
    settings: {
        shortcut: { steps },
        activation: {
            turn_on_when: {},
            turn_off_when: {}
        }
    }
});

test('an update from before 2.0.0 moves the local steps to sync storage', async () => {
    expect(await runOnInstalled('update', {
        time_offset: 8,
        speed_offset: 0.5,
        volume_offset: 20
    })).toEqual({
        local: {},
        sync: movedSteps({
            time: 8,
            speed: 0.5,
            volume: 20
        })
    });
});

test('an update drops a volume offset saved as a 0-1 fraction by an even older version', async () => {
    expect(await runOnInstalled('update', {
        time_offset: 8,
        volume_offset: 0.1
    })).toEqual({
        local: {},
        sync: movedSteps({ time: 8 })
    });
});

test('an update prefers a setting 2.0.0 synced from another computer to an older local one', async () => {
    expect(await runOnInstalled('update', {
        time_offset: 8,
        volume_offset: 20
    }, { time_step: 15 })).toEqual({
        local: {},
        sync: movedSteps({
            time: 15,
            volume: 20
        })
    });
});

test('an update keeps what `settings` already has from another computer', async () => {
    const { local, sync } = await runOnInstalled('update', { volume_offset: 20 }, {
        steps: {
            time: 8,
            speed: 0.5
        },
        settings: {
            shortcut: {
                steps: {
                    time: 15
                }
            },
            display: {
                theme: 'dark'
            }
        }
    });
    expect(local).toEqual({});
    expect(sync).toEqual({
        settings: {
            ...movedSteps({
                time: 15,
                speed: 0.5,
                volume: 20
            }).settings,
            display: {
                theme: 'dark'
            }
        }
    });
});

test('an update with nothing from an older version leaves the settings alone', async () => {
    const sync = { settings: { shortcut: { steps: { volume: 15 } } } };
    expect(await runOnInstalled('update', {}, structuredClone(sync))).toEqual({
        local: {},
        sync
    });
});

test('a new install moves the settings an older version synced from another computer', async () => {
    expect(await runOnInstalled('install', {}, { time_step: 8 })).toEqual({
        local: {},
        sync: movedSteps({ time: 8 })
    });
});

test('a new install with nothing synced stores nothing', async () => {
    expect(await runOnInstalled('install', {})).toEqual({
        local: {},
        sync: {}
    });
});
