## 1. Fonts

- [x] 1.1 Have the build put Inter, its symbols and Noto Sans TC, cut down to the characters of the popup, in `dist/` with their licenses
- [x] 1.2 Use them in the popup, and replace the symbols they lack; verify with a test that finds text drawn in any other font

## 2. Layout

- [x] 2.1 Set the line height; verify with a test that puts Chinese in place of the English labels, and compare screenshots with the look before
- [x] 2.2 Give the text four combinations of size and weight, the same in both languages; verify with a test of both, and the layout tests
- [x] 2.3 Give Reset to defaults and Add a site one look, told from the titles; verify with a test of both

## 3. Checks

- [x] 3.1 Describe the fonts in the README and the project instructions
- [x] 3.2 Run `openspec validate --all` and `npm test`
