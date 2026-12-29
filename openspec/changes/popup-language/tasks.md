## 1. Texts

- [x] 1.1 Put every text of the popup and the manifest's description in `_locales`, in English and Traditional Chinese, and have the build give the fonts their characters
- [x] 1.2 Fill them in from there; verify with a test that both files have the same names and that no text of the popup stays in English

## 2. Language

- [x] 2.1 Add the Language row, save the choice and follow Chrome's language without one; verify with tests of choosing, opening again, Chrome's language and a refused save
- [x] 2.2 Keep the feedback form in English and add the language to it; verify with its test

## 3. Checks

- [x] 3.1 Have the layout tests compare the two languages
- [x] 3.2 Describe the language in the README and the project instructions
- [x] 3.3 Run `openspec validate --all` and `npm test`
