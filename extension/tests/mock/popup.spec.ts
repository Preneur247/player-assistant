// The popup (popup/): the header, the Status, Settings and Support tabs with one main area shown at a time,
// the Status of the controlled video, the Settings in their categories, the Guide shown from the ? button, and the footer
// with the version. The details the content script gives the Status (content/controls/status.ts) are tested here too;
// the excluded sites are in excluded-sites.spec.ts.
import type { BrowserContext, Page, Worker } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Status } from '../../src/shared/messages.ts';
import type { Settings } from '../../src/shared/settings.ts';
import { test, expect, activate, askStatus, getStorage, getVideo, openPopup, openVideoPage, playVideo, saved, setSettings, setVideo, waitForMedia, DIST, VIDEO_SITE } from '../fixtures.ts';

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
    await expect(popup.locator('header h1')).toHaveText('Player Assistant');
    await expect(popup.locator('header > img')).toHaveJSProperty('complete', true);
    expect(await popup.locator('header > img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const tabs = popup.locator('nav').getByRole('tab');
    await expect(tabs).toHaveText(['Status', 'Settings', 'Support']);

    // the tabs share the width equally
    const widths = await tabs.evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().width));
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);

    const { version } = JSON.parse(readFileSync(path.join(DIST, 'manifest.json'), 'utf8'));
    await expect(popup.locator('#version')).toHaveText('v' + version);
    await expect(popup.locator('#guide_button')).toHaveText('?');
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

// hovers over each button and link in sight in the area; a selected tab and a disabled control stay the same
const expectHoverFeedback = async (popup: Page, area = 'body') => {
    const getLook = (element: Element) => {
        const { backgroundColor, borderColor, boxShadow, color } = getComputedStyle(element);
        return [backgroundColor, borderColor, boxShadow, color].join(' ');
    };
    for (const button of await popup.locator(area).locator('button:visible, a:visible').all()) {
        const name = await button.evaluate((element) => element.outerHTML.slice(0, 80));
        const stays = await button.evaluate((element) => element.matches(':disabled, [aria-selected="true"]'));
        await popup.mouse.move(0, 0);
        const look = await button.evaluate(getLook);
        await button.hover({ force: true });
        if (stays) expect(await button.evaluate(getLook), name).toBe(look);
        else await expect.poll(() => button.evaluate(getLook), name).not.toBe(look);
        await popup.mouse.move(0, 0);
        await expect.poll(() => button.evaluate(getLook), name).toBe(look);
    }
};

test('every button and link responds to the pointer', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await popup.addStyleTag({ content: '* { transition: none !important; }' });
    await expect(popup.locator('#status_empty')).toBeVisible();
    await expectHoverFeedback(popup);
    await popup.click('#support_tab');
    await expectHoverFeedback(popup);
    await popup.click('#guide_button');
    await expectHoverFeedback(popup);
    await popup.click('#guide_back');

    await popup.click('#settings_tab');
    await expectHoverFeedback(popup);
    await popup.click('#activation_tab');
    await expectHoverFeedback(popup);
    await popup.click('#click_outside_video'); // one on, one off
    await expectHoverFeedback(popup);
    await popup.click('#add_site');
    await popup.click('#add_form button');
    await expect(popup.locator('#excluded_list li')).toHaveCount(1);
    await expectHoverFeedback(popup);
    await popup.click('#add_site');
    await expectHoverFeedback(popup);

    // the site is excluded now
    await popup.click('#site_button');
    await expectHoverFeedback(popup, 'header'); // the card is over the tabs
    await popup.keyboard.press('Escape');
    await popup.click('#status_tab');
    await expectHoverFeedback(popup);
    await popup.locator('#status_excluded .status_button').click();
    await popup.click('#site_button');
    await expectHoverFeedback(popup, 'header'); // the card is over the tabs
});

// Chrome keeps the popup within 600 px, so its default zoom leaves it fewer CSS pixels
for (const [zoom, height] of [['125%', 480], ['150%', 400]] as const) {
    test(`keeps the footer in sight at ${zoom} zoom, and scrolls to the end of every tab and the Guide`, async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await popup.setViewportSize({
            width: 400,
            height
        });

        const expectFits = async (area: string, last: string) => {
            // the space around the area is kept below its last row
            const space = await popup.locator(area).evaluate((area, last) => {
                area.scrollTop = area.scrollHeight;
                return area.getBoundingClientRect().bottom - [...area.querySelectorAll(last)].at(-1)!.getBoundingClientRect().bottom;
            }, last);
            expect(space).toBeGreaterThanOrEqual(13);
            await expect(popup.locator(last).last()).toBeInViewport({ ratio: 1 });
            await expect(popup.locator('footer')).toBeInViewport({ ratio: 1 });
            expect(await popup.evaluate(() => document.documentElement.scrollHeight)).toBe(height); // only the area scrolls
        };

        await expect(popup.locator('#status_video')).toBeVisible();
        await expectFits('main', '.playback');
        for (const row of await popup.locator('.row').all()) expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(34);
        await popup.click('#settings_tab');
        await expectFits('main', '#general .set_box');
        await popup.click('#activation_tab');
        await expectFits('main', '#add_site');
        await popup.click('#support_tab');
        await expectFits('main', '.help_list');
        for (const row of await popup.locator('.help_row').all()) expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(36);
        await popup.click('#guide_button');
        await expectFits('.guide_content', '.shortcut');
    });
}

