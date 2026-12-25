# YouTube Stacking Seek Overlay

chrome extension that brings back the old skip overlay on youtube video.

## Controls

| Key | Step |
| --- | --- |
| `ArrowLeft` | -5s |
| `ArrowRight` | +5s |
| `J` | -10s |
| `L` | +10s |

Pressing the same direction again within 700ms adds to the counter (`+5s`, `+10s`, `+15s`, etc.). Switching directions starts a new count and clears the opposite badge.

## Behavior notes

* Does not intercept or reimplement seeking; listens in the capture phase and lets YouTube handle the actual playback jump.
* Skips input fields, contenteditable elements, and arrow-driven widgets (menus, sliders, tabs, listboxes, radios).
* Ignored during ads (`ad-showing`).
* Keeps the bottom control bar visible during a burst by removing `ytp-unified-seek-hide-controls` and applying `.yss-seeking`.
* Builds badge SVG elements via DOM APIs rather than `innerHTML`.
* Respects `prefers-reduced-motion`.

## Files

* `manifest.json` - MV3 config targeting `[https://www.youtube.com/](https://www.youtube.com/)*` at `document_idle`.
* `content.js` - Key handling, burst state, mutation observer for control visibility, badge rendering.
* `styles.css` - Overlay positioning, chase animation, fullscreen sizing, reduced-motion rules, and `.yss-seeking` overrides.

## Load unpacked

1. Open `chrome://extensions` (or your browser's extension page) and enable Developer mode.
2. Click **Load unpacked** and select the folder containing `manifest.json`.