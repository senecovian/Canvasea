# ARCH

## Product
Official Firefox (latest or ESR) + autoconfig loader + `src/`, installed by the scripts in `installer/`. No fork, no releases; updates come from `main`.

## Boot
`loader/autoconfig.js` -> `loader/canvasfox.cfg`: registers the chrome manifest, applies `canvasfox.js` as default prefs, on each window runs `Canvasfox.init`. Init throws -> tabs restored, notice shown. Profile pref `canvasfox.disabled` -> tabs restored.
Module URL `chrome://canvasfox/content/` = `src/`. Firefox internals hooked at runtime by `bridge/hook.mjs`.
Canvas is always on. Layers inside `#tabbrowser-tabbox`: `#canvasfox` (z0: grid, groups, links, frames), `#tabbrowser-tabpanels` (z1: real pages, CSS-transformed), `#canvasfox-top` (z2: titles, resize handles, HUD).

## Map (paths relative to src/)
| file | owns |
|---|---|
| `Canvasfox.sys.mjs` | entry |
| `app.mjs` | wires one per-window `app` |
| `control/render.mjs` | reconcile tabs to cards, layout (live vs parked) |
| `control/camera.mjs` | focus (80% / 100%), overview, toggle, zoom with snap |
| `control/commands.mjs` | every user command (HUD `data-cmd` and key maps name these) |
| `control/sync.mjs` | tab events, page focus/click to selection, window-resize refit, setting changes |
| `control/hints.mjs` | first-run hints, progress in pref `canvasfox_hint` |
| `core/geometry.mjs` | camera math, rects |
| `core/layout.mjs` | `CARD` sizes, free slot, tidy, group rect, drop target, refit |
| `core/view.mjs` | projection, live set, focus camera, link path |
| `core/spring.mjs` | critically damped animation |
| `core/model.mjs` | cards, camera, selection |
| `core/settings.mjs` | setting keys, options, defaults |
| `core/hints.mjs` | hint texts and order |
| `bridge/tabs.mjs` | gBrowser tabs + native tab groups |
| `bridge/panels.mjs` | show/park a tab panel on the canvas, docshell activation |
| `bridge/hook.mjs` | `gBrowser.canvasBrowsers`: keeps canvas pages rendering |
| `bridge/persist.mjs` | SessionStore tab values |
| `bridge/settings.mjs` | `canvasfox.*` prefs: load, save, watch |
| `bridge/snapshot.mjs` | `drawSnapshot` still for parked pages |
| `bridge/tabbar.mjs` | hide the tab strip via vertical-tabs prefs; undo |
| `bridge/update.mjs` `core/version.mjs` `version.txt` | self update from `main` |
| `core/notes.mjs` `bridge/notes.mjs` | note model, strokes, undo; profile file `canvasfox-notes.json` shared by all windows |
| `control/notes.mjs` `input/notes.mjs` | create, delete, draw, move, resize, type |
| `core/brush.mjs` `control/paint.mjs` `css/paintbar.css` | tool, ink and size per brush family, draw mode, tool bar state and shortcuts |
| `view/note.mjs` `view/paint.mjs` `view/paintbar.mjs` `view/icons.mjs` `css/note.css` | note, stroke painting and PNG export, tool bar, icons |
| `view/sheet.mjs` `input/sheet.mjs` `css/sheet.css` | draw mode on empty canvas: world-space strokes behind pages, kept as `sheet` in the notes file |
| `bridge/import.mjs` | Firefox's import wizard |
| `view/stage.mjs` | overlay root, world layers, camera to DOM, marquee |
| `view/card.mjs` | still, label, title, shield, resize handle per tab |
| `view/group.mjs` `view/links.mjs` | group frame and rename; parent-child arrows |
| `view/hud.mjs` `view/settings.mjs` `view/hints.mjs` | toolbar, settings panel, hint box |
| `view/dom.mjs` | `h`, `place`, `setText` |
| `input/pointer.mjs` | drag, resize, pan, marquee, click, dblclick |
| `input/wheel.mjs` | pan, ctrl/pinch zoom, wheel hand-over to far pages |
| `input/keys.mjs` `input/settings.mjs` | shortcuts; settings panel clicks |
| `css/index.css` `css/tokens.css` | imports; colors, shadows, font, light/dark |
| `css/chrome.css` | hide tab strip when zoomed out, overlay, marquee |
| `css/card.css` `css/label.css` `css/group.css` `css/hud.css` `css/settings.css` `css/hints.css` | components |
| `icon.svg` | Linux launcher icon |
| `canvasfox.js` | default prefs (override firefox.js) |

## Install scripts
`installer/windows.ps1` (`windows.cmd` double-click) and `installer/unix.sh` (`linux.sh`, `macos.command`). Args: `new [latest|esr]`, `existing [dir]`, `remove [dir]`; Windows uses `-Mode -Channel -FirefoxDir`; none = menu.
They download `main` as a zip and copy `src/` + `loader/` from it, so script and product update independently (`CANVASFOX_SOURCE` = a checkout instead, `CANVASFOX_ARCHIVE` = a local zip). Layout contract: `src/`, `loader/canvasfox.cfg`, `loader/autoconfig.js`, `installer/canvasfox.ico`.
`new`: Mozilla download, verified against `SHA256SUMS` (+ Authenticode on Windows), in `%LOCALAPPDATA%\Canvasfox`, `~/.local/share/canvasfox` or `~/Library/Application Support/Canvasfox`; profiles `Profile`, `Profile-esr`.
`existing`: refuses foreign autoconfig, Snap/Flatpak; records dirs in `applied.txt`.
Old name (`Canvasea`): folder and profiles are moved, files and shortcuts removed. Tab values and prefs are migrated by `bridge/persist.mjs` and the loader.

