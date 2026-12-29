// The popup's language: Chrome's until the user chooses one, its texts in _locales/, and what stays the same in both.
import type { Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, activate, getStorage, openPopup, openVideoPage, saved, setSettings } from '../fixtures.ts';

const LOCALES = path.join(__dirname, '..', '..', 'src', '_locales');

// every text by its file and its name there; messages.json has Chrome's format, the other files are the popup's
const readTexts = (language: string) => Object.fromEntries(readdirSync(path.join(LOCALES, language)).flatMap((file) => {
    const texts: Record<string, string | { message: string }> = JSON.parse(readFileSync(path.join(LOCALES, language, file), 'utf8'));
    return Object.entries(texts).map(([name, text]) => [`${file} ${name}`, typeof text == 'string' ? text : text.message]);
})) as Record<string, string>;

const expectLanguage = async (popup: Page, language: 'en' | 'zh_TW') => {
    const chinese = language == 'zh_TW';
    await expect(popup.locator('html')).toHaveAttribute('lang', chinese ? 'zh-Hant-TW' : 'en');
    await expect(popup.locator('#settings_tab')).toHaveText(chinese ? '設定' : 'Settings');
    await expect(popup.locator('#language_value')).toHaveText(chinese ? '繁體中文' : 'English');
};

const chooseLanguage = async (popup: Page, name: string) => {
    await popup.click('#settings_tab');
    await popup.click('#language');
    await popup.locator('#language_menu').getByRole('menuitemradio', { name }).click();
};

// opens the popup again as in a Chrome with that language
const reopenIn = async (popup: Page, ui_language: string) => {
    await popup.addInitScript((ui_language) => {
        chrome.i18n.getUILanguage = () => ui_language;
    }, ui_language);
    await popup.reload();
};

// the texts in the page and those for screen readers that have a letter of English other than in a name
const getEnglish = (popup: Page) => popup.evaluate(() => {
    const texts: string[] = [];
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
        if (!nodes.currentNode.parentElement!.closest('script, kbd, #version, #video_title, #video_site, #cover_letter, #site_name')) texts.push(nodes.currentNode.textContent!);
    }
    for (const element of document.querySelectorAll('[aria-label]')) texts.push(element.ariaLabel!);
    const names = /Player Assistant|Netflix|Ko-fi|GitHub|Chrome|English|example\.com|video\.test|blog\.test/g;
    return texts.filter((text) => /[a-z]{2}|^\s*[a-wyz]\s*$/i.test(text.replace(names, '')));
});

test.beforeEach(async ({ page }) => {
    await openVideoPage(page);
});

test('has every text in both languages', () => {
    const [english, chinese] = [readTexts('en'), readTexts('zh_TW')];
    expect(Object.keys(chinese)).toEqual(Object.keys(english));
    for (const [name, text] of Object.entries(chinese)) {
        expect(text, name).toMatch(/\p{Script=Han}/u);
        expect(text.includes('{site}'), name).toBe(english[name].includes('{site}'));
        for (const each of [text, english[name]]) expect(each, name).not.toMatch(/[.。]$/);
    }
});

for (const [ui_language, language] of [
    ['zh-TW', 'zh_TW'],
    ['zh-HK', 'zh_TW'],
    ['zh-CN', 'en'],
    ['ja', 'en'],
    ['en-GB', 'en']
] as const) {
    test(`is in ${language} in a Chrome in ${ui_language} until one is chosen`, async ({ context, page, background, extensionId }) => {
        const popup = await openPopup(context, background, extensionId, page);
        await reopenIn(popup, ui_language);
        await expectLanguage(popup, language);
    });
}

