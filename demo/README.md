# Demo recording kit

Files in this folder produce a deterministic 75-second screen recording of the A\* Playground for LinkedIn / X / Reels.

| File | Purpose |
|---|---|
| `SHOTLIST.md` | Scene-by-scene plan + recording checklist |
| `demo-script.js` | Paste into DevTools console — drives the on-screen actions automatically |
| `captions.srt` | Drop into CapCut / DaVinci Resolve / Premiere; captions auto-place to match timings |
| `title.html` | Open in browser, capture 4s of clean frame for the intro |
| `outro.html` | Same idea — 10s for the outro (edit the GitHub URL first!) |

## Quickstart

1. Serve the app:
   ```powershell
   python -m http.server 8000
   ```
2. Open `http://localhost:8000` in Chrome at **110% zoom**, **1920×1080** window.
3. Open `demo/title.html` and `demo/outro.html` in two extra tabs.
4. Edit `outro.html` and replace `<your-handle>` with your real GitHub username.
5. Start your screen recorder (OBS Studio recommended; Game Bar / ScreenToGif also fine).
6. Capture 4 seconds of `title.html`.
7. Switch to the app tab. Open DevTools console (`F12`), paste `demo-script.js`, hit Enter.
8. Close DevTools, run `demo.run()` from the console, then close DevTools again. Let it play through (~65s).
9. Capture 10 seconds of `outro.html`.
10. In your editor: concatenate the three clips, drop `captions.srt` onto the timeline, add a soft 90-BPM royalty-free track at -18 LUFS. Export 1080p H.264 for LinkedIn.

## Re-record one scene

```js
demo.reset()
demo.step(3)   // 1=Playground 2=Step-by-Step 3=Anatomy 4=Compare 5=Montage
```

## Vertical (9:16) cut

In your editor, scale 175% with the anchor on the grid center. Crop captions to ~85% width so they don't clip on mobile.

## Troubleshooting

- **`demo` is undefined** — DevTools console was closed before paste completed. Reopen and try again.
- **No PNG downloads in scene 5** — Chrome may have blocked the download silently; check the download bar. Won't affect the visible recording.
- **Pseudocode highlight invisible in scene 2** — increase browser zoom to 125% just for that scene, or set `sim-speed` lower than 3 in `demo-script.js`.
