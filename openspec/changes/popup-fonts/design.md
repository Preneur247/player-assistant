## Context

The popup is to be shown in Traditional Chinese too, in a later change. Its only Chinese text now is 繁中, in the Guide.

## Goals / Non-Goals

**Goals:** the same letters, line breaks and row heights on Windows and macOS, and rows of the same height in English and Chinese.

**Non-Goals:** the translation; the hint on the video, which is part of the page; equal pixels, since Windows and macOS draw the same font with other weight and sharpness.

## Decisions

- **The fonts come from npm packages**, which include their licenses, so the repository holds no font files.
- **The build cuts Noto Sans TC down to the characters in the popup's files.** The whole font is about 6.5 MB, the characters of the popup in both languages 64 KB. A new text gets its characters on the next build, and a test looks for text drawn in any other font. The full-width signs, such as ，, are in two other files of the package, cut down the same way.
- **Inter keeps all its Latin characters**, 49 KB, since the names of sites and typed text can have any. Its symbols are in another file of the package, cut down the same way.
- **The title of the video skips Noto Sans TC**: the few characters it has would stand out among those of the system's font. The title lies over the cover, at most two lines, so its width moves nothing else. Bringing the whole font for it was tried and left out: it makes the extension 7 MB.
- **Four combinations of size and weight, as variables**: 19 px in 700 for the name, the video's title and its values, 17 px in 500 for the titles of a part and the buttons outside a box, 17 px in 400 for sentences and for the rows of a box, in the Settings, Support and the site card alike, so a title stands out from the rows below it, and 15 px in 400 for what is secondary. Without 17 px in 400, the Guide would be either all in 500 or in the smallest size. The sizes before were half a pixel apart, too close to tell levels by, and Chinese was hard to read at the smallest, 10.5 px. Symbols, such as the + of a step, and the letter in place of a site's icon keep sizes of their own.
- **Reset to defaults and Add a site have the color of the text, with only their symbol in red**: the titles of a part are red too, and in the same size and weight they could not be told from a button.
- **Chinese has the size of the Latin text beside it.** Making it 15% larger in the font (`size-adjust`) was tried and left out: in a line with both, such as 分享 Player Assistant 給朋友, the Chinese stood out.
- **No English text in capitals**: they look larger than Chinese characters of the same size, so they needed a size of their own.
- **The popup is 400 by 560 px**: at 360 by 540, two rows of Support wrap in English and it scrolls. Chrome allows at most 800 by 600.
- **One line height on the body, 1.25**, which every text without its own inherits. With 1.3, the General category no longer fits without scrolling.
- **No text shows until its font is read** (`font-display: block`), so the popup never changes fonts in sight. The files are the extension's own, so this takes a moment at most.

## Risks / Trade-offs

- [English and Chinese sentences have other lengths] → in the Guide, a sentence that wraps in one language only still moves what is below it.
- [The tests run on macOS and Linux only] → check the popup once on Windows before the release.
