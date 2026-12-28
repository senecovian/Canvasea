# Canvasea

**Your tabs deserve more than a 40-pixel strip.**

<img width="1282" height="929" alt="image" src="https://github.com/user-attachments/assets/eaf1dba8-e84e-4ce1-8a71-e77b072cff82" />

Canvasea turns Firefox into a browser with no tab bar. Every page lives on an infinite canvas: live, full-size, exactly where you put it. Zoom in and it is a browser. Zoom out and it is your whole train of thought.

![A live page up close, with its neighbours in reach](docs/focus.png)
![A research trail and a named group on the Canvasea canvas](docs/overview.png)

## Why it feels different

- **Real pages, not thumbnails.** What you see on the canvas is the page itself, rendered sharp at any zoom. The pages nearest to you stay running.
- **Your research draws itself.** Open a link in a new tab and it lands beside its parent, joined by an arrow. No more wondering how you got there.
- **Space is memory.** Put the docs on the left, the experiments on the right, the "read later" pile far away. It is all still there after a restart.
- **Groups you can see.** Frame related pages, name them, colour them, drag them as one.
- **One motion out, one click back.** `Ctrl`+wheel to pull back, click a page to fly into it.

## Get it

Windows 64-bit.

1. Download `CanvaseaSetup` from [Releases](https://github.com/senecovian/Canvasea/releases) and run it. No admin rights needed.
2. Pick the latest Firefox or ESR.
3. Open **Canvasea**.

Setup downloads an official Firefox from Mozilla into Canvasea's own folder, so your normal Firefox is not touched. Firefox keeps itself updated as usual, and Canvasea updates itself from this repository (turn that off in Settings). The setup file is unsigned, so Windows may warn you.

## Controls

Pages open at 80%, so the canvas is always in sight. The `%` button switches between 80% and 100%. At 100% the toolbar tucks into the bottom edge; hover the grip to bring it back.

| do | how |
|---|---|
| Zoom | `Ctrl`+wheel |
| Pan | scroll or drag empty canvas; middle-drag |
| Overview and back | `Ctrl+Shift+Space` |
| Fly to a page | click it when zoomed far out, or double-click its title |
| Move / resize | drag the title / the bottom-right corner |
| New tab | `Ctrl+T`, or double-click empty canvas |
| Select several | `Shift`+drag a box, or `Shift`+click titles |

With the canvas focused (click empty space):

| key | action |
|---|---|
| `G` / `Shift+G` | group / ungroup |
| `T` | tidy everything |
| `F` | overview |
| `0` | 80% / 100% |
| `N` | new tab |
| `Delete` | close selected |
| `Esc` | clear selection, or return to the current page |

Double-click a group name to rename it; click its dot to change colour. Scrolling over a page scrolls that page, even zoomed out.

**Settings** on the toolbar: page zoom, how many pages stay live, what scrolling empty canvas does, toolbar hiding and link arrows.

## Small on purpose

The whole canvas is under 2,000 lines of plain JavaScript and CSS on top of an unmodified, official Firefox, with no dependencies and no bundler. Every line was written by AI agents under human direction, and the repo is laid out so the next agent can find its way fast: see [AGENTS.md](AGENTS.md) and [ARCH.md](ARCH.md).

## Build it

The setup file needs only Node.js and NSIS:

```powershell
node tools/cv.mjs release
```

To develop and run the browser tests you also need Git and [MozillaBuild](https://wiki.mozilla.org/MozillaBuild) in `C:\mozilla-build` (no C++ compile):

```powershell
node tools/cv.mjs setup
```

```powershell
node tools/cv.mjs test
```

## Early days

This is 0.1.0. Expect rough edges:

- Only the 10 nearest pages stay live (adjustable); the rest show a still or an icon until you get close.
- Very large sets of pages can stutter.
- Windows only for now.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasea is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