test.describe('Guide', () => {
    // the Guide's amounts for seeking, speed and volume
    const getAmounts = (popup: Page) => popup.locator('[data-step]').allTextContents();

    test('opens from the ? button, and Back returns to the tab selected before', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        const guide_button = popup.locator('#guide_button');
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
        await popup.click('#settings_tab');
        await guide_button.click();
        await expect(guide_button).toHaveAttribute('aria-pressed', 'true');
        await expect(popup.locator('#guide_view')).toBeVisible();
        await expect(popup.locator('#guide_view h2')).toHaveText('Guide');
        await expect(popup.locator('nav')).toBeHidden();
        await expect(popup.locator('header')).toBeVisible();
        await expect(popup.locator('footer')).toBeVisible();

        await popup.click('#guide_back');
        await expect(popup.locator('#guide_view')).toBeHidden();
        await expect(popup.locator('nav')).toBeVisible();
        await expectSelected(popup, 'settings');
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
    });

    test('a second click on ? closes it, back to the tab selected before', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        const guide_button = popup.locator('#guide_button');
        await popup.click('#settings_tab');
        await guide_button.click();
        await expect(popup.locator('#guide_view')).toBeVisible();
        await guide_button.click();
        await expect(popup.locator('#guide_view')).toBeHidden();
        await expect(popup.locator('nav')).toBeVisible();
        await expectSelected(popup, 'settings');
        await expect(guide_button).toHaveAttribute('aria-pressed', 'false');
    });

    test('gives the three How to use steps in order', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.locator('#guide_button').click();
        await expect(popup.locator('.steps > li h4')).toHaveText(['Pin to toolbar', 'Turn it on', 'Press any shortcut']);
        // the Video playing setting can change it
        await expect(popup.locator('.steps')).toContainText('By default, it turns on when a video starts playing');
    });

    test('lists every shortcut key', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.locator('#guide_button').click();
        const keys = new Set(await popup.locator('#guide_view kbd').allTextContents());
        for (const key of ['Space', 'A', 'D', 'Home', 'End', '0', '9', 'Q', 'E', 'R', 'S', 'W', 'M', 'F', 'N', 'C']) {
            expect(keys, key).toContain(key);
        }
    });

    test('gives the default amounts when no step is stored', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        expect(await getAmounts(popup)).toEqual(['5', '0.25', '10']);
    });

    test('gives the stored steps as its amounts', async ({ context, page, background, extensionId }) => {
        await setSettings(background, {
            shortcut: {
                steps: {
                    time: 10,
                    speed: 0.5,
                    volume: 20
                }
            }
        });
        const popup = await openPopup(context, background, extensionId, page);
        await expect.poll(() => getAmounts(popup)).toEqual(['10', '0.5', '20']);
    });
});

