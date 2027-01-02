<p align="center"><img src="src/icon.svg" width="180" alt="Canvasfox logo: a fox curled around a dark canvas with a dot grid"></p>

<h1 align="center">Canvasfox</h1>

<p align="center"><b>Your Firefox tabs on an infinite canvas, with notes and drawings beside them.</b></p>

<p align="center"><a href="https://github.com/senecovian/Canvasfox/releases/download/v1.0.1/CanvasfoxSetup.exe"><img src="docs/download.svg" width="232" alt="Download Canvasfox for Windows"></a><br><sub>Open source. <a href="#linux-and-macos-experimental">Linux and macOS</a></sub></p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#first-steps">First steps</a> ·
  <a href="#features">Features</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#settings">Settings</a> ·
  <a href="#updates">Updates</a> ·
  <a href="#troubleshooting">Troubleshooting</a> ·
  <a href="#limitations">Limitations</a> ·
  <a href="#development">Development</a>
</p>

> [!WARNING]
> Canvasfox is still under development.<br>It's usable and feature rich, but expect some issues and frequent updates.

> [!NOTE]
> Designed and directed by me, with AI assisted development.
> - **Not a fork or a new browser.** It is a layer on official Firefox, and Firefox's own program files are not changed.
> - **Firefox does the sensitive work.** Web pages, sandboxing and passwords are handled by Firefox, and its security updates come from Mozilla.
> - **Checked download.** Setup checks Firefox against Mozilla's checksum, and on Windows also its signature.
> - **Kept apart.** By default it gets its own copy and profile, so the Firefox you use now is not touched.
> - **Open source.** You can read every line.