## Self update
At startup (setting `updates`), `bridge/update.mjs` reads `src/version.txt` on `main`; if newer than installed, extracts the `main` zip to `canvasfox.new` and writes the loader files. The loader swaps `canvasfox.new` in at next start. Unwritable app folder -> notice to rerun the installer.
Release = bump `src/version.txt` and push. No checksum or signature: trust is HTTPS + the GitHub account.

`installer/canvasfox.ico` is committed; regenerate after editing `SHAPES`: `node -e 'import("./tools/icon.mjs").then(m=>require("fs").writeFileSync("installer/canvasfox.ico",m.ico()))'`. Set as window icon by root `icon="main-window"`.
Linux and macOS: never run.

## Tools
`tools/browser.mjs`: copies an installed Firefox (`CANVASFOX_FIREFOX` or the default folder) to `.firefox/`, adds Canvasfox with `installer/`'s `existing` mode, launches it on a temp profile. `tools/marionette.mjs`: protocol client. Used by `tests/browser/`, `tools/run.mjs`, `tools/shots.mjs` (`tools/shots/pages/` demo pages to `docs/*.png`).

## Contracts
- `app = {win, model, tabs, panels, stage, camera, cards, groups, live, commands, render(), schedule(), layout(), defaultSize(), save(ids), setCamera(c), select(id), shoot(id)}`
- `quiet=true` around our own tab select/close so camera does not move.
- Camera: `screen = world * k + {x,y}`; k 0.1-1.5. Card rect `{x,y,w,h,z,uid,from,fit}` world px = page viewport. `fit` = follows window size until resized by hand.
- Page zoom: per tab (`browser.zoom.siteSpecific` false). Default `1 / app.rest` (last resting camera zoom: 80% -> 125%), so text reads at normal size. Head buttons set `card.zoom` (persisted); the % resets. PDF viewer left alone.
- HUD "Close all" closes unpinned tabs on the second click within 4 s.
- Settings live in `app.settings`; pref change applies to every window. Toolbar tucks (`.cv-tuck`) per `toolbar`.
- Default focus `FOCUS_K` 0.8 = `zoom` setting fallback; the % button toggles 1 (fit card = normal browser viewport). HUD tucks into a grip handle at k=1.
- `tabs` setting: `hide` (default; vertical tabs + hidden sidebar, window buttons in nav bar), `auto` (strip while browsing, root `cv-away` hides it zoomed out), `show`. `browsing` = k >= resting zoom of the selected card. A tab opened because another closed is always focused.
- Zoomed out (`.cv-far`), a card under `LABEL_PX` (420) wide shows `.cv-label`: large icon + title over its lower half; centred icon only under 90.
- Welcome pages are off via prefs; Mozilla's privacy notice and terms are left alone.
- Camera is not persisted: windows open on the selected tab at 0.8.
- Live: selected + nearest on screen, max `LIVE_LIMIT` (10), only if >= `LIVE_MIN_PX` wide. Others parked: panel hidden, docshell inactive, still shown.
- Below `INTERACT_K` (.45) pages ignore the pointer; shield over them: click flies in, drag moves.
- Wheel zoom-in crossing `SNAP_K` 0.55 flies to the page nearest the pointer at 100%; further zoom-in is ignored until the wheel rests 250 ms. Buttons and keys do not snap.
- Wheel over a live page scrolls it at any zoom; over empty canvas follows `wheel` setting; ctrl+wheel always zooms canvas. Far pages sit under a shield: first wheel sets `.cv-through` and resends the event; mouse move or 1.5s idle restores.
- Trail: `from` = parent `uid`, from `tab.openerTab`.
- Tab id: session-local int from `bridge/tabs.mjs`.
- Group membership = native `tab.group`. Frame derived from member rects, never stored.
- Persisted: tab value `canvasfox` = rect + zoom (ignored without `uid`).
- Notes: world rect like a card, drawn above pages in `.cv-notes`; strokes are vectors in paper px, repainted per zoom step. Deleting a non-empty note takes two clicks. A damaged notes file is renamed, never overwritten.
- Brush rules: width picks a brush (leaves text); ink while typing colours the note's text; marker and eraser keep their own ink/size; new note starts in text; drawing on the canvas leaves text. Default ink turns light on dark paper and dark canvas. Brush persists in pref `canvasfox.brush`. The tool bar never takes focus.
- `render()` is idempotent reconcile: any change calls `schedule()`.

## Test gotchas
- Headless screenshots ignore page zoom (pages paint at 80% of their card); `tools/shots.mjs` sets `canvasfox.zoom` 100. A real window paints correctly.
- Chrome scripts need `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1` (set by `tools/browser.mjs`).
- Content is reached only through the chrome side: test pages report `scrollY` in `document.title`.
- A card with `fit` is resized with the window; set `fit: false` when a test sets its size.
- `#` in a `data:` URL truncates the page: `encodeURIComponent` it.
- Firefox stops painting covered windows: disable `widget.windows.window_occlusion_tracking.enabled` before window captures.

## Not done
- Parked pages never visited show icon only.
- Mozilla privacy notice tab on first launch.
- 30 live pages stutter (median 125 ms frames while zooming), hence `LIVE_LIMIT`.
- Not tried by hand: right-click menus at k<1 (opened within 2px in prototype), video fullscreen.

## Decisions
- The canvas is the browser: real pages as cards, no open/close mode, no thumbnails for near pages. Snapshot-card design rejected by director.
- Director: tab bar hidden by default; `auto`/`show` keep it.
- Fork build removed (2026-12-30): tests run on official Firefox, what users get.
