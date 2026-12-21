# Player Assistant
Player Assistant is a **Chrome extension** which acts as an auxiliary tool for **video watching**. Because not every video player provides the same keyboard shortcuts, the goal of Player Assistant is to integrate common shortcuts of these players, make every video player can have the same integrated features, and give users a better viewing experience.

# Installation
[![install-on-chrome-web-store](./.github/assets/install-on-chrome-web-store.png)](https://chromewebstore.google.com/detail/igdagoipdgdcidbkflnildofndcbnfff)

# Usage
## How to use
### 1. Pin to toolbar
+ The icon is red when on, gray when off.

    | Icon | Description |
    |:----:|-------------|
    | <img src="./extension/src/assets/action-on-32.png" width="24" alt="On"> | On: Player Assistant controls a video on this page |
    | <img src="./extension/src/assets/action-off-32.png" width="24" alt="Off"> | Off: no video on this page is turned on |

### 2. Turn it on
+ It turns on automatically when a video starts playing.
+ You can also click a video to turn it on or switch to it.

*Player Assistant controls only one video at a time.*

### 3. Press any shortcut
+ Use the keys below to control the video.

## Shortcuts
### General
| Action                 | Keys                         |
|------------------------|------------------------------|
| Back / forward 5 s     | <kbd>A</kbd> <kbd>D</kbd>    |
| Slower / faster 0.25x  | <kbd>Q</kbd> <kbd>E</kbd>    |
| Normal speed           | <kbd>R</kbd>                 |
| Volume down / up 10 %  | <kbd>S</kbd> <kbd>W</kbd>    |
| Play / pause           | <kbd>Space</kbd>             |
| Mute                   | <kbd>M</kbd>                 |
| Fullscreen             | <kbd>F</kbd>                 |
| Jump to start / end    | <kbd>Home</kbd> <kbd>End</kbd> |
| Jump to 0–90%          | <kbd>0</kbd> – <kbd>9</kbd>  |

### Netflix
| Action                     | Keys         |
|----------------------------|--------------|
| Next episode               | <kbd>N</kbd> |
| Captions 繁中 ⇄ English      | <kbd>C</kbd> |
| Skip intro first, when shown | <kbd>S</kbd> |

## Popup window
Click the toolbar icon to open the popup on any page.
+ **Status** shows the video being controlled: its cover, title, site, time, speed and volume.
+ **Settings** sets how far each shortcut moves the time, speed and volume, and when a video turns on and off. Settings follow your Chrome profile to your other computers.
+ **Support** links to feedback, sharing, rating and tips.
+ The <kbd>?</kbd> button opens the **Guide**: how to turn it on and every shortcut.

<img src="./.github/assets/popup.gif" width="700" alt="Opening the popup from the toolbar icon, then Settings, Support and the Guide">

## Support
### Send feedback
Found a bug, or have an idea for a site or a shortcut? [Send feedback](https://forms.gle/6r7diaLqmvScGToE6). Every message is read.

### Support it on Ko-fi
Player Assistant is free and open source. If it makes your videos easier to watch, you can [support it on Ko-fi](https://ko-fi.com/V3Z72CNXCL) to keep it going.


# License
This project is under the [MIT License](./LICENSE).