test.describe('Settings', () => {
    const FIELDS = ['#time_step', '#speed_step', '#volume_step'];

    // the Settings tab of a popup next to the video page
    const openSettings = async (context: BrowserContext, background: Worker, extensionId: string, page: Page) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.click('#settings_tab');
        return popup;
    };

    // types `text` into the field and presses Enter, as the user does
    const enterStep = async (popup: Page, field: string, text: string) => {
        await popup.locator(field).fill(text);
        await popup.locator(field).press('Enter');
    };

    const expectFields = async (popup: Page, values: string[]) => {
        for (const [i, field] of FIELDS.entries()) await expect(popup.locator(field)).toHaveValue(values[i]);
    };

    test('shows the shortcut steps, the defaults for those not stored', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { shortcut: { steps: { time: 8 } } });
        const popup = await openSettings(context, background, extensionId, page);
        await expect(popup.locator('#settings label[for$="_step"]')).toHaveText(['Time', 'Speed', 'Volume']);
        await expectFields(popup, ['8', '0.25', '10']);
        await expect(popup.locator('#settings .unit')).toHaveText(['s', 'x', '%']);
    });

    test('shows one category at a time, each without scrolling, and keeps it selected', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await expect(popup.locator('#settings').getByRole('tab')).toHaveText(['General', 'Activation']);
        await expect(popup.locator('#general')).toBeVisible();
        for (const name of ['general', 'activation', 'general', 'activation']) {
            await popup.click(`#${name}_tab`);
            await expect(popup.locator('#general:visible, #activation:visible')).toHaveAttribute('id', name);
            await expect(popup.locator('#settings [aria-selected="true"]')).toHaveAttribute('id', `${name}_tab`);
            expect(await popup.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight), name).toBe(0);
        }
        await expect(popup.locator('#general .set_title')).toHaveText(['Shortcut steps', 'Display']);
        await expect(popup.locator('#activation .set_title')).toHaveText(['Turn on when', 'Turn off when', 'Excluded sites']);

        // after another tab, and after the Guide
        await popup.click('#status_tab');
        await expectSelected(popup, 'status');
        await popup.click('#settings_tab');
        await expect(popup.locator('#activation')).toBeVisible();
        await popup.click('#guide_button');
        await expect(popup.locator('#activation')).toBeHidden();
        await popup.click('#guide_back');
        await expect(popup.locator('#activation')).toBeVisible();
    });

    test('Enter saves the typed shortcut step, and the shortcuts and the Guide use it at once', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openSettings(context, background, extensionId, page);
        await enterStep(popup, '#time_step', '12');
        await enterStep(popup, '#speed_step', '0.5');
        await enterStep(popup, '#volume_step', '25');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 12,
                    speed: 0.5,
                    volume: 25
                }
            }
        }));
        await popup.locator('#guide_button').click();
        await expect(popup.locator('[data-step]')).toHaveText(['12', '0.5', '25']);

        await page.bringToFront();
        await setVideo(page, { volume: 0.5 });
        for (const key of ['d', 'e', 'w']) await page.keyboard.press(key);
        expect(await getVideo(page)).toMatchObject({
            time: 12,
            speed: 1.5,
            volume: 75
        });
    });

    test('leaving a field saves it', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.locator('#speed_step').fill('0.5');
        await popup.locator('#speed_step').press('Tab');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 5,
                    speed: 0.5,
                    volume: 10
                }
            }
        }));
    });

    test('a shortcut step above its maximum is saved as the maximum, and the volume as a whole percent', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await enterStep(popup, '#time_step', '99999');
        await enterStep(popup, '#speed_step', '17');
        await enterStep(popup, '#volume_step', '5.5');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 99999,
                    speed: 16,
                    volume: 6
                }
            }
        }));
        await expectFields(popup, ['99999', '16', '6']);
    });

    test('the smallest shortcut steps are 0.001 seconds, 0.001x and 1%', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        for (const field of FIELDS) await enterStep(popup, field, '0.001');
        await expectFields(popup, ['0.001', '0.001', '10']);
        await enterStep(popup, '#volume_step', '1');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 0.001,
                    speed: 0.001,
                    volume: 1
                }
            }
        }));
    });

    test('unusable input puts the current shortcut step back and saves nothing', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { shortcut: { steps: { time: 7 } } });
        const popup = await openSettings(context, background, extensionId, page);
        for (const text of ['0', '-1', 'abc', '', '123456', '12abc', '1e3', '1e-7', '0.0000001', '0.0001']) {
            await enterStep(popup, '#time_step', text);
            await expect(popup.locator('#time_step')).toHaveValue('7');
        }
        expect(await getStorage(background)).toEqual({ settings: { shortcut: { steps: { time: 7 } } } });
    });

    test('− and + step by 5 seconds, 0.25x and 5%', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.locator('[data-key="time"] .step_up').click();
        await popup.locator('[data-key="speed"] .step_up').click();
        await popup.locator('[data-key="volume"] .step_down').click();
        await expectFields(popup, ['10', '0.5', '5']);
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 10,
                    speed: 0.5,
                    volume: 5
                }
            }
        }));
    });

    test('− and + go to the next multiple when the step is between two', async ({ context, page, background, extensionId }) => {
        const typed = {
            shortcut: {
                steps: {
                    time: 6,
                    speed: 0.3,
                    volume: 12
                }
            }
        };
        await setSettings(background, typed);
        const popup = await openSettings(context, background, extensionId, page);
        await expectFields(popup, ['6', '0.3', '12']);
        for (const button of await popup.locator('.step_up').all()) await button.click();
        await expectFields(popup, ['10', '0.5', '15']);
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 10,
                    speed: 0.5,
                    volume: 15
                }
            }
        }));

        await setSettings(background, typed);
        await popup.reload();
        await popup.locator('#settings_tab').click();
        await expectFields(popup, ['6', '0.3', '12']);
        for (const button of await popup.locator('.step_down').all()) await button.click();
        await expectFields(popup, ['5', '0.25', '10']);
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 5,
                    speed: 0.25,
                    volume: 10
                }
            }
        }));
    });

    test('below 5 seconds, 0.25x and 5%, − and + change the first digit by one, down to the smallest step', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        // the step after every click, until one leaves it as it is
        const clickThrough = (key: string, button: string, last: string) =>
            popup.locator(`[data-key="${key}"]`).evaluate((stepper, { button, last }) => {
                const input = stepper.querySelector('input')!;
                const steps: string[] = [];
                while (input.value != last && steps.length < 50) {
                    stepper.querySelector<HTMLElement>(button)!.click();
                    steps.push(input.value);
                }
                return steps;
            }, { button, last });

        const hundredths = ['0.09', '0.08', '0.07', '0.06', '0.05', '0.04', '0.03', '0.02', '0.01'];
        const thousandths = ['0.009', '0.008', '0.007', '0.006', '0.005', '0.004', '0.003', '0.002', '0.001'];
        const tenths = ['0.9', '0.8', '0.7', '0.6', '0.5', '0.4', '0.3', '0.2', '0.1'];
        const speeds = ['0.2', '0.1', ...hundredths, ...thousandths];
        expect(await clickThrough('speed', '.step_down', '0.001')).toEqual(speeds);
        expect(await clickThrough('speed', '.step_up', '0.5')).toEqual([...speeds.slice(0, -1).reverse(), '0.25', '0.5']);
        expect(await clickThrough('time', '.step_down', '0.001')).toEqual(['4', '3', '2', '1', ...tenths, ...hundredths, ...thousandths]);
        expect(await clickThrough('volume', '.step_down', '1')).toEqual(['5', '4', '3', '2', '1']);
    });

    test('a saved step shows a ✓ for a moment, and a refused one shakes', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { shortcut: { steps: { volume: 1 } } });
        const popup = await openSettings(context, background, extensionId, page);
        const speed = popup.locator('[data-key="speed"]');
        const volume = popup.locator('[data-key="volume"]');

        await enterStep(popup, '#speed_step', '0.5');
        await expect(speed).toHaveClass('stepper saved');
        await expect(speed).toHaveClass('stepper');
        await enterStep(popup, '#speed_step', '1e-7');
        await expect(speed).toHaveClass('stepper refused');
        await expect(speed).toHaveClass('stepper');
        await expectFields(popup, ['5', '0.5', '1']);

        await volume.locator('.step_down').click();
        await expect(volume).toHaveClass('stepper refused');
        await expectFields(popup, ['5', '0.5', '1']);
        await volume.locator('.step_up').click();
        await expect(volume).toHaveClass('stepper saved');
        await expectFields(popup, ['5', '0.5', '2']);
    });

    test.describe('scrolling over a step', () => {
        const NOTCH = 100; // px a mouse wheel scrolls per notch

        // the Settings tab, recording the steps at every save in `saves`
        const openScrollable = async (context: BrowserContext, background: Worker, extensionId: string, page: Page) => {
            const popup = await openSettings(context, background, extensionId, page);
            await popup.bringToFront();
            await popup.evaluate(() => {
                const saves: unknown[] = [];
                Object.assign(window, { saves });
                chrome.storage.sync.onChanged.addListener((changes) => {
                    saves.push((changes.settings.newValue as Settings).shortcut.steps);
                });
            });
            return popup;
        };

        const getSaves = (popup: Page) => popup.evaluate(() => (window as unknown as { saves: unknown[] }).saves);

        const scroll = async (popup: Page, key: string, distance: number) => {
            await popup.locator(`[data-key="${key}"]`).hover();
            await popup.mouse.wheel(0, distance);
        };

        // wheel events sent in one go, so no pause between them ends the scroll
        const scrollBy = (popup: Page, key: string, distances: number[]) =>
            popup.locator(`[data-key="${key}"]`).evaluate((stepper, distances) => {
                const input = stepper.querySelector('input')!;
                return distances.map((deltaY) => {
                    stepper.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
                    return input.value;
                });
            }, distances);

        test('up raises it and down lowers it, by the amounts of + and −, and saves it', async ({ context, page, background, extensionId }) => {
            const popup = await openScrollable(context, background, extensionId, page);
            await scroll(popup, 'time', -NOTCH);
            await expect(popup.locator('#time_step')).toHaveValue('10');
            await scroll(popup, 'speed', -NOTCH);
            await expect(popup.locator('#speed_step')).toHaveValue('0.5');
            await scroll(popup, 'volume', NOTCH);
            await expectFields(popup, ['10', '0.5', '5']);
            await expect(popup.locator('[data-step]')).toHaveText(['10', '0.5', '5']);
            await expect.poll(() => getStorage(background)).toEqual(saved({
                shortcut: {
                    steps: {
                        time: 10,
                        speed: 0.5,
                        volume: 5
                    }
                }
            }));
        });

        test('changes it at the first small movement, then every 60 pixels', async ({ context, page, background, extensionId }) => {
            const popup = await openScrollable(context, background, extensionId, page);
            expect(await scrollBy(popup, 'time', [-4, -28, -28, -4])).toEqual(['10', '10', '10', '15']);
        });

        test('saves only the last step of a scroll', async ({ context, page, background, extensionId }) => {
            const popup = await openScrollable(context, background, extensionId, page);
            expect(await scrollBy(popup, 'volume', Array(6).fill(-NOTCH))).toEqual(['15', '20', '25', '30', '35', '40']);
            await expect.poll(() => getSaves(popup)).toEqual([{ time: 5, speed: 0.25, volume: 40 }]);
        });

        test('stops at the smallest and the largest step', async ({ context, page, background, extensionId }) => {
            await setSettings(background, {
                shortcut: {
                    steps: {
                        time: 0.001,
                        volume: 95
                    }
                }
            });
            const popup = await openScrollable(context, background, extensionId, page);
            await expectFields(popup, ['0.001', '0.25', '95']);
            expect(await scrollBy(popup, 'time', [NOTCH, NOTCH])).toEqual(['0.001', '0.001']);
            expect(await scrollBy(popup, 'volume', [-NOTCH, -NOTCH])).toEqual(['100', '100']);
            await expect(popup.locator('[data-key="volume"]')).toHaveClass('stepper saved');
            await expect(popup.locator('[data-key="time"]')).toHaveClass('stepper');
            await expect.poll(() => getSaves(popup)).toEqual([{ time: 0.001, speed: 0.25, volume: 100 }]);
        });

        test('goes on from a typed value, and changes nothing elsewhere', async ({ context, page, background, extensionId }) => {
            const popup = await openScrollable(context, background, extensionId, page);
            await popup.locator('#time_step').fill('12');
            await scroll(popup, 'time', -NOTCH);
            await expect(popup.locator('#time_step')).toHaveValue('15');
            await expect.poll(() => getStorage(background)).toEqual(saved({
                shortcut: {
                    steps: {
                        time: 15,
                        speed: 0.25,
                        volume: 10
                    }
                }
            }));

            await popup.locator('#reset_steps').hover();
            await popup.mouse.wheel(0, -NOTCH);
            await popup.waitForTimeout(400);
            expect(await getStorage(background)).toEqual(saved({
                shortcut: {
                    steps: {
                        time: 15,
                        speed: 0.25,
                        volume: 10
                    }
                }
            }));
        });
    });

    test('Reset to defaults saves and shows 5, 0.25 and 10', async ({ context, page, background, extensionId }) => {
        await setSettings(background, {
            shortcut: {
                steps: {
                    time: 12,
                    speed: 0.5,
                    volume: 25
                }
            }
        });
        const popup = await openSettings(context, background, extensionId, page);
        await expectFields(popup, ['12', '0.5', '25']);
        await popup.getByRole('button', { name: 'Reset to defaults' }).click();
        await expect(popup.locator('.stepper')).toHaveClass(Array(3).fill('stepper saved'));
        await expectFields(popup, ['5', '0.25', '10']);
        await expect.poll(() => getStorage(background)).toEqual(saved({
            shortcut: {
                steps: {
                    time: 5,
                    speed: 0.25,
                    volume: 10
                }
            }
        }));
    });

    test('a setting Chrome refuses to save goes back to the stored one, and a step shows as refused', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { shortcut: { steps: { time: 7 } } });
        const popup = await openSettings(context, background, extensionId, page);
        await expectFields(popup, ['7', '0.25', '10']);
        await popup.evaluate(() => {
            chrome.storage.sync.set = () => Promise.reject(new Error('refused'));
        });
        const time = popup.locator('[data-key="time"]');

        await time.locator('.step_up').click();
        await expect(time).toHaveClass('stepper refused');
        await expectFields(popup, ['7', '0.25', '10']);
        await expect(time).toHaveClass('stepper');

        await enterStep(popup, '#time_step', '12');
        await expect(time).toHaveClass('stepper refused');
        await expectFields(popup, ['7', '0.25', '10']);
        await expect(time).toHaveClass('stepper');

        await time.hover();
        await popup.mouse.wheel(0, -100);
        await expect(time).toHaveClass('stepper refused');
        await expectFields(popup, ['7', '0.25', '10']);

        await popup.locator('#reset_steps').click();
        await expect(popup.locator('.stepper')).toHaveClass(Array(3).fill('stepper refused'));
        await expectFields(popup, ['7', '0.25', '10']);
        await expect(popup.locator('[data-step]')).toHaveText(['7', '0.25', '10']);

        await popup.click('#activation_tab');
        await popup.locator('#video_out_of_view').click();
        await expect(popup.locator('#video_out_of_view')).toHaveAttribute('aria-checked', 'false');
        await popup.locator('#auto_on').click();
        await popup.getByRole('menuitemradio', { name: 'Off' }).click();
        await expect(popup.locator('#auto_on_value')).toHaveText('Any Video');
    });

    test('the menu opens with a check on the chosen option, and choosing one closes it', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.click('#activation_tab');
        const button = popup.locator('#auto_on');
        const menu = popup.locator('#auto_on_menu');

        await button.click();
        await expect(menu).toBeVisible();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(menu.getByRole('menuitemradio')).toHaveText(['Off', 'Any Video', 'With Sound']);
        await expect(menu.getByRole('menuitemradio', { name: 'Any Video' })).toHaveAttribute('aria-checked', 'true');
        await expect(menu.getByRole('menuitemradio', { name: 'Any Video' })).toBeFocused();

        await menu.getByRole('menuitemradio', { name: 'With Sound' }).click();
        await expect(menu).toBeHidden();
        await expect(button).toHaveText('With Sound');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        await expect.poll(() => getStorage(background)).toEqual(saved({
            activation: {
                turn_on_when: {
                    click_video: true,
                    video_playing: 'sound'
                }
            }
        }));
    });

    test('the Turn off when switches show the stored settings', async ({ context, page, background, extensionId }) => {
        await setSettings(background, {
            activation: {
                turn_off_when: {
                    video_out_of_view: true,
                    click_outside_video: false
                }
            }
        });
        const popup = await openSettings(context, background, extensionId, page);
        await popup.click('#activation_tab');
        await expect(popup.locator('#video_out_of_view')).toHaveAttribute('aria-checked', 'true');
        await expect(popup.locator('#click_outside_video')).toHaveAttribute('aria-checked', 'false');
    });

    test('a setting its stored group does not have shows its default', async ({ context, page, background, extensionId }) => {
        await setSettings(background, {
            shortcut: {
                steps: {
                    time: 8
                }
            },
            activation: {
                turn_off_when: {
                    video_out_of_view: true
                }
            }
        });
        const popup = await openSettings(context, background, extensionId, page);
        await expectFields(popup, ['8', '0.25', '10']);
        await expect(popup.locator('#video_out_of_view')).toHaveAttribute('aria-checked', 'true');
        await expect(popup.locator('#click_outside_video')).toHaveAttribute('aria-checked', 'false');
    });

    test('a change before the stored settings are read does not replace them', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { shortcut: { steps: { time: 8 } } });
        const popup = await openPopup(context, background, extensionId, page);
        await popup.addInitScript(() => {
            const get = chrome.storage.sync.get.bind(chrome.storage.sync) as (key: string) => Promise<object>;
            const read = new Promise((resolve) => { Object.assign(window, { read: resolve }); });
            chrome.storage.sync.get = ((key: string) => read.then(() => get(key))) as typeof chrome.storage.sync.get;
        });
        await popup.reload();
        await popup.click('#settings_tab');
        await popup.click('#activation_tab');
        await popup.click('#video_out_of_view');
        await popup.evaluate(() => (window as unknown as { read: () => void }).read());
        await expect(popup.locator('#video_out_of_view')).toHaveAttribute('aria-checked', 'false');
        await expect(popup.locator('#time_step')).toHaveValue('8');
        expect(await getStorage(background)).toEqual({ settings: { shortcut: { steps: { time: 8 } } } });
    });

    test('the menu button shows the stored option', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { activation: { turn_on_when: { video_playing: 'off' } } });
        const popup = await openSettings(context, background, extensionId, page);
        await popup.click('#activation_tab');
        await expect(popup.locator('#auto_on')).toHaveText('Off');
        await popup.locator('#auto_on').click();
        await expect(popup.getByRole('menuitemradio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true');
    });

    test('a menu opens over its button in the same place, with the chosen option in red, whichever it is', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.setViewportSize({
            width: 400,
            height: 560
        });
        const RED = 'rgb(232, 20, 28)';
        for (const [tab, name] of [['general', 'theme'], ['general', 'language'], ['activation', 'auto_on']]) {
            await popup.click(`#${tab}_tab`);
            const [button, menu] = [popup.locator('#' + name), popup.locator(`#${name}_menu`)];
            const options = menu.locator('button');
            for (const option of await options.all()) {
                await button.click();
                await option.click();
                await button.click();
                const [over, first] = [(await button.boundingBox())!, (await options.first().boundingBox())!];
                expect(first.y + first.height / 2).toBeCloseTo(over.y + over.height / 2, 0);
                await expect(option).toHaveAttribute('aria-checked', 'true');
                await expect(option).toBeFocused();
                await expect(option).toHaveCSS('background-color', RED);
                expect(await popup.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight)).toBe(0);

                // then only the one the pointer moves to
                for (const [i, hovered] of (await options.all()).entries()) {
                    await hovered.hover({ position: { x: 5, y: 5 } });
                    for (const [j, each] of (await options.all()).entries()) {
                        if (i == j) await expect(each).toHaveCSS('background-color', RED);
                        else await expect(each).not.toHaveCSS('background-color', RED);
                    }
                }
                await popup.keyboard.press('Escape');
            }
        }
    });

    test('the options of a menu fill it up to its border', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        for (const [tab, name] of [['general', 'theme'], ['general', 'language'], ['activation', 'auto_on']]) {
            await popup.click(`#${tab}_tab`);
            await popup.click('#' + name);
            const gaps = await popup.locator(`#${name}_menu`).evaluate((menu) => {
                const { left, right, top, bottom } = menu.getBoundingClientRect();
                const [first, last] = [menu.firstElementChild!, menu.lastElementChild!].map((option) => option.getBoundingClientRect());
                return [first.left - left, right - first.right, first.top - top, bottom - last.bottom];
            });
            for (const gap of gaps) expect(gap).toBeLessThanOrEqual(1);
            await popup.keyboard.press('Escape');
        }
    });

    test('Escape, a click outside or Tab out of the menu closes it without a change', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.click('#activation_tab');
        const button = popup.locator('#auto_on');
        const menu = popup.locator('#auto_on_menu');

        await button.click();
        await popup.keyboard.press('Escape');
        await expect(menu).toBeHidden();
        await expect(button).toBeFocused();

        await button.click();
        await popup.locator('#activation .set_title').first().click();
        await expect(menu).toBeHidden();

        await button.click();
        for (let i = 0; i < 3; i++) await popup.keyboard.press('Tab'); // past With Sound
        await expect(menu).toBeHidden();
        await expect(button).toHaveText('Any Video');
    });

    test('the Turn off when switches turn on and off and are stored; the Turn on when switch stays on', async ({ context, page, background, extensionId }) => {
        const popup = await openSettings(context, background, extensionId, page);
        await popup.click('#activation_tab');
        const scroll_switch = popup.locator('#video_out_of_view');
        await scroll_switch.click();
        await expect(scroll_switch).toHaveAttribute('aria-checked', 'true');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            activation: {
                turn_off_when: {
                    click_outside_video: false,
                    video_out_of_view: true
                }
            }
        }));
        await scroll_switch.click();
        await expect(scroll_switch).toHaveAttribute('aria-checked', 'false');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            activation: {
                turn_off_when: {
                    click_outside_video: false,
                    video_out_of_view: false
                }
            }
        }));
        const click_switch = popup.locator('#click_outside_video');
        await expect(click_switch).toHaveAttribute('aria-checked', 'false');
        await click_switch.click();
        await expect(click_switch).toHaveAttribute('aria-checked', 'true');
        await expect.poll(() => getStorage(background)).toEqual(saved({
            activation: {
                turn_off_when: {
                    click_outside_video: true,
                    video_out_of_view: false
                }
            }
        }));
        const always_on = popup.locator('.set_row', { hasText: 'You click a video' }).locator('.switch');
        await expect(always_on).toBeDisabled();
        await expect(always_on).toHaveAttribute('aria-checked', 'true');
    });
});

