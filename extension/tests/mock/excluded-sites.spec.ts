// The excluded sites: what does not happen on one (content/controls/site.ts and active-video.ts), and excluding and
// including them in the popup, from the card of the header's site button, the Status tab and the list in the Settings.
import type { BrowserContext, Page, Worker } from '@playwright/test';
import type { Settings } from '../../src/shared/settings.ts';
import { test, expect, activate, getStorage, getToolbarState, getVideo, openPopup, openVideoPage, pauseVideo, playVideo, saved, setSettings, waitForMedia, NETFLIX_WATCH_PAGE, VIDEO_SITE } from '../fixtures.ts';

const setExcluded = (background: Worker, excluded: string[]) => setSettings(background, { activation: { excluded_sites: excluded } });

const getExcluded = async (background: Worker) => (await getStorage(background) as { settings?: Settings }).settings?.activation.excluded_sites;

// stays off for longer than a video that may turn on takes, a second
const expectStaysOff = async (background: Worker, page: Page) => {
    await page.waitForTimeout(1200);
    expect(await getToolbarState(background, page)).toBe('off');
};

const expectOn = (background: Worker, page: Page) => expect.poll(() => getToolbarState(background, page)).toBe('on');
const expectOff = (background: Worker, page: Page) => expect.poll(() => getToolbarState(background, page)).toBe('off');

// a page of another site with the video page in an iframe
const openBlog = async (context: BrowserContext, page: Page) => {
    await context.route('https://blog.test/**', (route) => route.fulfill({
        contentType: 'text/html',
        body: `<!DOCTYPE html><title>Blog</title><iframe src="${VIDEO_SITE}/video.html" width="400" height="500"></iframe>`
    }));
    await page.goto('https://blog.test/');
    await waitForMedia(page.frames()[1]);
    return page.frames()[1];
};

test.describe('on an excluded site', () => {
    test('no video turns on by a click or by playing, and the keys reach the site', async ({ page, background }) => {
        await setExcluded(background, ['video.test']);
        await openVideoPage(page);
        await page.click('#first');
        await playVideo(page);
        await expectStaysOff(background, page);

        await pauseVideo(page);
        const before = await getVideo(page);
        for (const key of ['d', 'e', 'm', 'Space']) await page.keyboard.press(key);
        expect(await page.evaluate(() => window.siteKeys)).toEqual(['KeyD', 'KeyE', 'KeyM', 'Space'].map((code) => ({
            code,
            prevented: false
        })));
        expect(await getVideo(page)).toEqual(before);
    });

    test('no Netflix video turns on', async ({ page, background }) => {
        await setExcluded(background, ['netflix.com']);
        await page.goto(NETFLIX_WATCH_PAGE);
        await waitForMedia(page);
        await page.locator('video').click();
        await expectStaysOff(background, page);
    });

    test('no video in an iframe of another site turns on', async ({ context, page, background }) => {
        await setExcluded(background, ['blog.test']);
        const frame = await openBlog(context, page);
        await frame.click('#first');
        await playVideo(frame);
        await expectStaysOff(background, page);
    });

    test('a video of an excluded site turns on in the page of another', async ({ context, page, background }) => {
        await setExcluded(background, ['video.test']);
        const frame = await openBlog(context, page);
        await activate(page, background, frame.locator('#first'));
    });

    test('another subdomain is another site, and www. is not', async ({ context, page, background }) => {
        await context.route(/https:\/\/(www|music)\.video\.test\//, (route) => route.fulfill({
            contentType: 'text/html',
            body: '<!DOCTYPE html><video id="first" controls style="width: 320px; height: 180px"></video>'
        }));
        await setExcluded(background, ['video.test']);
        await page.goto('https://www.video.test/');
        await page.click('#first');
        await expectStaysOff(background, page);
        await page.goto('https://music.video.test/');
        await activate(page, background);
    });
});

