// Builds the extension from src/ into dist/, which is what Chrome loads.
//   node build.mjs           build once
//   node build.mjs --watch   rebuild whenever a file under src/ changes
import * as esbuild from 'esbuild';
import { cp, rm } from 'node:fs/promises';
import { watch } from 'node:fs';
import { writeFonts } from './fonts.mjs';

// next to this script, wherever it is run from
const SOURCE = `${import.meta.dirname}/src`;
const OUT = `${import.meta.dirname}/dist`;

// Scripts Chrome runs, each bundled with what it imports into one classic script: content scripts cannot load
// modules. esbuild drops the types without checking them (npm run typecheck does). Paths are kept with a .js
// extension, so the manifest points at the same names in dist/.
const ENTRIES = [
    'background/background.ts',
    'content/entry/generic.ts',
    'content/entry/netflix.ts',
    'content/controls/players/netflix-api.ts',
    'content/utils/shadow-root-events.ts',
    'popup/popup.ts'
];

// files copied to dist/ as they are
const STATIC_FILES = [
    'manifest.json',
    '_locales/en/messages.json', // the other files there are the popup's, bundled into its script
    '_locales/zh_TW/messages.json',
    'popup/popup.html',
    'popup/popup.css',
    'assets'
];

const OPTIONS = {
    entryPoints: ENTRIES.map((entry) => `${SOURCE}/${entry}`),
    outbase: SOURCE,
    outdir: OUT,
    bundle: true,
    format: 'iife',
    target: 'chrome119', // minimum_chrome_version in the manifest
    banner: {
        js: "'use strict';"
    },
    logLevel: 'info'
};

const copy = (path) => cp(`${SOURCE}/${path}`, `${OUT}/${path}`, { recursive: true });

const copyStaticFiles = async () => {
    for (const path of STATIC_FILES) await copy(path);
};

// where the popup's characters are; the fonts are built again on each change there while watching
const TEXT_FOLDERS = ['popup', '_locales'];

const buildFonts = () => writeFonts(TEXT_FOLDERS.map((folder) => `${SOURCE}/${folder}`), `${OUT}/popup/fonts`);

const isStatic = (file) => STATIC_FILES.some((path) => file == path || file.startsWith(path + '/'));

await rm(OUT, {
    recursive: true,
    force: true
});
await copyStaticFiles();
await buildFonts();

if (process.argv.includes('--watch')) {
    const context = await esbuild.context(OPTIONS);
    await context.watch(); // esbuild rebuilds the scripts itself
    // only the changed file is copied: one save can fire several events
    watch(SOURCE, { recursive: true }, (event, file) => {
        if (file && isStatic(file)) copy(file).catch((error) => console.error(error.message));
        if (TEXT_FOLDERS.some((folder) => file?.startsWith(folder + '/'))) buildFonts().catch((error) => console.error(error.message));
    });
}
else {
    await esbuild.build(OPTIONS);
}