[canvasfox-session.webm](https://github.com/user-attachments/assets/b7cde5d5-e6f8-406c-8898-6ab1aada888f)

Every tab is a live page that stays where you put it. Zoom in and you are browsing. Zoom out and you see everything you have open, how you got there, and what you wrote about it.

Canvasfox is not a fork or a new engine. It is a layer that runs on top of official Firefox.

<table>
  <tr>
    <td width="50%"><img src="docs/overview.webp" alt="Wikipedia, NASA and Firefox pages on a canvas, joined by arrows, with a named group and a red circle drawn around one page"></td>
    <td width="50%"><img src="docs/trail.webp" alt="A Wikipedia page with labelled arrows to the pages before and after it, and a small map in the corner"></td>
  </tr>
  <tr>
    <td align="center"><sub>Zoomed out: pages, link arrows, a group and a drawing</sub></td>
    <td align="center"><sub>Closer: arrows show the trail, and a map shows the rest</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/notes.webp" alt="A yellow note with text and a drawing, with the painting tools above it"></td>
    <td width="50%"><img src="docs/find.webp" alt="The Find box listing two pages and a note"></td>
  </tr>
  <tr>
    <td align="center"><sub>Notes to type and paint on</sub></td>
    <td align="center"><sub>Find any page, note, group or command</sub></td>
  </tr>
</table>

## Install

### Windows

1. Download **[CanvasfoxSetup.exe](https://github.com/senecovian/Canvasfox/releases/download/v1.0.1/CanvasfoxSetup.exe)** and open it.
2. Click **Install**, then **Open Canvasfox** when it is done.

Setup downloads Firefox from Mozilla and Canvasfox from this repository, and installs them for your user account only. Open it again later to update, reinstall or remove Canvasfox. It needs 64-bit Windows.

**If Windows shows a warning:** the setup file is not code-signed, so Windows does not recognise its publisher. You can read [its source code](installer/setup/Setup.cs) and [the script it runs](installer/windows.ps1) first. To continue, choose **More info** > **Run anyway**.

### Linux and macOS (experimental)

You need `curl` and `unzip`.

```sh
git clone https://github.com/senecovian/Canvasfox
cd Canvasfox
sh installer/linux.sh
```

On macOS, run `sh installer/macos.command` instead of the last line. Do not use `sudo`; the script asks for your password only if it needs it.

### Your options

| choice | what it does |
|---|---|
| **Separate copy** (default) | Gives Canvasfox its own Firefox, downloaded from Mozilla, and its own profile. The Firefox you use now is not touched. |
| **Add to my own Firefox** | Puts Canvasfox into the Firefox you already have, in every profile. May ask for admin rights. |
| **Remove** | Undoes any of these. It asks before deleting Canvasfox's bookmarks, history and passwords. |

Before a separate copy is used, setup checks the Firefox download against Mozilla's checksum, and on Windows also its signature.

## First steps

1. **Zoom out** with `Ctrl`+wheel. Your tabs are pages on a canvas.
2. **Go to a page** by clicking it when zoomed far out, or by double-clicking its title.
3. **Move a page** by dragging its title. Resize it from the bottom-right corner.
4. **Follow a link** with `Ctrl`+click. It opens beside the page, joined by an arrow, and you go straight to it. Middle-click opens it in the background instead (**Go to links opened in new tabs** in Settings takes you there too).
5. **Right-click the canvas** for notes, drawing and everything else. While **Draw** is on, right-drag moves the canvas and `Shift`+right-click opens this menu.

To bring your bookmarks and passwords along, open **Settings** (the sliders icon on the toolbar) and choose **Import from another browser**.

## Features

### Browse

- **Real pages, not thumbnails.** Click, type and scroll in a page right where it sits.
- **Starts in the overview.** Everything you have open, sized to fill the window.
- **Light or dark canvas.** Pick one in Settings, or follow your system.
- **Its own name and logo.** The separate copy calls itself Canvasfox inside the browser.
- **Room around the page.** Pages open at 85%, so the neighbours stay in sight. Text is enlarged to match, so it reads at normal size.
- **A trail of links.** Arrows show which page led to which. Click one to fly to the page at the other end, and again to come back. When that page's title is out of sight, the arrow shows the link you clicked.
- **Tabs in and out.** Drag a tab out of a page to give it its own place on the canvas. Drop a page by its title on another page's title to make it a tab there.
- **Note on a page.** Press `W` or **Note…** above a page to write why it is there.
- **Closed by mistake?** A dashed outline stays behind for 1 second with a **Restore** button, then goes poof. Change or turn it off in Settings.
- **No pile-ups.** Drop or grow a page onto another and they slide apart.
- **Groups you can see.** Firefox's own tab groups become frames you can name, colour and drag.
- **Step through your pages.** `‹` and `›` on the toolbar go to the previous or next page. Click `2 / 7` between them for the full list.
- **Any screen size.** Set a page to phone, tablet, laptop or desktop size from its right-click menu.
- **Find.** One box searches open pages, notes, groups and commands.
- **Back, forward and reload** on every page's title, without going to the page first.
- **It remembers.** Your layout comes back with your tabs after a restart. Firefox loads a page when you visit it; **⋯ > Load all pages** loads the rest at once.

### Take notes

- **Type or paint on a note.** Pen, highlighter, eraser, lines, arrows and shapes, in ten colours and four widths.
- **Or straight on the canvas.** Turn on **Draw** and use the empty space. Hold the right button to drag the canvas without leaving the pen.
- **Paste or drop things in.** Pictures and text become notes, and links open as pages. A link dragged out of a page opens where you drop it, with an arrow from that page. Drop it on a page's title bar to add it there as a tab. Text copied or dragged from a page keeps a link back to it.
- **Take it with you.** Save a note as an image, or copy your links and notes as Markdown.

### Arrange

- **Pages, notes and drawings work together.** Select, move, duplicate and delete them at once, with guides to line them up.
- **Tidy** puts everything in order in one click. Right-click it for other layouts: tiles, a line, by links or by site.
- **Clear notes and drawings.** In the `⋯` menu or by right-clicking the canvas: only what you can see, or everything. Pages stay.
- **Undo** covers moves, notes, drawings and clearing. `Ctrl+Shift+T` brings back a closed tab.

## Controls

These are the ones worth knowing. Press `?` on the canvas for the full list, and click a key there to change it.

### Mouse

| do | how |
|---|---|
| Zoom the canvas | `Ctrl`+wheel. With **Hold wheel and scroll to zoom** on, also hold the wheel down and scroll |
| Zoom only the page | `Ctrl`+`Shift`+wheel, or `Ctrl`+`+` / `Ctrl`+`-` |
| Reset the page's zoom | `Ctrl`+`0` |
| Move around | scroll or drag empty canvas, middle-drag, or `Space`+drag |
| Move around while drawing | right-drag |
| Canvas menu while drawing | `Shift`+right-click |
| Move left and right | `Alt`+wheel, over pages too |
| Scroll a page | wheel over it, even when zoomed out |
| Move without lining up | hold `Alt` while dragging |
| Select several | `Shift`+drag a box, or `Shift`+click titles |
| New tab | double-click empty canvas |
| Zoom one page | `−` / `+` beside its title; click the number to reset |
| Rename / recolour a group | double-click its name / click its dot |

### Keyboard

These work anywhere, even while you use a page:

| key | does |
|---|---|
| `Ctrl+Shift+Space` | step out to the view you came from, and back |
| `Ctrl+Shift+L` | find |
| `Ctrl+PageUp` / `Ctrl+PageDown` | previous / next page |
| `Ctrl+Shift+T` | reopen the last closed tab |
| `W` | add a note to a page |

These work after you click empty canvas:

| key | does |
|---|---|
| `N` / `M` / `D` | new tab / new note / draw |
| `F` / `0` | see everything / switch between page zoom and full size |
| `T` | tidy |
| `G` / `Shift+G` | group / ungroup |
| `Ctrl+Z` / `Ctrl+Y` | undo / redo |
| `Ctrl+C` / `Ctrl+V` | copy as Markdown / paste |
| `Ctrl+D` / `Ctrl+A` | duplicate / select everything |
| `Delete` | delete or close the selection |
| arrow keys | move the selection, or the canvas |
| `Esc` | stop drawing, clear the selection, or go back to the page |

### Drawing

These work on a note, or on the canvas while **Draw** is on:

| key | does |
|---|---|
| `P` `H` `E` `T` | pen, highlighter, eraser, text |
| `L` `A` `R` `O` | line, arrow, rectangle, ellipse |
| `S` | perfect strokes on or off: rough shapes turn clean, other lines turn smooth |
| `[` / `]` | thinner / thicker |
| hold `Shift` | straight lines, squares and circles |

## Settings

Open **Settings** (the sliders icon) on the toolbar. At full size the toolbar tucks into the edge; point at the grip to bring it back.

| Look | choices (**default**) |
|---|---|
| Theme | **System**, Light, Dark |
| Background | **System** (plain light or dark), Mint, Sand, Sky, Slate, Theme (the picture of your Firefox theme, animated ones too) |
| Theme picture (with the Theme background) | **Fill** (one large picture, soft), Repeat (sharp, at its own size) |
| Grid | **Dots**, Lines, None |
| Accent | **Blue**, Purple, Pink, Orange, Green, Gray |

| Moving around | |
|---|---|
| Scroll on empty canvas | **Pan**, Zoom |
| Hold wheel and scroll to zoom | On, **Off** |
| Loop cursor when panning | **On**, Off |
| Pan at edges when dragging | **On**, Off |
| Snap to line up | **On**, Off |
| Map when zoomed out | **On**, Off |

| Closing tabs | |
|---|---|
| Restore closed pages within | any number of seconds (**1**), 0 = off |
| Ask before closing all tabs | **On**, Off |
| Undo message (after closing or deleting) | On, **Off** |

| Updates | |
|---|---|
| Auto update | **Ask**, On, Off |
| Show what's new after updates | **On**, Off |
| Update channel | **Stable**, Nightly |

| Pages | |
|---|---|
| Canvas zoom when browsing | 70%, 80%, **85%**, 90%, 100% |
| Page buttons (back, forward, reload) | **Always**, On hover, Hidden |
| Click pages when zoomed out | **On**, Off |
| Go to links opened in new tabs (middle-click or the link's menu) | On, **Off** |
| Tabs inside pages | **On**, Off |
| Links opened in a new tab (middle-click, `Ctrl`+click or the link's menu) | **Own page**, Tab in the page |
| Links dropped on a page's title | **Tab in the page**, Own page |
| Link arrows | **On**, Off |
| Load all pages at startup | On, **Off** |
| Pages kept running | 4, **10**, 20 |

| Bars | |
|---|---|
| Tab bar | **Hide**, Auto (only while browsing), Show |
| Toolbar | **Auto-hide**, Always, Hidden |
| Toolbar position | **Bottom**, Top |
| Toolbar layout | **Pieces**, One bar |
| Toolbar labels | **Main buttons**, All, Icons only |
| Toolbar size | Small, **Medium**, Large |
| Toolbar buttons | show or hide each one; hidden ones move into the `⋯` menu (**Shortcuts** starts there) |

**Pages kept running** is how many nearby pages keep running at once. The others show a still picture or an icon until you get close. Lower it if things feel slow.

## Updates

- **Firefox** gets its updates from Mozilla, as usual.
- **Canvasfox** looks for a new version in this repository when it starts. By default it shows what changed and asks before updating. With **Auto update** on it downloads the new version, asks you to restart and then shows what is new, unless **Show what's new after updates** is off. With it off it does not look. **Check for updates** in Settings shows the changes and asks, in every case.
- **Update channel** picks **Stable** or **Nightly**. Nightly gets changes earlier and may break. Switching back to Stable downloads the stable version again.
- **New versions are not signed** for now. They run with full browser access, so you are trusting this GitHub account. Leave **Auto update** on **Ask** to decide each time.

## Troubleshooting

| problem | try |
|---|---|
| The canvas disappeared after a Firefox update | Run setup again. |
| Normal tabs and a notice instead of the canvas | Canvasfox could not start on this Firefox version and stepped aside. Check for a newer Canvasfox by running setup again. |
| "Run the installer again to get it" | Run setup and choose **Update**. Versions up to 1.0.3 could only update themselves once; this fixes it. It also appears if Canvasfox cannot write to that Firefox's folder. |
| Linux or macOS: "Your Firefox profile cannot be loaded" | Download Canvasfox again and run the script without `sudo`. It offers to fix files that belong to another user. |
| Setup cannot change your Firefox | Snap, Flatpak and Microsoft Store versions are locked. Use the separate copy. |
| You want one profile without the canvas | In that profile, open `about:config`, set `canvasfox.disabled` to `true` and restart. |

Something else? [Open an issue](https://github.com/senecovian/Canvasfox/issues).

## Limitations

- Firefox ESR does not work yet. Setup installs the latest Firefox.
- It relies on Firefox internals, so a new Firefox version can break it until Canvasfox is updated.
- Many live pages at once can stutter.
- Firefox no longer remembers a zoom level per site. This also applies if you add Canvasfox to your own Firefox.
- Notes made in a private window are gone when it closes.
- On macOS, adding Canvasfox to your own Firefox breaks the app's signature, and macOS may block it.

## Development

About 6,000 lines of plain JavaScript and CSS, loaded through Firefox's own startup configuration. No dependencies and no bundler. [ARCH.md](ARCH.md) maps the modules.

You need Node.js, Git and an installed Firefox. Tests run on a throwaway copy of that Firefox with a temporary profile.

| command | does |
|---|---|
| `node tools/run.mjs` | opens a throwaway Canvasfox from your checkout |
| `node tools/check.mjs` | quick checks and unit tests |
| `node --test tests/browser/canvas.test.mjs` | tests in a real Firefox |
| `node --test tests/browser/update.test.mjs` | tests the self update |
| `node tools/setup.mjs` | rebuilds `CanvasfoxSetup.exe` (Windows) |

To install from a checkout instead of GitHub, set `CANVASFOX_SOURCE` to its folder before running setup.

## License

Copyright © 2026–2027 Senecovian. Released under the [GNU General Public License v3.0](LICENSE): if you distribute Canvasfox or a work based on it, you must publish its source under the same license.

Canvasfox is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
