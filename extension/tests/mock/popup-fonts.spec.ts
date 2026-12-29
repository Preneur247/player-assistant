// The fonts the popup brings (fonts.mjs, popup/popup.css), and its layout, which is the same in any language.
import type { Page } from '@playwright/test';
import { test, expect, activate, openPopup, openVideoPage, setSettings } from '../fixtures.ts';

// each part of the popup, with how to get to it from the one before
const PARTS: [string, (popup: Page) => Promise<void>][] = [
    ['Status', async (popup) => expect(popup.locator('#status_video')).toBeVisible()],
    ['site card', (popup) => popup.click('#site_button')],
    ['Settings, General', async (popup) => {
        await popup.keyboard.press('Escape');
        await popup.click('#settings_tab');
    }],
    ['Theme menu', (popup) => popup.click('#theme')],
    ['Language menu', async (popup) => {
        await popup.keyboard.press('Escape');
        await popup.click('#language');
    }],
    ['Settings, Activation', async (popup) => {
        await popup.keyboard.press('Escape');
        await popup.click('#activation_tab');
    }],
    ['Video playing menu', (popup) => popup.click('#auto_on')],
    ['an excluded site', async (popup) => {
        await popup.keyboard.press('Escape');
        await popup.click('#add_site');
        await popup.fill('#add_name', 'example.com');
        await popup.keyboard.press('Enter');
        await expect(popup.locator('#excluded_list li')).toHaveCount(1);
    }],
    ['Support', (popup) => popup.click('#support_tab')],
    ['Guide', (popup) => popup.click('#guide_button')]
];

interface UsedFont {
    familyName: string;
    isCustomFont: boolean; // one the page brings
    glyphCount: number;
}

// the fonts Chrome draws the text of each matching element in, by the element's HTML
const getFonts = async (popup: Page, selector: string) => {
    const session = await popup.context().newCDPSession(popup);
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const { root } = await session.send('DOM.getDocument');
    const { nodeIds } = await session.send('DOM.querySelectorAll', {
        nodeId: root.nodeId,
        selector
    });
    const used = await Promise.all(nodeIds.map(async (nodeId) => {
        const { fonts }: { fonts: UsedFont[] } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
        const { outerHTML } = await session.send('DOM.getOuterHTML', { nodeId });
        return {
            html: outerHTML.slice(0, 80),
            fonts
        };
    }));
    await session.detach();
    return used.filter(({ fonts }) => fonts.length);
};

// all of them, since Chrome reads a font only once a text in sight needs it, and draws the text a moment later
const loadFonts = (popup: Page) => popup.evaluate(async () => {
    await Promise.all(Array.from(document.fonts, (font) => font.load()));
});

test.beforeEach(async ({ page, background }) => {
    await openVideoPage(page);
    await activate(page, background);
});

for (const language of ['en', 'zh_TW'] as const) {
    test(`all text of the popup is in the fonts it brings, in ${language}`, async ({ context, page, background, extensionId }) => {
        await setSettings(background, { display: { language } });
        const popup = await openPopup(context, background, extensionId, page);
        await loadFonts(popup);
        for (const [part, open] of PARTS) {
            await open(popup);
            // the elements without another in them, or with text of their own next to it; the title can have any character
            const used = await getFonts(popup, 'body :not(#video_title, .about)');
            expect(used.length, part).toBeGreaterThan(5);
            const others = used.filter(({ fonts }) => fonts.some((font) => !font.isCustomFont));
            expect(others, part).toEqual([]);
        }
    });
}

test('a Chinese title is in the font of the system, and the rest of it in Inter', async ({ context, page, background, extensionId }) => {
    await page.evaluate(() => {
        document.title = '繁中 Trailer 101';
        document.querySelector<HTMLVideoElement>('#first')!.src += '?titled'; // the title is read once per source
    });
    const popup = await openPopup(context, background, extensionId, page);
    await expect(popup.locator('#video_title')).toHaveText('繁中 Trailer 101');
    await loadFonts(popup);
    const [{ fonts }] = await getFonts(popup, '#video_title');
    const count = (custom: boolean) => fonts.filter((font) => font.isCustomFont == custom).reduce((sum, font) => sum + font.glyphCount, 0);
    expect(count(false)).toBe(2);
    expect(count(true)).toBe(' Trailer 101'.length);
});