test.describe('Theme', () => {
    const LIGHT = 'rgb(255, 255, 255)';
    const DARK = 'rgb(28, 28, 30)';

    const expectLook = (popup: Page, color: string) => expect(popup.locator('body')).toHaveCSS('background-color', color);

    const chooseTheme = async (popup: Page, name: string) => {
        await popup.click('#theme');
        await popup.locator('#theme_menu').getByRole('menuitemradio', { name }).click();
    };

    test('is light until Dark is chosen, whatever the system has', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.emulateMedia({ colorScheme: 'dark' });
        await popup.click('#settings_tab');
        await expect(popup.locator('#theme_menu [role="menuitemradio"]')).toHaveText(['Light', 'Dark']);
        await expect(popup.locator('#theme')).toHaveText('Light');
        await expectLook(popup, LIGHT);

        await chooseTheme(popup, 'Dark');
        await expect(popup.locator('#theme_menu')).toBeHidden();
        await expect(popup.locator('#theme')).toHaveText('Dark');
        await expectLook(popup, DARK);
        await expect.poll(() => getStorage(background)).toEqual(saved({ display: { theme: 'dark' } }));
        await popup.emulateMedia({ colorScheme: 'light' });
        await expectLook(popup, DARK);
        await chooseTheme(popup, 'Light');
        await expectLook(popup, LIGHT);
    });

    test('opens in the chosen look, before the stored settings are read', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { display: { theme: 'dark' } });
        const popup = await openPopup(context, background, extensionId, page);
        await expectLook(popup, DARK);
        await popup.addInitScript(() => {
            chrome.storage.sync.get = () => new Promise<never>(() => {}); // never read
        });
        await popup.reload();
        await expectLook(popup, DARK);
        await expect(popup.locator('#theme_value')).toHaveText('Dark');
    });

    test('shows the stored look again when Chrome refuses to save the chosen one', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.click('#settings_tab');
        await popup.evaluate(() => {
            chrome.storage.sync.set = () => Promise.reject(new Error('refused'));
        });
        await chooseTheme(popup, 'Dark');
        await expect(popup.locator('#theme')).toHaveText('Light');
        await expectLook(popup, LIGHT);
    });

    test('text keeps a readable contrast in the dark', async ({ context, page, background, extensionId }) => {
        await setSettings(background, { activation: { excluded_sites: ['blog.test'] }, display: { theme: 'dark' } });
        const popup = await openPopup(context, background, extensionId, page);
        await expectLook(popup, DARK);

        // the texts in sight with less than 4.5:1 to the color behind them
        const getFaint = () => popup.evaluate(() => {
            const parse = (color: string) => color.match(/[\d.]+/g)!.map(Number);
            const getLuminance = (color: number[]) => {
                const [r, g, b] = color.map((value) => (value / 255 <= .03928 ? value / 255 / 12.92 : ((value / 255 + .055) / 1.055) ** 2.4));
                return .2126 * r + .7152 * g + .0722 * b;
            };
            const getBack = (element: Element | null): number[] => {
                for (let at = element; at; at = at.parentElement) {
                    const [r, g, b, a = 1] = parse(getComputedStyle(at).backgroundColor);
                    if (a == 1) return [r, g, b];
                }
                return [255, 255, 255];
            };
            return [...document.querySelectorAll<HTMLElement>('body *')].filter((element) => {
                const has_text = [...element.childNodes].some((node) => node.nodeType == Node.TEXT_NODE && node.textContent!.trim());
                if (!has_text || !element.checkVisibility() || element.closest('header h1, .site_icon')) return false;
                const [text, back] = [parse(getComputedStyle(element).color).slice(0, 3), getBack(element)].map(getLuminance);
                return (Math.max(text, back) + .05) / (Math.min(text, back) + .05) < 4.5;
            }).map((element) => element.outerHTML.slice(0, 100));
        });
        await expect.poll(getFaint).toEqual([]);
        await popup.click('#site_button');
        await expect.poll(getFaint).toEqual([]);
        await popup.keyboard.press('Escape');
        await popup.click('#support_tab');
        await expect.poll(getFaint).toEqual([]);
        await popup.click('#settings_tab');
        await expect.poll(getFaint).toEqual([]);
        await popup.click('#activation_tab');
        await expect.poll(getFaint).toEqual([]);
        await popup.click('#auto_on');
        await expect.poll(getFaint).toEqual([]);
        await popup.keyboard.press('Escape');
        await popup.click('#guide_button');
        await expect.poll(getFaint).toEqual([]);
    });
});

