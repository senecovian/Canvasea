# Canvasfox

> [!CAUTION]
> ### This is a vibecoded experiment
> Canvasfox's code was written by AI agents and has not had an independent security audit. Expect bugs and breakage, and use it at your own risk. Moreover this isn't its own browser. Web pages are handled by official Firefox, with its normal sandbox and password storage, and Firefox security updates come from Mozilla. 

<img width="1282" height="929" alt="Canvasfox" src="https://github.com/user-attachments/assets/eaf1dba8-e84e-4ce1-8a71-e77b072cff82" />

Canvasfox puts your Firefox tabs on an infinite canvas. Each tab is a live page, sitting where you put it. Zoom in and you are browsing. Zoom out and you see your whole train of thought.

It is not a new browser engine or a fork you have to wait on: Canvasfox is a layer on top of an official, unmodified Firefox.

**[Demo](#demo)** · **[Screenshots](#screenshots)** · **[Features](#features)** · **[Install](#install)** · **[Controls](#controls)** · **[Settings](#settings)** · **[Updates](#updates)** · **[Development](#development)** · **[Limitations](#limitations)** · **[License](#license)**

## Demo

https://github.com/user-attachments/assets/8ec687c2-db24-4c9a-a880-6cdb4cc79767

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/focus.png" alt="A live page up close, with its neighbours in reach"></td>
    <td width="50%"><img src="docs/overview.png" alt="A research trail and a named group on the Canvasfox canvas"></td>
  </tr>
  <tr>
    <td align="center"><sub>Up close, with neighbouring pages in reach</sub></td>
    <td align="center"><sub>Zoomed out: a research trail and a named group</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/notes.png" alt="A note with text and a drawing, with the painting tools above it"></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><sub>Notes you can type and paint on</sub></td>
  </tr>
</table>

## Features

- **No tab bar.** The canvas holds your tabs. Prefer a tab strip? Set **Tab bar** to Auto or Show.
- **Notes on the canvas.** Type, or paint with pen, highlighter, eraser, lines, arrows and shapes. Ten colours for ink and text, six papers, undo, and save as an image.
- **Draw anywhere.** Turn on **Draw** and paint straight onto the empty canvas, behind your pages.
- **Real pages, not thumbnails.** Use a page right where it sits. A new tab takes the next free spot.
- **Room to see around you.** The current page opens at 80%. The `%` button jumps to full size and back.
- **Text stays readable.** Each page zooms in to make up for the canvas zoom out, so at 80% it opens at 125%. The `−` and `+` above a page change just that page; click the number to reset.
- **Links leave a trail.** Open a link in a new tab and it lands beside its parent, joined by an arrow.
- **Groups you can see.** Firefox's own tab groups, drawn as frames you can name, colour and drag.
- **Your layout comes back** with your tabs after a restart.
- **Light on your machine.** Up to 10 nearby pages stay live (4 or 20 if you prefer). Distant or very small ones show a still or an icon.
- **Scrolling goes where you point.** Over a page it scrolls that page, even zoomed out. Over empty canvas it pans.

## Install

There is no setup file. The installer script downloads the latest Canvasfox each time it runs.

**1. Get the script:** `git clone https://github.com/senecovian/Canvasfox`, or on GitHub choose **Code** > **Download ZIP** and unzip it.

**2. Run the script for your system** from that folder:

| system | run |
|---|---|
| Windows | double-click `installer\windows.cmd` |
| Linux | `sh installer/linux.sh` |
| macOS | `sh installer/macos.command` |

**3. Choose what you want:**

| choice | what happens |
|---|---|
| **Separate copy** (default) | Downloads Firefox from Mozilla (latest or ESR) into Canvasfox's own folder, with its own profile. Your Firefox is left alone. No admin rights. |
| **Add to my Firefox** | Adds Canvasfox to the Firefox you already have. It affects every profile of that Firefox and may ask for admin rights. |
| **Remove** | Undoes either of the above. It asks before deleting Canvasfox's bookmarks, history and passwords. |

The separate copy is checked against Mozilla's SHA-256 checksum before use (and Mozilla's signature on Windows).

