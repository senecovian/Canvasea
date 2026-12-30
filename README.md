<p align="center"><img src="src/icon.svg" width="180" alt="Canvasfox logo: a fox curled around a painted canvas"></p>

# Canvasfox

> [!CAUTION]
> ### This is a vibecoded experiment
> Canvasfox's code was written by AI agents and has not had an independent security audit. Expect bugs and breakage, and use it at your own risk. Moreover this isn't its own browser. Web pages are handled by official Firefox, with its normal sandbox and password storage, and Firefox security updates come from Mozilla. 

https://github.com/user-attachments/assets/8ec687c2-db24-4c9a-a880-6cdb4cc79767

Canvasfox puts your Firefox tabs on an infinite canvas. Each tab is a live page, sitting where you put it. Zoom in and you are browsing. Zoom out and you see your whole train of thought.

It is not a new browser engine or a fork you have to wait on: Canvasfox is a layer on top of an official, unmodified Firefox.

**[Demo](#demo)** · **[Screenshots](#screenshots)** · **[Features](#features)** · **[Install](#install)** · **[Controls](#controls)** · **[Settings](#settings)** · **[Updates](#updates)** · **[Development](#development)** · **[Limitations](#limitations)** · **[License](#license)**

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
    <td width="50%"><img src="docs/notes.png" alt="A note with text and a drawing, with the painting tools above it"></td>
    <td width="50%"><img src="docs/find.png" alt="The find box listing pages, a note and commands"></td>
  </tr>
  <tr>
    <td align="center"><sub>Notes you can type and paint on</sub></td>
    <td align="center"><sub>Find any page, note or command</sub></td>
  </tr>
</table>

## Features

- **No tab bar.** The canvas holds your tabs. Prefer a tab strip? Set **Tab bar** to Auto or Show.
- **Notes on the canvas.** Type, or paint with pen, highlighter, eraser, lines, arrows and shapes. Ten colours, seven papers, four text sizes, and save as an image.
- **Draw and write anywhere.** Turn on **Draw** and paint or type straight onto the empty canvas.
- **Paste or drop anything.** Pictures and text become notes, links open as pages.
- **Undo.** Moves, tidying, notes and drawings can be undone. Closed tabs come back with one click.
- **Find.** One box for every open page, note, group and command.
- **Arrange it together.** Select pages, notes and drawings at once, move them, line them up with guides, duplicate them.
- **Take it with you.** Copy your links and notes as Markdown.
- **Make it yours.** Backgrounds, grid, accent colour, and every canvas shortcut can be changed.
- **Real pages, not thumbnails.** Use a page right where it sits. A new tab takes the next free spot.
- **Room to see around you.** The current page opens at 80%. The `%` button jumps to full size and back.
- **Text stays readable.** Each page zooms in to make up for the canvas zoom out, so at 80% it opens at 125%. The `−` and `+` above a page change just that page; click the number to reset.
- **Links leave a trail.** Open a link in a new tab and it lands beside its parent, joined by an arrow.
- **Groups you can see.** Firefox's own tab groups, drawn as frames you can name, colour and drag.
- **Your layout comes back** with your tabs after a restart. Each window keeps its own notes and drawings.
- **Light on your machine.** Up to 10 nearby pages stay live (4 or 20 if you prefer). Distant or very small ones show a still or an icon.
- **Scrolling goes where you point.** Over a page it scrolls that page, even zoomed out. Over empty canvas it pans.

## Install

### Windows

1. Download **[CanvasfoxSetup.exe](https://github.com/senecovian/Canvasfox/raw/main/installer/CanvasfoxSetup.exe)**.
2. Open it. It is unsigned, so if Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.
3. Click **Install**. When it is done, click **Open Canvasfox**.

It downloads the latest Canvasfox each time, so the same file also updates, repairs or removes it later. You can also find it under Windows **Settings** > **Apps** > **Canvasfox**.

### Linux and macOS

Get the scripts with `git clone https://github.com/senecovian/Canvasfox` (or **Code** > **Download ZIP**), then run this from that folder:

| system | run |
|---|---|
| Linux | `sh installer/linux.sh` |
| macOS | `sh installer/macos.command` |

If Canvasfox is already installed, the script shows your version and the newest one, and offers to update it. On Windows, `installer\windows.cmd` does the same in a text window.

### What you can choose

| choice | what happens |
|---|---|
| **Separate copy** (default) | Downloads Firefox from Mozilla (latest or ESR) into Canvasfox's own folder, with its own profile. Your Firefox is left alone. No admin rights. |
| **Add to my own Firefox** | Adds Canvasfox to the Firefox you already have. It affects every profile of that Firefox and may ask for admin rights. |
| **Update** | Updates every Canvasfox found on the computer. Tabs, notes and bookmarks stay. |
| **Remove** | Undoes any of the above. It asks before deleting Canvasfox's bookmarks, history and passwords. |

The separate copy is checked against Mozilla's SHA-256 checksum before use (and Mozilla's signature on Windows).

To bring bookmarks and passwords into a separate copy, open the ☰ menu, then **Settings**, and use **Import browser data**.

### Turning it off for one profile

If you added Canvasfox to your own Firefox, open `about:config` in that profile, set `canvasfox.disabled` to `true` and restart.

### Coming from Canvasea

Run setup and choose **Update**. Your profile, bookmarks and canvas layout move over to Canvasfox.

### Good to know

- **Windows** is the tested platform. **Linux and macOS are experimental** and have not been tried yet.
- Snap, Flatpak and Microsoft Store versions of Firefox cannot be changed. Use the separate copy.
- On macOS, changing an app breaks its signature, and macOS may block the change or complain. The separate copy is the safer choice.

## Controls

### Mouse and shortcuts

| do | how |
|---|---|
| Zoom the canvas | `Ctrl`+wheel |
| Pan | scroll or drag empty canvas, middle-drag, or `Space`+drag |
| Move left and right | `Alt`+wheel, over pages too |
| Menu for a page, note, group or the canvas | right-click its title, or empty canvas |
| Find | `Ctrl+Shift+L` anywhere, or `/` on the canvas |
| See everything, and back | `Ctrl+Shift+Space` |
| Fly to a page | double-click its title, or click it when zoomed far out |
| Move / resize a page or note | drag its title / its bottom-right corner; hold `Alt` to skip lining up |
| Page size for phone, tablet or laptop | right-click a page title > **Page size** |
| New tab | `Ctrl+T`, or double-click empty canvas |
| New note | **Note** on the toolbar |
| Draw on the canvas | **Draw** on the toolbar, then drag on empty space; `Esc` to stop |
| Pick a tool on a note or while drawing | `P` pen, `H` highlighter, `E` eraser, `L` line, `A` arrow, `R` rectangle, `O` ellipse, `T` text |
| Brush thinner / thicker | `[` / `]` |
| Straight 45° lines, squares and circles | hold `Shift` while drawing |
| Colour a note's text | pick a colour while the text tool is on |
| Undo / redo | `Ctrl+Z` / `Ctrl+Y` |
| Delete a note or drawing | select it and press `Delete`, or use the ✕ on a note; **Undo** appears below |
| Close a page | the ✕ above it |
| Close every tab | **Close all** on the toolbar, then click again to confirm (pinned tabs stay) |
| Zoom one page | `−` / `+` above it |
| Select several | `Shift`+drag a box, or `Shift`+click titles |
| Rename / recolour a group | double-click its name / click its dot |

### Keys, after clicking empty canvas

Press `?` for the full list, and click a key there to change it.

| key | action |
|---|---|
| `G` / `Shift+G` | group / ungroup |
| `T` | tidy everything |
| `F` | see everything |
| `0` | page zoom / full size |
| `N` | new tab |
| `M` | new note |
| `D` | draw on the canvas |
| `Ctrl+V` | paste text, a picture or a link |
| `Ctrl+D` | duplicate selection |
| `Ctrl+C` | copy as Markdown (selection, or everything) |
| `Ctrl+A` | select everything |
| arrow keys | move the selection, or the canvas |
| `Delete` | delete or close selection |
| `Esc` | clear selection, or return to the current page |

## Settings

Found on the toolbar at the bottom:

- Background, grid and accent colour
- Snap to line up, and a map when zoomed out
- Tab bar: Hide (default), Auto (shows while browsing) or Show
- Page zoom (70 to 100%)
- Number of live pages
- Scrolling empty canvas pans or zooms
- Toolbar hiding
- Link arrows
- Auto update, and a check for updates
- Keyboard shortcuts, import from another browser, and reset

At full size the toolbar tucks into the bottom edge. Hover the grip to bring it back.

## Updates

- **Firefox** updates itself from Mozilla, as it always does.
- **Canvasfox** checks this repository when it starts. If there is a newer version, it downloads it and asks you to restart. Turn this off with **Auto update** in Settings, or look any time with **Check for updates** there.
- If you added Canvasfox to a Firefox you cannot write to (such as in Program Files), it tells you to run setup again.
- Updates are not signed. They run with full browser access, so you are trusting this GitHub account.
- **If a Firefox update removes the canvas**, run setup again.
- **If a Firefox update breaks something**, Canvasfox is built to step aside and give you normal tabs with a notice.

## Development

Firefox's startup configuration feature loads about 6,000 lines of plain JavaScript and CSS, with no dependencies and no bundler. Every line was written by AI agents under human direction. Start with [AGENTS.md](AGENTS.md) and [ARCH.md](ARCH.md).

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
- Notes from a private window are gone when it closes.
- Canvasfox relies on Firefox internals, so a new Firefox version can need a Canvasfox update.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasfox is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
