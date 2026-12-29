# Player Assistant
Player Assistant is a **Chrome extension** which acts as an auxiliary tool for **video watching**. Because not every video player provides the same keyboard shortcuts, the goal of Player Assistant is to integrate common shortcuts of these players, make every video player can have the same integrated features, and give users a better viewing experience.

# Installation
[![install-on-chrome-web-store](./.github/assets/install-on-chrome-web-store.png)](https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff)

# Usage
### How to use
1. Pin to toolbar
    + The icon is red when on, gray when off.

        | Icon | Description |
        |:----:|-------------|
        | <img src="./.github/assets/action-on-32.png" width="24" alt="On"> | Indicates that Player Assistant has been enabled on the current page |
        | <img src="./.github/assets/action-off-32.png" width="24" alt="Off"> | Indicates that Player Assistant has NOT been enabled on the current page |

2. Turn it on
    + By default, it turns on when a video starts playing.
    + You can also click a video to turn it on or switch to it.
    <dl><dd><em>Player Assistant controls only one video at a time.</em></dd></dl>

3. Press any shortcut
    + Use the keys below to control the video.

### Shortcuts
+ General
    | Action                 | Keys                         |
    |------------------------|------------------------------|
    | Back / forward 5 s     | <kbd>A</kbd> <kbd>D</kbd>    |
    | Slower / faster 0.25x  | <kbd>Q</kbd> <kbd>E</kbd>    |
    | Normal speed           | <kbd>R</kbd>                 |
    | Volume down / up 10%   | <kbd>S</kbd> <kbd>W</kbd>    |
    | Play / pause           | <kbd>Space</kbd>             |
    | Mute                   | <kbd>M</kbd>                 |
    | Fullscreen             | <kbd>F</kbd>                 |
    | Jump to start / end    | <kbd>Home</kbd> <kbd>End</kbd> |
    | Jump to 0–90%          | <kbd>0</kbd> – <kbd>9</kbd>  |

    The 5 s, 0.25x and 10% are defaults. You can change them in the popup's Settings.

+ Netflix
    | Action                     | Keys         |
    |----------------------------|--------------|
    | Captions 繁中 ↔ English      | <kbd>C</kbd> |
    | Skip intro, while its button shows | <kbd>S</kbd> |
    | Next episode               | <kbd>N</kbd> |

### Popup window
Click the toolbar icon to open the popup on any page.
<img src="./.github/assets/popup.gif" width="700" alt="Opening the popup from the toolbar icon, then Settings, Support and the Guide">

### Excluded sites
To keep Player Assistant off on a site, click the site's icon at the top right of the popup and turn its switch off. Turn it on to use Player Assistant there again. <br>
Every excluded site is listed in the popup's Settings, under Activation, where you can also add others.

### Dark theme
The popup is light by default. For a dark one, choose **Dark** for Theme in the popup's Settings, under General.

### Language
The popup is in English or Traditional Chinese (繁體中文). It follows Chrome's language until you choose one for Language in the popup's Settings, under General.

### Videos on your computer
Chrome keeps extensions off local files until you allow it:
1. Open `chrome://extensions`
2. Click **Details** under Player Assistant
3. Turn on **Allow access to file URLs**

## Feedback & Support
Found a bug, or have an idea for a site or a shortcut? [Send feedback](https://forms.gle/6r7diaLqmvScGToE6). We read every message. <br>
Player Assistant is free and open source. If it makes your videos easier to watch, you can [support it on Ko-fi](https://ko-fi.com/playerassistant) to keep it going.

# License
Copyright (C) 2020-2026 Preneur247

This project is under the [GNU General Public License v3.0](./LICENSE).

The popup comes with the fonts [Inter](https://github.com/rsms/inter) and [Noto Sans TC](https://github.com/notofonts/noto-cjk), under the [SIL Open Font License 1.1](https://openfontlicense.org).
