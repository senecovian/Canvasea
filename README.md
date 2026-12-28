# Canvasea

**Your tabs deserve more than a 40-pixel strip.**

<img width="1282" height="929" alt="image" src="https://github.com/user-attachments/assets/eaf1dba8-e84e-4ce1-8a71-e77b072cff82" />

Canvasea replaces Firefox's tab bar with an infinite canvas. Each tab is a page on that canvas, sitting where you put it. Zoom in and you are browsing. Zoom out and you see your whole train of thought.

It is not a separate browser engine or a fork you have to wait on: Canvasea is a layer on top of an official, unmodified Firefox.

![A live page up close, with its neighbours in reach](docs/focus.png)
![A research trail and a named group on the Canvasea canvas](docs/overview.png)

## How it works

- **Tabs are pages on a canvas.** The real page, not a thumbnail. A new tab takes the next free spot.
- **The current page opens at 80%**, so its surroundings stay in sight. Click into it and use it like any web page. The `%` button jumps to full size and back.
- **Links leave a trail.** Open a link in a new tab and it lands beside its parent, joined by an arrow.
- **Groups are Firefox's own tab groups**, drawn as frames you can name, colour and drag.
- **Your layout comes back** with your tabs after a restart.
- **Only nearby pages run.** Up to 10 stay live (4 or 20 if you prefer). Distant or very small ones show a still or an icon until you get close.
- **Scrolling goes where you point.** Over a page it scrolls that page, even zoomed out. Over empty canvas it pans.

## Install

You need 64-bit Windows 10 or 11 and an internet connection. No admin rights.

1. Open [Releases](https://github.com/senecovian/Canvasea/releases) and download `CanvaseaSetup-<version>.exe` from the newest one.
2. Run it. The file is unsigned, so if Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.
3. Pick a Firefox version:
   - **Latest Firefox** (recommended): newest features.
   - **Firefox ESR**: changes about once a year, so updates are less likely to disturb Canvasea.
4. Click **Install**. Setup downloads Firefox from Mozilla and adds Canvasea, which can take a few minutes.
5. Click **Finish** to open it. Later, use the **Canvasea** shortcut on your desktop or Start menu.

Canvasea gets its own folder (`%LOCALAPPDATA%\Canvasea`) and its own profile, so a Firefox you already use is left alone. To bring your bookmarks and passwords over, open the ☰ menu, then **Settings**, and use **Import browser data**.

**Switching between Latest and ESR:** close Canvasea and run setup again. Each version keeps a separate profile, so bookmarks and tabs do not carry across.

**Uninstall:** Windows **Settings** > **Apps** > **Canvasea**. It asks before deleting your bookmarks, history and passwords.

**If setup fails:** check your connection, close any open Canvasea window and run it again. The setup window shows what went wrong.

## Updates

- **Firefox** updates itself from Mozilla, as it always does.
- **Canvasea** checks this repository's latest release when it starts and updates itself. Turn that off under Settings.
- **If a Firefox update breaks something**, Canvasea is built to step aside and give you normal tabs with a notice.

## Controls

| do | how |
|---|---|
| Zoom the canvas | `Ctrl`+wheel |
| Pan | scroll or drag empty canvas, or middle-drag |
| See everything, and back | `Ctrl+Shift+Space` |
| Fly to a page | double-click its title, or click it when zoomed far out |
| Move / resize a page | drag its title / its bottom-right corner |
| Close a page | the red button above it |
| New tab | `Ctrl+T`, or double-click empty canvas |
| Select several | `Shift`+drag a box, or `Shift`+click titles |

After clicking empty canvas:

| key | action |
|---|---|
| `G` / `Shift+G` | group / ungroup |
| `T` | tidy everything |
| `F` | see everything |
| `0` | page zoom / full size |
| `N` | new tab |
| `Delete` | close selected |
| `Esc` | clear selection, or return to the current page |

Double-click a group name to rename it; click its dot to change colour.

## Settings

On the toolbar at the bottom: page zoom (70 to 100%), number of live pages, whether scrolling empty canvas pans or zooms, toolbar hiding, link arrows and automatic updates. At full size the toolbar tucks into the bottom edge; hover the grip to bring it back.

## Under the hood

Firefox's startup configuration feature loads about 2,000 lines of plain JavaScript and CSS. No dependencies, no bundler, and no Firefox files are modified. Every line was written by AI agents under human direction, and the repo is laid out so the next agent can find its way fast: see [AGENTS.md](AGENTS.md) and [ARCH.md](ARCH.md).

## Build it

The setup file needs Node.js and NSIS (point `MAKENSIS` at `makensis.exe`):

```powershell
node tools/cv.mjs release
```

To develop and run the browser tests you also need Git and [MozillaBuild](https://wiki.mozilla.org/MozillaBuild) in `C:\mozilla-build`. No C++ is compiled.

```powershell
node tools/cv.mjs setup
```

```powershell
node tools/cv.mjs test
```

## Early days

Expect rough edges:

- Windows only.
- Very large sets of pages can stutter.
- Canvasea relies on Firefox internals, so a new Firefox version can need a Canvasea update.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasea is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