test.describe('excluding and including', () => {
    test('a video that is on turns off at once, and one still playing turns on again', async ({ page, background }) => {
        await openVideoPage(page);
        await playVideo(page);
        await expectOn(background, page);

        await setExcluded(background, ['video.test']);
        await expectOff(background, page);
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1);
        await expectStaysOff(background, page);

        await setExcluded(background, []);
        await expectOn(background, page);
        await page.keyboard.press('e');
        expect((await getVideo(page)).speed).toBe(1.25);
    });

    test('a video in an iframe turns off too, and the page lets its keys through', async ({ context, page, background }) => {
        const frame = await openBlog(context, page);
        await activate(page, background, frame.locator('#first'));
        await setExcluded(background, ['blog.test']);
        await expectOff(background, page);
        await page.locator('body').press('e');
        expect((await getVideo(frame)).speed).toBe(1);
    });

    test('a video scrolled out of view does not turn on once back', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { video_out_of_view: true } } });
        await openVideoPage(page);
        await activate(page, background);
        await page.evaluate(() => scrollTo(0, 2000));
        await expectOff(background, page);
        await setExcluded(background, ['video.test']);
        await page.evaluate(() => scrollTo(0, 0));
        await expectStaysOff(background, page);
    });

    test('clicks outside a video while excluded do not keep it off afterwards', async ({ page, background }) => {
        await setSettings(background, { activation: { turn_off_when: { click_outside_video: true } } });
        await setExcluded(background, ['video.test']);
        await openVideoPage(page);
        await playVideo(page);
        await page.click('#outside');
        await setExcluded(background, []);
        await expectOn(background, page);
    });

    test.describe('with pages kept', () => {
        test.use({ keepsPages: true });

        test('a page gone back to follows the sites excluded meanwhile', async ({ context, page, background }) => {
            await context.route('https://other.test/**', (route) => route.fulfill({
                contentType: 'text/html',
                body: '<!DOCTYPE html><title>Other</title>'
            }));
            await openVideoPage(page);
            await activate(page, background);
            await page.evaluate(() => { document.title = 'Kept'; });
            await page.goto('https://other.test/');
            await setExcluded(background, ['video.test']);
            await page.goBack({ waitUntil: 'commit' });
            await expect(page).toHaveTitle('Kept'); // not loaded again
            await expectOff(background, page);
            await expectStaysOff(background, page);
            await page.keyboard.press('e');
            expect((await getVideo(page)).speed).toBe(1);
        });
    });
});

test.describe('site button and card', () => {
    test('the button opens the card without changing anything, and Escape or a click elsewhere closes it', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page);
        const popup = await openPopup(context, background, extensionId, page);
        const button = popup.locator('#site_button');
        const card = popup.getByRole('dialog', { name: 'video.test' });
        await expect(button).toHaveAccessibleName('video.test, included');
        await expect(button.locator('.site_icon')).toHaveAttribute('data-letter', 'v');
        await expect(button.locator('img')).toBeHidden(); // the stand-in site has no icon
        await expect(card).toBeHidden();

        await button.click();
        await expect(card).toBeVisible();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(card.getByRole('switch', { name: 'Use Player Assistant on video.test' })).toBeChecked();
        await expect(popup.locator('#site_count')).toHaveText('0');

        await popup.keyboard.press('Escape');
        await expect(card).toBeHidden();
        await expect(button).toBeFocused();
        await button.click();
        await popup.click('header h1');
        await expect(card).toBeHidden();
        await button.click();
        await button.click();
        await expect(card).toBeHidden();
        expect(await getStorage(background)).toEqual({});
    });

    test('excludes the site and includes it again', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page);
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        const button = popup.locator('#site_button');
        await expect(popup.locator('#status_video')).toBeVisible();

        const site_switch = popup.locator('#site_toggle');
        await button.click();
        await site_switch.click();
        await expect(site_switch).not.toBeChecked();
        await expect(popup.locator('#site_count')).toHaveText('1');
        await expect(button).toHaveAccessibleName('video.test, excluded');
        await expect(button.locator('.site_icon')).toHaveClass(/excluded/);
        await expect(popup.locator('#status_excluded h3')).toHaveText('video.test is excluded');
        await expect.poll(() => getStorage(background)).toEqual(saved({ activation: { excluded_sites: ['video.test'] } }));
        await expectOff(background, page);
        await expect(popup.locator('#status_excluded')).toBeVisible();

        // the card stays open
        await site_switch.click();
        await expect(site_switch).toBeChecked();
        await expect(popup.locator('#site_count')).toHaveText('0');
        await expect(button.locator('.site_icon')).not.toHaveClass(/excluded/);
        await expect.poll(() => getExcluded(background)).toEqual([]);
        await expect(popup.locator('#status_empty')).toBeVisible();
    });

    test('is hidden on a page Player Assistant does not run on, and follows the tab to another site', async ({ context, page, background, extensionId }) => {
        await context.route('https://www.blog.test/**', (route) => route.fulfill({
            contentType: 'text/html',
            body: '<!DOCTYPE html><title>Blog</title>'
        }));
        await page.goto('chrome://version');
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_unavailable')).toBeVisible();
        await expect(popup.locator('#site_button')).toBeHidden();

        await openVideoPage(page);
        await expect(popup.locator('#site_name')).toHaveText('video.test', { timeout: 1500 });
        await expect(popup.locator('#site_button')).toBeVisible();
        await page.goto('https://www.blog.test/');
        await expect(popup.locator('#site_name')).toHaveText('blog.test', { timeout: 1500 });
    });

    test('shows the icon the page declares', async ({ context, page, background, extensionId }) => {
        await openVideoPage(page);
        const icon = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"/>';
        await page.evaluate((href) => {
            document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href }));
        }, icon);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#site_button img')).toBeVisible();
        await expect(popup.locator('#site_button img')).toHaveAttribute('src', icon);
    });

    test('leads to the excluded sites in the Settings, also from the Guide', async ({ context, page, background, extensionId }) => {
        await setExcluded(background, ['news.test', 'blog.test', 'music.test']);
        await openVideoPage(page);
        const popup = await openPopup(context, background, extensionId, page);
        for (const from of ['#support_tab', '#guide_button']) {
            await popup.click(from);
            await popup.click('#site_button');
            await popup.click('#site_list');
            await expect(popup.locator('#site_card')).toBeHidden();
            await expect(popup.locator('#guide_view')).toBeHidden();
            await expect(popup.locator('#settings_tab')).toHaveAttribute('aria-selected', 'true');
            await expect(popup.locator('#excluded_title')).toBeInViewport();
            await expect(popup.locator('#add_site')).toBeInViewport();
        }
    });
});

