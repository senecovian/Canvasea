# Canvasea

> [!CAUTION]
> ### This is a vibecoded experiment
> Canvasea's code was written by AI agents and has not had an independent security audit. Expect bugs and breakage, and use it at your own risk. Moreover this isn't its own browser. Web pages are handled by official Firefox, with its normal sandbox and password storage, and Firefox security updates come from Mozilla. 

<img width="1282" height="929" alt="Canvasea" src="https://github.com/user-attachments/assets/eaf1dba8-e84e-4ce1-8a71-e77b072cff82" />

Canvasea replaces Firefox's tab bar with an infinite canvas. Each tab is a live page, sitting where you put it. Zoom in and you are browsing. Zoom out and you see your whole train of thought.

It is not a new browser engine or a fork you have to wait on: Canvasea is a layer on top of an official, unmodified Firefox.

**[Demo](#demo)** · **[Screenshots](#screenshots)** · **[Features](#features)** · **[Install](#install)** · **[Controls](#controls)** · **[Settings](#settings)** · **[Updates](#updates)** · **[Development](#development)** · **[Limitations](#limitations)** · **[License](#license)**

## Demo

https://github.com/user-attachments/assets/8ec687c2-db24-4c9a-a880-6cdb4cc79767

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/focus.png" alt="A live page up close, with its neighbours in reach"></td>
    <td width="50%"><img src="docs/overview.png" alt="A research trail and a named group on the Canvasea canvas"></td>
  </tr>
  <tr>
    <td align="center"><sub>Up close, with neighbouring pages in reach</sub></td>
    <td align="center"><sub>Zoomed out: a research trail and a named group</sub></td>
  </tr>
</table>

## Features

- **Real pages, not thumbnails.** Use a page right where it sits. A new tab takes the next free spot.
- **Room to see around you.** The current page opens at 80%. The `%` button jumps to full size and back.
- **Links leave a trail.** Open a link in a new tab and it lands beside its parent, joined by an arrow.
- **Groups you can see.** Firefox's own tab groups, drawn as frames you can name, colour and drag.
- **Your layout comes back** with your tabs after a restart.
- **Light on your machine.** Up to 10 nearby pages stay live (4 or 20 if you prefer). Distant or very small ones show a still or an icon.
- **Scrolling goes where you point.** Over a page it scrolls that page, even zoomed out. Over empty canvas it pans.

## Install

You need 64-bit Windows 10 or 11 and an internet connection. No admin rights.

1. Download `CanvaseaSetup-<version>.exe` from the newest [release](https://github.com/senecovian/Canvasea/releases).
2. Run it. The file is unsigned, so if Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.
3. Pick a Firefox version:
   - **Latest Firefox** (recommended): newest features.
   - **Firefox ESR**: changes about once a year, so updates are less likely to disturb Canvasea.
4. Click **Install**. Setup downloads Firefox from Mozilla, checks Mozilla's signature and SHA-256 checksum, then adds Canvasea. It can take a few minutes.
5. Click **Finish**. Later, use the **Canvasea** shortcut on your desktop or Start menu.

To check your download first, run this in PowerShell from your downloads folder and compare the result with `SHA256SUMS.txt` on the release:

```powershell
Get-FileHash .\CanvaseaSetup-<version>.exe
```

Canvasea gets its own folder (`%LOCALAPPDATA%\Canvasea`) and profile, so a Firefox you already use is left alone. To bring your bookmarks and passwords over, open the ☰ menu, then **Settings**, and use **Import browser data**.

### Switching between Latest and ESR

Close Canvasea and run setup again. Each version keeps a separate profile, so bookmarks and tabs do not carry across.

### Uninstall

Open Windows **Settings** > **Apps** > **Canvasea**. It asks before deleting your bookmarks, history and passwords.

### If setup fails

Check your connection, close any open Canvasea window and run it again. The setup window shows what went wrong.

## Controls

### Mouse and shortcuts

| do | how |
|---|---|
| Zoom the canvas | `Ctrl`+wheel |
| Pan | scroll or drag empty canvas, or middle-drag |
| See everything, and back | `Ctrl+Shift+Space` |
| Fly to a page | double-click its title, or click it when zoomed far out |
| Move / resize a page | drag its title / its bottom-right corner |
| New tab | `Ctrl+T`, or double-click empty canvas |
| Close a page | the red button above it |
| Select several | `Shift`+drag a box, or `Shift`+click titles |
| Rename / recolour a group | double-click its name / click its dot |

### Keys, after clicking empty canvas

| key | action |
|---|---|
| `G` / `Shift+G` | group / ungroup |
| `T` | tidy everything |
| `F` | see everything |
| `0` | page zoom / full size |
| `N` | new tab |
| `Delete` | close selected |
| `Esc` | clear selection, or return to the current page |

## Settings

Found on the toolbar at the bottom:

- Page zoom (70 to 100%)
- Number of live pages
- Scrolling empty canvas pans or zooms
- Toolbar hiding
- Link arrows
- Automatic updates

At full size the toolbar tucks into the bottom edge. Hover the grip to bring it back.

## Updates

- **Firefox** updates itself from Mozilla, as it always does.
- **Canvasea** checks this repository's latest release when it starts and updates itself, only if the download matches the release's SHA-256 checksum. A checksum catches a broken or altered download, but it is not a signature. Turn updates off under Settings.
- **If a Firefox update breaks something**, Canvasea is built to step aside and give you normal tabs with a notice.

## Development

Firefox's startup configuration feature loads about 2,000 lines of plain JavaScript and CSS, with no dependencies and no bundler. Every line was written by AI agents under human direction. Start with [AGENTS.md](AGENTS.md) and [ARCH.md](ARCH.md).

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

## Limitations

- Windows only.
- Very large sets of pages can stutter.
- Canvasea relies on Firefox internals, so a new Firefox version can need a Canvasea update.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasea is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