test('text has one of four sizes and weights, the same in both languages', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    const looks = [];
    for (const language of ['en', 'zh_TW'] as const) {
        await setSettings(background, { display: { language } });
        await popup.reload();
        await expect(popup.locator('html')).toHaveAttribute('lang', language == 'en' ? 'en' : 'zh-Hant-TW');
        await expect(popup.locator('#status_video')).toBeVisible();
        await loadFonts(popup);
        looks.push(await popup.evaluate(() => {
            const context = document.createElement('canvas').getContext('2d')!;
            const texts = 'h1, h2, h3, h4, p, input, kbd, [data-text], #play_state, .about > *, .row_value, .row_value > *, .unit, #version';
            return Array.from(document.querySelectorAll(texts), (element) => {
                const { fontWeight, fontSize, fontFamily } = getComputedStyle(element);
                context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
                return {
                    size: parseFloat(fontSize),
                    weight: Number(fontWeight),
                    chinese_size: Math.round(context.measureText('時').width) // a Chinese character is as wide as its size
                };
            });
        }));
    }
    expect(looks[0].length).toBeGreaterThan(80);
    expect(looks[1]).toEqual(looks[0]);
    for (const { size, weight, chinese_size } of looks[0]) {
        expect(['19/700', '17/500', '17/400', '15/400']).toContain(`${size}/${weight}`);
        expect(chinese_size).toBe(size);
    }
});

test('titles, categories and buttons outside a box are in 500, and the rows of a box in 400', async ({ context, page, background, extensionId }) => {
    await setSettings(background, { activation: { excluded_sites: ['example.com'] } });
    const popup = await openPopup(context, background, extensionId, page);
    const weights = await popup.evaluate(() => {
        const titles = '.set_title, .segments button, #site_name, .tip_button, .status_button';
        const rows = '.set_name, .set_box input, .set_box .unit, .set_box button, .site_label, #add_hint, .help_row, #site_list';
        return Array.from(document.querySelectorAll(`${titles}, ${rows}`), (element) => ({
            title: element.matches(titles),
            weight: getComputedStyle(element).fontWeight,
            symbol: element.matches('.stepper button')
        }));
    });
    expect(weights.length).toBeGreaterThan(30);
    for (const { title, weight, symbol } of weights) {
        if (!symbol) expect(weight).toBe(title ? '500' : '400');
    }
});

test('the units of the steps are on the line of their number and centered below each other, in both languages', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    for (const language of ['en', 'zh_TW'] as const) {
        await setSettings(background, { display: { language } });
        await popup.reload();
        await popup.click('#settings_tab');
        await loadFonts(popup);
        const middles = await popup.locator('.stepper .unit').evaluateAll((units) => units.map((unit) => {
            const range = document.createRange();
            range.selectNodeContents(unit);
            const { left, right } = range.getBoundingClientRect();
            return (left + right) / 2;
        }));
        // an empty box in a line stands on its baseline
        const lines = await popup.locator('.stepper').evaluateAll((steppers) => steppers.map((stepper) => {
            const input = stepper.querySelector('input')!;
            const unit = stepper.querySelector('.unit')!;
            const mark = document.createElement('i');
            mark.style.display = 'inline-block';
            unit.append(mark);
            const unit_line = mark.getBoundingClientRect().bottom;
            mark.remove();
            const { fontSize, fontWeight, fontFamily } = getComputedStyle(input);
            const context = document.createElement('canvas').getContext('2d')!;
            context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
            const { fontBoundingBoxAscent, fontBoundingBoxDescent } = context.measureText('0');
            const { top, height } = input.getBoundingClientRect();
            return unit_line - (top + (height + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2);
        }));
        for (const distance of lines) expect(Math.abs(distance)).toBeLessThan(.6); // a font's height is in whole pixels
        expect(middles).toHaveLength(3);
        expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(.1);
    }
});