To bring bookmarks and passwords into a separate copy, open the ☰ menu, then **Settings**, and use **Import browser data**.

### Turning it off for one profile

If you added Canvasfox to your own Firefox, open `about:config` in that profile, set `canvasfox.disabled` to `true` and restart.

### Coming from Canvasea

Run the script and pick the separate copy. Your profile, bookmarks and canvas layout move over to Canvasfox.

### Good to know

- **Windows** is the tested platform. **Linux and macOS are experimental** and have not been tried yet.
- Snap, Flatpak and Microsoft Store versions of Firefox cannot be changed. Use the separate copy.
- On macOS, changing an app breaks its signature, and macOS may block the change or complain. The separate copy is the safer choice.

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
| New note | **Note** on the toolbar |
| Draw on the canvas | **Draw** on the toolbar, then drag on empty space; `Esc` to stop |
| Pick a tool on a note or while drawing | `P` pen, `H` highlighter, `E` eraser, `L` line, `A` arrow, `R` rectangle, `O` ellipse, `T` text (notes only) |
| Brush thinner / thicker | `[` / `]` |
| Straight 45° lines, squares and circles | hold `Shift` while drawing |
| Colour a note's text | pick a colour while the text tool is on |
| Undo / redo on a note or drawing | `Ctrl+Z` / `Ctrl+Y` |
| Delete a note | its ✕, the trash button on its tools, or `Delete` (twice if it has content) |
| Close a page | the ✕ above it |
| Close every tab | **Close all** on the toolbar, then click again to confirm (pinned tabs stay) |
| Zoom one page | `−` / `+` above it |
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
| `M` | new note |
| `D` | draw on the canvas |
| `Delete` | close selected |
| `Esc` | clear selection, or return to the current page |

## Settings

Found on the toolbar at the bottom:

- Tab bar: Hide (default), Auto (shows while browsing) or Show
- Page zoom (70 to 100%)
- Number of live pages
- Scrolling empty canvas pans or zooms
- Toolbar hiding
- Link arrows
- Auto update

At full size the toolbar tucks into the bottom edge. Hover the grip to bring it back.

## Updates

- **Firefox** updates itself from Mozilla, as it always does.
- **Canvasfox** checks this repository when it starts. If there is a newer version, it downloads it and asks you to restart. Turn this off with **Auto update** in Settings.
- If you added Canvasfox to a Firefox you cannot write to (such as in Program Files), it tells you to run the script again.
- Updates are not signed. They run with full browser access, so you are trusting this GitHub account.
- **If a Firefox update removes the canvas**, run the script again.
- **If a Firefox update breaks something**, Canvasfox is built to step aside and give you normal tabs with a notice.

If you installed with an earlier `CanvasfoxSetup` file, run the script and pick the separate copy. It reuses the same folder and profile.

## Development

Firefox's startup configuration feature loads about 2,000 lines of plain JavaScript and CSS, with no dependencies and no bundler. Every line was written by AI agents under human direction. Start with [AGENTS.md](AGENTS.md) and [ARCH.md](ARCH.md).

You need Node.js, Git and an installed Firefox. There is nothing to build.

```powershell
node tools/check.mjs
```

The browser tests run on a throwaway copy of that Firefox, with a temporary profile:

```powershell
node --test tests/browser/canvas.test.mjs
```

```powershell
node --test tests/browser/update.test.mjs
```

```powershell
node tools/run.mjs
```

Set `CANVASFOX_SOURCE` to a checkout to install from it instead of downloading.

## Limitations

- Only tested on Windows.
- Because of the per-page zoom, Firefox no longer remembers a zoom level per site. This also applies if you added Canvasfox to your own Firefox.
- Very large sets of pages can stutter.
- Canvasfox relies on Firefox internals, so a new Firefox version can need a Canvasfox update.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasfox is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
