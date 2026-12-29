// The fonts of the popup, from npm packages, for build.mjs to put next to it: popup.css says where each is used.
import subsetFont from 'subset-font';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const FULL_WIDTH_SIGNS = /[\uFF00-\uFFEF]/;

const PACKAGES = `${import.meta.dirname}/node_modules/@fontsource-variable`;

// all weights in one file each; those cut down keep only the characters the popup's own files and its texts have, and of
// those only the ones `only` matches
const FONTS = [
    {
        name: 'inter',
        file: 'inter/files/inter-latin-wght-normal.woff2',
        whole: true // site names and typed text can have any of its characters
    },
    {
        name: 'inter-symbols',
        file: 'inter/files/inter-extra-wght-normal.woff2'
    },
    {
        name: 'noto-sans-tc',
        file: 'noto-sans-tc/files/noto-sans-tc-chinese-traditional-wght-normal.woff2'
    },
    {
        name: 'noto-sans-tc-comma', // the full-width signs, which the file above lacks, are in two others: ，
        file: 'noto-sans-tc/files/noto-sans-tc-chinese-traditional-wght-normal-1.woff2',
        only: FULL_WIDTH_SIGNS
    },
    {
        name: 'noto-sans-tc-signs', // and ？（）
        file: 'noto-sans-tc/files/noto-sans-tc-chinese-traditional-wght-normal-2.woff2',
        only: FULL_WIDTH_SIGNS
    }
];

// the characters beyond ASCII in the files of the folders
const getCharacters = async (folders) => {
    const entries = await Promise.all(folders.map((folder) => readdir(folder, {
        recursive: true,
        withFileTypes: true
    })));
    const files = entries.flat().filter((entry) => entry.isFile() && /\.(html|css|ts|json)$/.test(entry.name));
    const texts = await Promise.all(files.map((entry) => readFile(`${entry.parentPath}/${entry.name}`, 'utf8')));
    return [...new Set(texts.join('').match(/[^\x00-\x7F]/gu))];
};

// writes the fonts for the texts in `text_folders`, and the license each has to come with, to the folder
export const writeFonts = async (text_folders, folder) => {
    await mkdir(folder, { recursive: true });
    const characters = await getCharacters(text_folders);
    await Promise.all([
        ...FONTS.map(async ({ name, file, whole, only = /./u }) => {
            const font = await readFile(`${PACKAGES}/${file}`);
            const kept = characters.filter((character) => only.test(character)).join('');
            await writeFile(`${folder}/${name}.woff2`, whole ? font : await subsetFont(font, kept, { targetFormat: 'woff2' }));
        }),
        copyFile(`${PACKAGES}/inter/LICENSE`, `${folder}/inter-license.txt`),
        copyFile(`${PACKAGES}/noto-sans-tc/LICENSE`, `${folder}/noto-sans-tc-license.txt`)
    ]);
};