test('the menu shows the whole popup in the chosen language at once, and keeps it', async ({ context, page, background, extensionId }) => {
    await activate(page, background);
    await setSettings(background, { activation: { excluded_sites: ['blog.test'] } });
    const popup = await openPopup(context, background, extensionId, page);
    await expect(popup.locator('#play_state')).toHaveText('Paused');
    await expect(popup.locator('#language_menu [role="menuitemradio"]')).toHaveText(['English', '繁體中文']);
    await expectLanguage(popup, 'en');
    expect((await getEnglish(popup)).length).toBeGreaterThan(50);

    await chooseLanguage(popup, '繁體中文');
    await expectLanguage(popup, 'zh_TW');
    await expect(popup.locator('#language_menu')).toBeHidden();
    await expect(popup.locator('#theme_value')).toHaveText('淺色');
    await expect(popup.locator('#auto_on_value')).toHaveText('所有影片');
    await expect(popup.locator('#play_state')).toHaveText('已暫停');
    await expect(popup.locator('#language_menu [role="menuitemradio"]')).toHaveText(['English', '繁體中文']);
    expect(await getEnglish(popup)).toEqual([]);
    await expect.poll(() => getStorage(background)).toEqual(saved({
        activation: { excluded_sites: ['blog.test'] },
        display: { language: 'zh_TW' }
    }));

    await reopenIn(popup, 'en-US');
    await expectLanguage(popup, 'zh_TW');
    await chooseLanguage(popup, 'English');
    await expectLanguage(popup, 'en');
    await expect(popup.locator('#auto_on_value')).toHaveText('Any Video');
});

test('another setting saved leaves the language to Chrome', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await popup.click('#settings_tab');
    await popup.click('#theme');
    await popup.getByRole('menuitemradio', { name: 'Dark' }).click();
    await expect.poll(() => getStorage(background)).toEqual(saved({ display: { theme: 'dark' } }));
    await reopenIn(popup, 'zh-TW');
    await expectLanguage(popup, 'zh_TW');
});

test('opens in the chosen language, before the stored settings are read', async ({ context, page, background, extensionId }) => {
    await setSettings(background, { display: { language: 'zh_TW' } });
    const popup = await openPopup(context, background, extensionId, page);
    await expectLanguage(popup, 'zh_TW');
    await popup.addInitScript(() => {
        chrome.storage.sync.get = () => new Promise<never>(() => {}); // never read
    });
    await popup.reload();
    await expectLanguage(popup, 'zh_TW');
});

test('shows the language it had again when Chrome refuses to save the chosen one', async ({ context, page, background, extensionId }) => {
    const popup = await openPopup(context, background, extensionId, page);
    await popup.evaluate(() => {
        chrome.storage.sync.set = () => Promise.reject(new Error('refused'));
    });
    await chooseLanguage(popup, '繁體中文');
    await expectLanguage(popup, 'en');
});

test('an excluded site is named in the chosen language', async ({ context, page, background, extensionId }) => {
    await setSettings(background, {
        activation: { excluded_sites: ['video.test'] },
        display: { language: 'zh_TW' }
    });
    const popup = await openPopup(context, background, extensionId, page);
    await expect(popup.locator('#excluded_name')).toHaveText('video.test 已排除');
    await expect(popup.locator('.this_site')).toHaveText('這個網站');
    await expect(popup.locator('#site_toggle')).toHaveAttribute('aria-label', '在 video.test 使用 Player Assistant');
    expect(await getEnglish(popup)).toEqual([]);
});

test('Send feedback fills in the form in English from the Chinese popup', async ({ context, page, background, extensionId }) => {
    await context.route('https://docs.google.com/**', (route) => route.fulfill({ body: '' }));
    await setSettings(background, { display: { language: 'zh_TW' } });
    const popup = await openPopup(context, background, extensionId, page);
    await popup.click('#support_tab');
    const [form] = await Promise.all([context.waitForEvent('page'), popup.click('#send_feedback')]);
    expect(new URL(form.url()).searchParams.get('entry.33127104')).toBe([
        'Shortcut steps: Time 5s · Speed 0.25x · Volume 10%',
        'Turn on when: Video playing: Any Video',
        'Turn off when: You click outside the video: off · Video out of view: off',
        'Excluded sites: 0',
        'Theme: Light',
        'Language: 繁體中文'
    ].join('\n'));
});