test('the text of the tip button is level with the cup, and 1px higher in English', async ({ context, page, background, extensionId }) => {
    await context.route('https://storage.ko-fi.com/**', (route) => route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="285" height="229"/>'
    }));
    const popup = await openPopup(context, background, extensionId, page);
    for (const [language, letters, higher] of [['en', 'S', 1], ['zh_TW', '透過', 0]] as const) {
        await setSettings(background, { display: { language } });
        await popup.reload();
        await popup.click('#support_tab');
        await loadFonts(popup);
        const cup = (await popup.locator('.tip_button img').boundingBox())!;
        expect(cup.height).toBe(20);
        const middle = await popup.locator('.tip_button span').evaluate((text, letters) => {
            const mark = document.createElement('i'); // an empty box in a line stands on its baseline
            mark.style.display = 'inline-block';
            text.append(mark);
            const baseline = mark.getBoundingClientRect().bottom;
            mark.remove();
            const { fontSize, fontWeight, fontFamily } = getComputedStyle(text);
            const context = document.createElement('canvas').getContext('2d')!;
            context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
            const { actualBoundingBoxAscent, actualBoundingBoxDescent } = context.measureText(letters);
            return baseline - (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2;
        }, letters);
        expect(Math.abs(cup.y + cup.height / 2 - higher - middle)).toBeLessThan(.75); // text is drawn on whole pixels
    }
});

test('Reset to defaults and Add a site are centered, their symbol first, and only it is red', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await popup.click('#settings_tab');
    for (const [tab, id] of [['#general_tab', '#reset_steps'], ['#activation_tab', '#add_site']]) {
        await popup.click(tab);
        const red = await popup.locator('.set_title').first().evaluate((title) => getComputedStyle(title).color);
        const [symbol, text] = [popup.locator(`${id} .symbol`), popup.locator(`${id} [data-text]`)];
        await expect(symbol).toHaveCSS('color', red);
        await expect(text).not.toHaveCSS('color', red);
        const [row, first, last] = await Promise.all([popup.locator(id), symbol, text].map(async (part) => (await part.boundingBox())!));
        expect(first.x + first.width).toBeLessThan(last.x);
        expect(Math.abs((first.x - row.x) - (row.x + row.width - last.x - last.width))).toBeLessThan(1);
    }
});

// the place and height of every box in sight; not of the text in a line, which has the height of its font,
// nor of the tip button's text, which is a little higher in English
const getBoxes = (popup: Page) => popup.evaluate(() => {
    return Array.from(document.querySelectorAll('body *'))
        .filter((element) => element.checkVisibility() && getComputedStyle(element).display != 'inline' && !element.matches('.tip_button span'))
        .map((element) => {
            const { top, height } = element.getBoundingClientRect();
            return `${element.tagName} #${element.id} .${element.className}: ${top.toFixed(1)} ${height.toFixed(1)}`;
        });
});

for (const [name, open] of [
    ['Status', async () => {}],
    ['The site card', (popup) => popup.click('#site_button')],
    ['Support', (popup) => popup.click('#support_tab')],
    ['General', (popup) => popup.click('#settings_tab')],
    ['Activation', async (popup) => {
        await popup.click('#settings_tab');
        await popup.click('#activation_tab');
    }]
] as [string, (popup: Page) => Promise<void>][]) {
    test(`${name} has the same layout in both languages, without scrolling`, async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await popup.setViewportSize({
            width: 400,
            height: 560
        });
        const layouts = [];
        for (const language of ['en', 'zh_TW'] as const) {
            await setSettings(background, { display: { language } });
            await popup.reload();
            await expect(popup.locator('html')).toHaveAttribute('lang', language == 'en' ? 'en' : 'zh-Hant-TW');
            await expect(popup.locator('#status_video')).toBeVisible();
            await open(popup);
            await loadFonts(popup);
            layouts.push(await getBoxes(popup));
            expect(await popup.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight)).toBe(0);
        }
        expect(layouts[1]).toEqual(layouts[0]);
    });
}