test.describe('Support', () => {
    const openSupport = async (...args: Parameters<typeof openPopup>) => {
        const popup = await openPopup(...args);
        await popup.click('#support_tab');
        return popup;
    };

    test('shows the tip card and the four ways to help, filling the tab without scrolling', async ({ context, page, background, extensionId }) => {
        const popup = await openSupport(context, background, extensionId, page);
        await expect(popup.locator('.tip_card h3')).toHaveText('Enjoying Player Assistant?');
        await expect(popup.locator('.tip_card p')).toHaveText('It\'s free and open sourceA small tip keeps it going');
        await expect(popup.locator('#tip_link')).toHaveText('Support me on Ko-fi');
        await expect(popup.locator('#tip_link img')).toHaveAttribute('src', 'https://storage.ko-fi.com/cdn/cup-border.png');
        await expect(popup.locator('.help_row')).toHaveText([
            'Send feedback',
            'Share Player Assistant with friends',
            'Rate it on the Chrome Web Store',
            'Star it on GitHub'
        ]);
        const main = await popup.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight);
        expect(main).toBe(0);
        // the rows share the height below the card, down to the bottom of the tab
        const [list, tab] = await Promise.all(['.help_list', '#support'].map((selector) => {
            return popup.locator(selector).evaluate((element) => element.getBoundingClientRect().bottom);
        }));
        expect(Math.abs(list - tab)).toBeLessThan(1);
    });

    test('links to the store\'s reviews, the repository and the Ko-fi tip panel', async ({ context, page, background, extensionId }) => {
        const popup = await openSupport(context, background, extensionId, page);
        await expect(popup.locator('#tip_link')).toHaveAttribute('href', 'https://ko-fi.com/playerassistant/?hidefeed=true&widget=true&embed=true');
        await expect(popup.locator('#rate_link')).toHaveAttribute('href', 'https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff/reviews');
        await expect(popup.locator('#github_link')).toHaveAttribute('href', 'https://github.com/Preneur247/player-assistant');
        for (const id of ['#rate_link', '#github_link', '#tip_link']) {
            await expect(popup.locator(id)).toHaveAttribute('target', '_blank');
        }
    });

    test('Share copies the store link and says so for two seconds', async ({ context, page, background, extensionId }) => {
        const popup = await openSupport(context, background, extensionId, page);
        await popup.evaluate(() => {
            window.copied = [];
            navigator.clipboard.writeText = async (text: string) => { window.copied.push(text); };
        });
        await popup.click('#share_store');
        await expect(popup.locator('#share_label')).toHaveText('Link copied');
        expect(await popup.evaluate(() => window.copied)).toEqual(['https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff']);
        await expect(popup.locator('#share_label')).toHaveText('Share Player Assistant with friends', { timeout: 3000 });
    });

    test('Send feedback opens the form with the version, browser and settings filled in', async ({ context, page, background, extensionId }) => {
        await context.route('https://docs.google.com/**', (route) => route.fulfill({ body: '' }));
        await setSettings(background, {
            shortcut: {
                steps: {
                    time: 8
                }
            },
            activation: {
                turn_on_when: {
                    video_playing: 'sound'
                },
                excluded_sites: ['blog.test', 'news.test']
            }
        });
        const popup = await openSupport(context, background, extensionId, page);
        const [form] = await Promise.all([context.waitForEvent('page'), popup.click('#send_feedback')]);
        const url = new URL(form.url());
        expect(url.origin + url.pathname).toBe('https://docs.google.com/forms/d/e/1FAIpQLSe654jP8zWixo0l9AqfRu7ip-QZfHJ-4W2N3w3KBd1OrS-qaw/viewform');
        expect(url.searchParams.get('usp')).toBe('pp_url');
        const manifest = await background.evaluate(() => chrome.runtime.getManifest());
        expect(url.searchParams.get('entry.606574146')).toBe(manifest.version_name ?? manifest.version);
        expect(url.searchParams.get('entry.327787348')).toMatch(/^\S.* \d+ · \S+/);
        expect(url.searchParams.get('entry.33127104')).toBe([
            'Shortcut steps: Time 8s · Speed 0.25x · Volume 10%',
            'Turn on when: Video playing: With Sound',
            'Turn off when: You click outside the video: off · Video out of view: off',
            'Excluded sites: 2',
            'Theme: Light',
            'Language: English'
        ].join('\n'));
    });
});

