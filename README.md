# Canvasea

> [!CAUTION]
> ### This is a vibecoded experiment
> Canvasea's code was written by AI agents and has not had an independent security audit. Expect bugs and breakage, and use it at your own risk. Moreover this isn't its own browser. Web pages are handled by official Firefox, with its normal sandbox and password storage, and Firefox security updates come from Mozilla. 

<img width="1282" height="929" alt="Canvasea" src="https://github.com/user-attachments/assets/eaf1dba8-e84e-4ce1-8a71-e77b072cff82" />

Canvasea puts your Firefox tabs on an infinite canvas. Each tab is a live page, sitting where you put it. Zoom in and you are browsing. Zoom out and you see your whole train of thought.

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

- **Looks like Firefox until you zoom out.** Your tab strip stays while you browse and steps aside on the canvas. Three short hints show you around the first time.
- **Real pages, not thumbnails.** Use a page right where it sits. A new tab takes the next free spot.
- **Room to see around you.** The current page opens at 80%. The `%` button jumps to full size and back.
- **Text stays readable.** Each page zooms in to make up for the canvas zoom out, so at 80% it opens at 125%. The `−` and `+` above a page change just that page; click the number to reset.
- **Links leave a trail.** Open a link in a new tab and it lands beside its parent, joined by an arrow.
- **Groups you can see.** Firefox's own tab groups, drawn as frames you can name, colour and drag.
- **Your layout comes back** with your tabs after a restart.
- **Light on your machine.** Up to 10 nearby pages stay live (4 or 20 if you prefer). Distant or very small ones show a still or an icon.
- **Scrolling goes where you point.** Over a page it scrolls that page, even zoomed out. Over empty canvas it pans.

## Install

There is no setup file. The scripts in [`_installer`](_installer) run from a copy of this repository.

**1. Get the files:** `git clone https://github.com/senecovian/Canvasea`, or on GitHub choose **Code** > **Download ZIP** and unzip it.

**2. Run the script for your system** from that folder:

| system | run |
|---|---|
| Windows | double-click `_installer\windows.cmd` |
| Linux | `sh _installer/linux.sh` |
| macOS | `sh _installer/macos.command` |

**3. Choose what you want:**

| choice | what happens |
|---|---|
| **Separate copy** (default) | Downloads Firefox from Mozilla (latest or ESR) into Canvasea's own folder, with its own profile. Your Firefox is left alone. No admin rights. |
| **Add to my Firefox** | Adds Canvasea to the Firefox you already have. It affects every profile of that Firefox and may ask for admin rights. |
| **Remove** | Undoes either of the above. It asks before deleting Canvasea's bookmarks, history and passwords. |

The separate copy is checked against Mozilla's SHA-256 checksum before use (and Mozilla's signature on Windows).

To bring bookmarks and passwords into a separate copy, open the ☰ menu, then **Settings**, and use **Import browser data**.

### Turning it off for one profile

If you added Canvasea to your own Firefox, open `about:config` in that profile, set `canvasea.disabled` to `true` and restart.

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
| `Delete` | close selected |
| `Esc` | clear selection, or return to the current page |

## Settings

Found on the toolbar at the bottom:

- Page zoom (70 to 100%)
- Number of live pages
- Scrolling empty canvas pans or zooms
- Toolbar hiding
- Link arrows

At full size the toolbar tucks into the bottom edge. Hover the grip to bring it back.

## Updates

- **Firefox** updates itself from Mozilla, as it always does.
- **Canvasea does not update itself.** To update, get the newest files (`git pull`) and run the script again.
- **If a Firefox update removes the canvas**, run the script again.
- **If a Firefox update breaks something**, Canvasea is built to step aside and give you normal tabs with a notice.

If you installed with an earlier `CanvaseaSetup` file, run the script and pick the separate copy. It reuses the same folder and profile.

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
node tools/run.mjs
```

## Limitations

- Only tested on Windows.
- Because of the per-page zoom, Firefox no longer remembers a zoom level per site. This also applies if you added Canvasea to your own Firefox.
- Very large sets of pages can stutter.
- Canvasea relies on Firefox internals, so a new Firefox version can need a Canvasea update.

## License

[MPL-2.0](LICENSE), the same as Firefox.

---

Canvasea is an independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.
