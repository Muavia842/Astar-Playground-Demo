# A* Playground — Demo Recording Shot List

**Target:** 75-second LinkedIn demo. 1920×1080 @ 60fps. Mute system audio.

## Before you hit record

1. Open the app at `http://localhost:8000` in a clean Chrome window (no extensions bar, bookmarks bar hidden: `Ctrl+Shift+B`).
2. Zoom browser to **110%** (`Ctrl + +` once) — UI text reads better when re-encoded.
3. Open DevTools console (`F12` → Console tab), paste the contents of `demo-script.js`, hit Enter. You'll see `[demo] ready — call demo.run() to play, demo.step(n) for one scene.`
4. Close DevTools. Resize window to **1920×1080** exactly (use the OBS source size match, or PowerToys FancyZones).
5. Start your recorder. Wait 2 seconds of clean frame, then re-open console (`F12`), run `demo.run()`, and immediately close DevTools.

The script drives every interaction at fixed timings so the recording matches the SRT captions to the frame.

---

## Shot timeline (matches `captions.srt`)

| # | Time | Duration | What's on screen | Driven by |
|---|---|---|---|---|
| 1 | 0:00–0:04 | 4s | Title card frame (open `title.html` in a tab beforehand, or cut it in editing) | manual |
| 2 | 0:04–0:14 | 10s | Playground: scatter preset → path appears → drag start to corner → path adapts | `demo.step(1)` |
| 3 | 0:14–0:26 | 12s | Step-by-Step: switch mode, press Play; camera focus on pseudocode panel + grid | `demo.step(2)` |
| 4 | 0:26–0:38 | 12s | Path Anatomy: switch mode, hover steps so g/h/f panel cycles through values | `demo.step(3)` |
| 5 | 0:38–0:52 | 14s | Compare: switch mode, Config B → Zero (Dijkstra); delta strip updates | `demo.step(4)` |
| 6 | 0:52–1:05 | 13s | Montage: weighted A\* slider 1×→2.5×, 8-way→4-way, greedy-trap scenario, theme toggle, PNG export click | `demo.step(5)` |
| 7 | 1:05–1:15 | 10s | Outro card (open `outro.html`) | manual |

`demo.run()` plays steps 1–6 back-to-back with the exact gaps the SRT expects. If you fumble a scene, `demo.reset()` and replay just that one with `demo.step(n)`.

---

## Manual tips

- **Cursor visibility:** OBS → Settings → Sources → Display Capture → "Capture cursor" ON.
- **Don't move the cursor** during scenes 2–5 unless the script tells you to. The script handles all clicking; idle cursor is fine.
- **For the title/outro:** open `demo/title.html` and `demo/outro.html` in a tab each. Either screen-capture those tabs for 4s/10s and edit them in, or use them as PNG exports.
- **Music:** any royalty-free track ~90 BPM. Don't talk over it — captions do the work.
- **Vertical (9:16) crop for Reels/Shorts:** in your editor, scale 175%, anchor on the grid center. The sidebar will go off-screen — that's fine, the script does most action grid-side.

## Re-record a single scene

```js
demo.reset()      // clear walls, recenter start/goal, mode=Playground
demo.step(3)      // play just scene 3 (Path Anatomy)
```