test.describe('Status', () => {
    test('shows how to turn a video on when none is, and How to use opens the Guide', async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_empty')).toBeVisible();
        await expect(popup.locator('#status_empty h3')).toHaveText('No video turned on');
        await expect(popup.locator('#status_empty p')).toHaveText('Play or click a video to turn it on');
        await expect(popup.locator('#status_video')).toBeHidden();

        await popup.getByRole('button', { name: 'How to use' }).click();
        await expect(popup.locator('#guide_view')).toBeVisible();
    });

    test('shows how to turn a video on, on a page without a video', async ({ context, page, background, extensionId }) => {
        await page.setContent('<p>No video here');
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_empty')).toBeVisible();
        await expect(popup.locator('#status_unavailable')).toBeHidden();
    });

    test('says so on a page Player Assistant does not run on, and the icon and Reload page reload it', async ({ context, page, background, extensionId }) => {
        await page.goto('chrome://version');
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_unavailable')).toBeVisible();
        await expect(popup.locator('#status_unavailable h3')).toHaveText('Not available on this page');
        await expect(popup.locator('#status_unavailable p')).toHaveText('Try loading this page again');
        await expect(popup.locator('#status_empty')).toBeHidden();
        await expect(popup.locator('#status_video')).toBeHidden();

        const reload_buttons = popup.locator('.reload');
        await expect(reload_buttons).toHaveCount(2);
        for (const button of await reload_buttons.all()) {
            const reloaded = page.waitForEvent('load');
            await button.click();
            await reloaded;
        }
    });

    test('shows how to turn a video on once the tab loads a page Player Assistant runs on', async ({ context, page, background, extensionId }) => {
        await page.goto('chrome://version');
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#status_unavailable')).toBeVisible();

        await openVideoPage(page);
        await expect(popup.locator('#status_empty')).toBeVisible({ timeout: 1500 });
        await expect(popup.locator('#status_unavailable')).toBeHidden();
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
        await expect(popup.locator('#play_state')).toHaveText('Paused');
        await expect(popup.locator('#time_value')).toHaveText('0:12');
        await expect(popup.locator('#time_unit')).toHaveText('/ 1:00');
        await expect(popup.locator('#speed_value')).toHaveText('1.5');
        await expect(popup.locator('#speed_unit')).toHaveText('x');
        await expect(popup.locator('#volume_value')).toHaveText('40');
        await expect(popup.locator('#volume_unit')).toHaveText('%');
        await expect(popup.locator('#time_bar')).toHaveAttribute('style', 'width: 20%;');
    });

    test('keeps the three bars the same width for a video of many hours', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#time_unit')).toHaveText('/ 1:00');
        const getWidths = () => popup.locator('.bar').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width));
        const [width] = await getWidths();

        // the video's answers, near the end of a day-long video
        await popup.evaluate(() => {
            const { sendMessage } = chrome.tabs;
            const sendLonger = (tab_id: number, message: { msg: string }, answer: (status: Status) => void) => {
                if (message.msg != 'get_status') return sendMessage(tab_id, message);
                sendMessage(tab_id, message, (status: Status) => {
                    status.playback.time = 23 * 3600;
                    status.playback.duration = 24 * 3600 - 1;
                    answer(status);
                });
            };
            Object.assign(chrome.tabs, { sendMessage: sendLonger });
        });
        await expect(popup.locator('#time_unit')).toHaveText('/ 23:59:59', { timeout: 1500 });
        expect(await getWidths()).toEqual([width, width, width]);
    });

    test('shows a muted video as Muted with an empty bar, and its volume again once unmuted', async ({ context, page, background, extensionId }) => {
        await setVideo(page, { volume: 0.4 });
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        const row = popup.locator('.row', { has: popup.locator('#volume_value') });
        await expect(row.locator('.row_value')).toHaveText('40%');

        await setVideo(page, { muted: true });
        await expect(row.locator('.row_value')).toHaveText('Muted', { timeout: 1500 });
        await expect(popup.locator('#volume_bar')).toHaveAttribute('style', 'width: 0%;');

        await setVideo(page, { muted: false });
        await expect(row.locator('.row_value')).toHaveText('40%', { timeout: 1500 });
        await expect(popup.locator('#volume_bar')).toHaveAttribute('style', 'width: 40%;');
    });

    test('follows the video while open', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#play_state')).toHaveText('Paused');

        await setVideo(page, { playbackRate: 2 });
        await expect(popup.locator('#speed_value')).toHaveText('2', { timeout: 1500 });
        await setVideo(page, { playbackRate: 0.7000000000000001 });
        await expect(popup.locator('#speed_value')).toHaveText('0.7', { timeout: 1500 });
        await playVideo(page);
        await expect(popup.locator('#play_state')).toHaveText('Playing', { timeout: 1500 });
    });

    test('shows the site\'s first letter when the site\'s icon does not load', async ({ context, page, background, extensionId }) => {
        await activate(page, background);
        const popup = await openPopup(context, background, extensionId, page);
        await expect(popup.locator('#now')).toHaveAttribute('data-cover', 'site-icon');
        await expect(popup.locator('#cover_image')).toBeHidden(); // the stand-in site has no icon
        await expect(popup.locator('#cover_letter')).toHaveText('v');
    });
});