test('Status says the site is excluded, and its icon and button include it', async ({ context, page, background, extensionId }) => {
    await setExcluded(background, ['blog.test', 'video.test']);
    await openVideoPage(page);
    const popup = await openPopup(context, background, extensionId, page);
    await expect(popup.locator('#status_excluded')).toBeVisible();
    await expect(popup.locator('#status_excluded h3')).toHaveText('video.test is excluded');
    await expect(popup.locator('#status_excluded p')).toHaveText('Player Assistant still works on other sites.');
    await expect(popup.locator('#status_empty')).toBeHidden();

    // the icon, then the button below it
    await expect(popup.locator('#status_excluded').getByRole('button', { name: 'Include this site' })).toHaveCount(2);
    for (const button of await popup.locator('.include_site').all()) {
        await setExcluded(background, ['blog.test', 'video.test']);
        await popup.reload();
        await button.click();
        await expect(popup.locator('#status_empty')).toBeVisible();
        await expect(popup.locator('#status_excluded')).toBeHidden();
        await expect.poll(() => getExcluded(background)).toEqual(['blog.test']);
    }
});

test.describe('Excluded sites in the Settings', () => {
    // in a popup next to the video page
    const openSites = async (context: BrowserContext, background: Worker, extensionId: string, page: Page) => {
        await openVideoPage(page);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#site_button')).toBeVisible();
        await popup.click('#settings_tab');
        await popup.click('#activation_tab');
        return popup;
    };

    const expectSites = (popup: Page, names: string[]) => expect(popup.locator('#excluded_list .site_label')).toHaveText(names);

    const enterSite = async (popup: Page, text: string) => {
        await popup.fill('#add_name', text);
        await popup.press('#add_name', 'Enter');
    };

    test('lists the sites as added, marks the current one, and ✕ includes it', async ({ context, page, background, extensionId }) => {
        await setExcluded(background, ['news.test', 'video.test', 'blog.test']);
        const popup = await openSites(context, background, extensionId, page);
        await expectSites(popup, ['news.test', 'video.test', 'blog.test']);
        await expect(popup.locator('#excluded_list li', { has: popup.locator('.this_site') })).toHaveAttribute('data-site', 'video.test');
        await expect(popup.locator('.this_site')).toHaveText('This site');

        await popup.getByRole('button', { name: 'Include video.test' }).click();
        await expectSites(popup, ['news.test', 'blog.test']);
        await expect(popup.locator('#site_button .site_icon')).not.toHaveClass(/excluded/);
        await expect.poll(() => getExcluded(background)).toEqual(['news.test', 'blog.test']);
        await popup.getByRole('button', { name: 'Include news.test' }).click();
        await expectSites(popup, ['blog.test']);
    });

    test('Add a site offers the current site, and Add excludes it', async ({ context, page, background, extensionId }) => {
        await setExcluded(background, ['news.test']);
        const popup = await openSites(context, background, extensionId, page);
        await popup.click('#add_site');
        const input = popup.locator('#add_name');
        await expect(popup.locator('#add_site')).toBeHidden();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue('video.test');
        expect(await popup.evaluate(() => getSelection()!.toString())).toBe('video.test');

        await popup.getByRole('button', { name: 'Add', exact: true }).click();
        await expectSites(popup, ['news.test', 'video.test']);
        await expect(popup.locator('#add_form')).toBeHidden();
        await expect(popup.locator('#add_site')).toBeVisible();
        await expect(popup.locator('#site_button .site_icon')).toHaveClass(/excluded/);
        await expect.poll(() => getExcluded(background)).toEqual(['news.test', 'video.test']);

        await popup.click('#add_site');
        await expect(input).toHaveValue('');
        await expect(input).toHaveAttribute('placeholder', 'example.com');
    });

    test('Enter adds the site and leaves Add a site as it was, in sight', async ({ context, page, background, extensionId }) => {
        const sites = ['a.test', 'b.test', 'c.test', 'd.test'];
        await setExcluded(background, sites);
        const popup = await openSites(context, background, extensionId, page);
        const add = popup.locator('#add_site');
        await add.click();
        await enterSite(popup, 'news.test');
        await expectSites(popup, [...sites, 'news.test']);
        await expect(add).toBeInViewport({ ratio: 1 });
        await expect(add).not.toBeFocused();
        await expect(add).toHaveCSS('text-decoration-line', 'none');

        await popup.keyboard.press('Enter'); // no second field
        await expect(add).toBeVisible();
        await popup.keyboard.press('Shift+Tab'); // the keyboard still gets to it from there
        await expect(add).toBeFocused();
    });

    test('Escape or leaving the field adds nothing', async ({ context, page, background, extensionId }) => {
        const popup = await openSites(context, background, extensionId, page);
        await popup.click('#add_site');
        await popup.keyboard.press('Escape');
        await expect(popup.locator('#add_form')).toBeHidden();
        await expect(popup.locator('#add_site')).not.toBeFocused();
        await popup.click('#add_site');
        await popup.click('#excluded_title');
        await expect(popup.locator('#add_form')).toBeHidden();
        await expect(popup.locator('#add_site')).toBeVisible();
        expect(await getStorage(background)).toEqual({});
    });

    test('takes the site from a whole address', async ({ context, page, background, extensionId }) => {
        const popup = await openSites(context, background, extensionId, page);
        const typed = ['https://www.Example.com/watch?v=1', 'music.example.com', ' news.example.net/today ', 'localhost:3000', '192.168.1.20'];
        for (const text of typed) {
            await popup.click('#add_site');
            await enterSite(popup, text);
            await expect(popup.locator('#add_site')).toBeVisible();
        }
        const names = ['example.com', 'music.example.com', 'news.example.net', 'localhost', '192.168.1.20'];
        await expectSites(popup, names);
        await expect.poll(() => getExcluded(background)).toEqual(names);
    });

    test('refuses text that is not a site, and keeps it', async ({ context, page, background, extensionId }) => {
        const popup = await openSites(context, background, extensionId, page);
        const hint = popup.locator('#add_hint');
        await popup.click('#add_site');
        for (const text of ['not a site', 'youtube', '', 'chrome://version', '*.example.com']) {
            await enterSite(popup, text);
            await expect(hint).toHaveText('Enter a site, such as example.com');
            await expect(hint).toBeVisible();
            await expect(popup.locator('#add_name')).toHaveValue(text);
            await expect(popup.locator('#add_name')).toHaveClass('refused');
        }
        await popup.locator('#add_name').pressSequentially('a');
        await expect(hint).toBeHidden();
        expect(await getStorage(background)).toEqual({});
    });

    test('highlights a site that is in the list already', async ({ context, page, background, extensionId }) => {
        await setExcluded(background, ['news.test', 'blog.test']);
        const popup = await openSites(context, background, extensionId, page);
        await popup.click('#add_site');
        await enterSite(popup, 'www.news.test');
        await expect(popup.locator('#excluded_list li.found')).toHaveAttribute('data-site', 'news.test');
        await expectSites(popup, ['news.test', 'blog.test']);
        await expect(popup.locator('#add_name')).toHaveValue('www.news.test');
    });

    test('takes a site back out that Chrome refuses to save', async ({ context, page, background, extensionId }) => {
        const popup = await openSites(context, background, extensionId, page);
        await popup.evaluate(() => {
            chrome.storage.sync.set = () => Promise.reject(new Error('refused'));
        });
        await popup.click('#add_site');
        await enterSite(popup, 'news.test');
        await expect(popup.locator('#add_name')).toHaveClass('refused');
        await expect(popup.locator('#add_name')).toHaveValue('news.test');
        await expectSites(popup, []);
    });
});