// plays a 320x180 picture, its left half in one color and its right half in the other, in the first video, whose own
// media has sound only, and waits until it is drawn; called again, the same video goes on with the new picture
const playPicture = (page: Page, left: string, right: string) => page.locator('#first').evaluate(async (video: HTMLVideoElement, colors) => {
    const [track] = (video.srcObject as MediaStream | null)?.getVideoTracks() ?? [];
    const canvas = (track as CanvasCaptureMediaStreamTrack | undefined)?.canvas ?? document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    const drawn = new Promise((resolve) => video.requestVideoFrameCallback(resolve));
    if (!track) {
        canvas.width = 320;
        canvas.height = 180;
        video.srcObject = canvas.captureStream();
    }
    colors.forEach((color, i) => {
        context.fillStyle = color;
        context.fillRect(i * 160, 0, 160, 180);
    });
    await video.play();
    await drawn;
}, [left, right]);

// an image's size, and the colors in the middle of its left and right halves, as [red, green, blue]
const readImage = (page: Page, src: string) => page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const getColor = (x: number) => [...context.getImageData(canvas.width * x, canvas.height / 2, 1, 1).data.slice(0, 3)];
    return {
        width: canvas.width,
        height: canvas.height,
        left: getColor(0.25),
        right: getColor(0.75)
    };
}, src);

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

    test('give the video\'s current frame as the thumbnail without artwork or a poster', async ({ page, background }) => {
        await playPicture(page, 'red', 'blue');
        await activate(page, background);
        const { cover } = (await askStatus(background, page))!.details;
        expect(cover.kind).toBe('thumbnail');
        expect(cover.src).toMatch(/^data:image\/jpeg/);

        const { width, height, left, right } = await readImage(page, cover.src);
        expect([width, height]).toEqual([640, 360]);
        // about red and blue, since a video and a JPEG both change colors a little
        expect(left[0]).toBeGreaterThan(200);
        expect(left[2]).toBeLessThan(50);
        expect(right[0]).toBeLessThan(50);
        expect(right[2]).toBeGreaterThan(200);
    });

    test('give the site\'s icon for a video drawn all black, as a protected one is', async ({ page, background }) => {
        await playPicture(page, 'black', 'black');
        await activate(page, background);
        expect((await askStatus(background, page))!.details.cover).toEqual({
            src: VIDEO_SITE + '/favicon.ico',
            kind: 'site-icon'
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

    test('give the page\'s new title once it is renamed', async ({ page, background }) => {
        await activate(page, background);
        expect((await askStatus(background, page))!.details.title).toBe('Video test page');

        await page.evaluate(() => { document.title = 'Renamed page'; });
        expect((await askStatus(background, page))!.details.title).toBe('Renamed page');
    });

    test('give the video\'s frame as the thumbnail once it is no longer black', async ({ page, background }) => {
        await playPicture(page, 'black', 'black');
        await activate(page, background);
        expect((await askStatus(background, page))!.details.cover.kind).toBe('site-icon');

        await playPicture(page, 'red', 'blue');
        expect((await askStatus(background, page))!.details.cover.kind).toBe('thumbnail');
    });

    test('keep the thumbnail while the video plays, until its source changes', async ({ page, background }) => {
        await playPicture(page, 'red', 'blue');
        await activate(page, background);
        const { cover } = (await askStatus(background, page))!.details;
        expect(cover.kind).toBe('thumbnail');

        await playPicture(page, 'blue', 'red');
        expect((await askStatus(background, page))!.details.cover).toEqual(cover);

        await page.locator('#first').evaluate((video: HTMLVideoElement) => new Promise((resolve) => {
            video.addEventListener('loadeddata', resolve, { once: true });
            video.srcObject = null;
            video.src = '/media.wav?next';
        }));
        expect((await askStatus(background, page))!.details.cover.kind).toBe('site-icon'); // sound only
    });
});
