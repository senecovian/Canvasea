# ARCH

## Product
Official Firefox (latest; ESR does not work, director) + autoconfig loader + `src/`, installed by the scripts in `installer/`. No fork, no releases; updates come from `main` (Stable) or `nightly`.

## Boot
`loader/autoconfig.js` -> `loader/canvasfox.cfg`: registers the chrome manifest, applies `canvasfox.js` as default prefs, on `browser-window-before-show` runs `Canvasfox.prime` (stylesheet, look and `cv-opening`, which hides the tab area behind the canvas background until the canvas is built), then `Canvasfox.init`. Init throws -> tabs restored, notice shown. Profile pref `canvasfox.disabled` -> tabs restored.
Module URL `chrome://canvasfox/content/` = `src/`. Firefox internals hooked at runtime by `bridge/hook.mjs`.
Canvas is always on. Layers inside `#tabbrowser-tabbox`: `#canvasfox` (z0: grid, groups, links, frames), `#tabbrowser-tabpanels` (z1: real pages, CSS-transformed; at rest not scaled, see Flat pages), `#canvasfox-top` (z2: titles, notes, panels, HUD).

## Map (paths relative to src/)
| file | owns |
|---|---|
| `Canvasfox.sys.mjs` | entry |
| `app.mjs` | wires one per-window `app` |
| `control/render.mjs` | reconcile tabs to cards, layout (live vs parked) |
| `control/camera.mjs` | focus (page zoom / 100%; stays at 100% when already there), overview (never closer than page zoom; a lone page is shown as `focus` shows it), home (startup overview, redone once session restore ends and on resize), leave (back to the zoomed-out view the page was entered from, else overview), toggle, zoom with snap |
| `control/commands.mjs` `control/edit.mjs` | every user command (HUD `data-cmd`, `core/keys.mjs` ids and the menu name these); edit: delete, duplicate, paste, copy, page size |
| `css/dots.svg` `css/lines.svg` | grid tiles of 8x8 cells (`GRID_CELLS` in `view/stage.mjs`), coloured by `--cv-grid` |
| `control/stacks.mjs` `css/stack.css` `css/newtab.svg` | tabs inside pages (`pageTabs`, on by default; the canvas tests run with it off): `model.cards` holds the front tab of each card, `model.under` the hidden ones (same `stack`, same rect); the selected tab comes to the front; closing it selects the next tab of the same card (`stacks.stay`; for Ctrl+W and Firefox's other ways to close, `tabs.onLeave` answers `gBrowser._findTabToBlurTo`), so the camera stays; `app.save` copies the front rect to the hidden ones. The header's × closes every tab of the card. Tabs that do not fit scroll with the wheel over the strip, and `.cv-all` (shown on overflow) lists them (`menu.tabs`). Off: hidden tabs get their own cards. `history` records which tabs share a card (`shape`, `reshape`), so Undo splits or joins again. Arrows of a hidden tab are drawn from its card's front |
| `control/items.mjs` | pages, notes and strokes as one list: rects, moving, saving, refit |
| `control/history.mjs` | canvas undo/redo: `run(fn)` or `end = track()` |
| `control/find.mjs` `view/find.mjs` `core/search.mjs` | find panel |
| `control/menu.mjs` `view/menu.mjs` | right-click menus; `⋯` and page list, second click on the button closes |
| `control/sync.mjs` | tab events, page focus/click to selection, window-resize refit, setting changes |
| `control/hints.mjs` | first-run hints, progress in pref `canvasfox_hint` |
| `core/geometry.mjs` | camera math, rects |
| `core/tidy.mjs` | `tidy(items, aspect, way)`; `WAYS` is the list of layouts, shown by a right-click on the Tidy button, `Tidy as` in the canvas menu and ⋯ when the button is hidden. A plain click and `T` always make the grid. Groups stay whole in every layout; `links` follows `from`, `sites` the host |
| `core/layout.mjs` | `CARD` sizes, free slot, group rect, drop target, refit |
| `core/view.mjs` | projection, live set, focus camera, link path |
| `core/spring.mjs` | critically damped animation |
| `core/wrap.mjs` `bridge/cursor.mjs` | a pan reaching the canvas edge moves the real cursor to the opposite side and keeps going; edge push speed |
| `input/loop.mjs` | warps the cursor for a looping pan and repeats a warp that was not seen |
| `input/through.mjs` | replays a plain click on a zoomed-out page into it |
| `input/autopan.mjs` | pans the camera while a moved or resized item, or the selection box, is held at an edge |
| `core/model.mjs` | cards, camera, selection |
| `core/settings.mjs` | setting keys, options, defaults |
| `core/hints.mjs` | hint texts and order |
| `bridge/tabs.mjs` | gBrowser tabs + native tab groups |
| `bridge/panels.mjs` | show/park a tab panel on the canvas, docshell activation |
| `bridge/hook.mjs` | `gBrowser.canvasBrowsers`: keeps canvas pages rendering, pauses them while the window is hidden or covered but keeps what they drew (`preserveLayers`, else they flicker on return), drops closed ones |
| `bridge/zoom.mjs` | `FullZoom.enlarge/reduce/reset` (Ctrl and + - 0, app menu, address bar) go to `commands.pageZoom`; PDFs and reader view keep Firefox's own |
| `bridge/persist.mjs` | SessionStore tab values |
| `bridge/source.mjs` `bridge/SourceChild.sys.mjs` `bridge/SourceParent.sys.mjs` `core/sources.mjs` | window actor: text of the link that opened a tab (card `via`, arrow label), page a copied or dragged selection came from (note `source`) |
| `control/ghosts.mjs` `view/ghost.mjs` `core/ghost.mjs` `css/ghost.css` | ghost of a closed page: outline, Restore prompt, countdown, poof |
| `css/why.css` | the `why` label on a page header and zoomed-out label |
| `bridge/settings.mjs` | `canvasfox.*` prefs: load, save, watch |
| `bridge/snapshot.mjs` | `drawSnapshot` still for parked pages |
| `bridge/tabbar.mjs` | hide the tab strip via locked default values of the vertical-tabs prefs, set by the loader before the first window; undo. Nothing is saved in the profile, so removing Canvasfox brings the tabs back and the user's own values return |
| `bridge/update.mjs` `core/version.mjs` `version.txt` | self update from the channel's branch |
| `control/news.mjs` `view/news.mjs` `core/changelog.mjs` `css/news.css` | update popup and What's new, from `CHANGELOG.md` on the channel's branch |
| `core/release.mjs` | public release key, signature and hash check |
| `bridge/brand.sys.mjs` `core/brand.mjs` | Canvasfox name inside the browser: registers the override manifest and rewritten brand `.ftl` files |
| `bridge/shortcut.mjs` | Windows, own copy only: gives the Start menu and desktop shortcuts the running app's taskbar id (`defaultGroupId`, made from the install path), so a pin gets the Canvasfox icon and profile. The installer cannot know the id, so this runs at startup, again only after the shortcut changed (pref `canvasfox_shortcut`) |
| `brand/brand.manifest` `brand/brand.properties` `brand/wordmark.svg` | `chrome://branding` logo, wordmark and string overrides |
| `core/notes.mjs` `core/strokes.mjs` | note model and its ink undo; stroke points, bounds, hit test |
| `core/boards.mjs` `bridge/boards.mjs` | one board (notes + canvas strokes) per window: file, backups, pictures |
| `bridge/notes.mjs` `bridge/clipboard.mjs` | brush pref, PNG export; copy, paste, drop reading, show file |
| `control/notes.mjs` `control/ink.mjs` `input/notes.mjs` | notes on screen, create, activate; the stroke being drawn; typing and drawing input |
| `core/snap.mjs` `core/export.mjs` | lining up while dragging; Markdown |
| `core/keys.mjs` | every shortcut, custom keys, `everywhere` |
| `core/neat.mjs` `core/smooth.mjs` | Perfect strokes: shape recognition for a finished pen or marker stroke; smoothing that keeps corners, for the rest |
| `core/brush.mjs` `control/paint.mjs` `css/paintbar.css` | tool, ink and size per brush family, draw mode, tool bar state and shortcuts |
| `view/note.mjs` `view/paint.mjs` `view/paintbar.mjs` `view/icons.mjs` `css/note.css` | note, stroke painting and PNG export, tool bar, icons |
| `view/sheet.mjs` `input/sheet.mjs` `css/sheet.css` | draw mode on empty canvas: world-space strokes behind pages, kept as `sheet` in the notes file |
| `bridge/import.mjs` | Firefox's import wizard |
| `view/stage.mjs` | overlay root, world layers, camera to DOM, marquee |
| `view/card.mjs` | still, label, title, back/forward/reload, shield, resize handle per tab |
| `view/group.mjs` `view/links.mjs` `css/links.css` | group frame and rename; parent-child arrows: a click on the line or label flies to the other end (back to the parent when on the child), hover names it; label only while the target's title is out of sight |
| `core/toolbar.mjs` | toolbar buttons, pieces, hidden list, bar height and the room it needs at the top |
| `view/hud.mjs` `view/settings.mjs` `view/hints.mjs` | toolbar, settings panel (centered), hint box |
| `view/about.mjs` `css/about.css` | About popup (⋯ menu): version, author, links, licence |
| `view/help.mjs` `view/minimap.mjs` `view/toast.mjs` | shortcut list with rebinding, map, message with Undo |
| `bridge/styles.mjs` `view/look.mjs` | stylesheet loaded synchronously per window; theme, backdrop, grid and accent on `#tabbrowser-tabbox` |
| `view/dom.mjs` | `h`, `place`, `setText` |
| `input/pointer.mjs` `input/gestures.mjs` `input/tabdrag.mjs` | what was hit, click, dblclick, menu; pan, marquee, move, resize; a tab dragged out of a strip (`stacks.tear`) or a page dropped by its title on another page's header (`stacks.join`, needs `pageTabs`). In draw mode right-drag pans and only Shift+right-click (or the menu key) opens the menu |
| `input/wheel.mjs` | pan, alt = sideways, ctrl/pinch zoom, wheel hand-over to far pages |
| `input/hold.mjs` | setting `holdZoom` (off): the wheel held down and turned zooms like ctrl+wheel. A middle press on a page is kept from it (no autoscroll) and replayed as a click on release if the wheel was not turned |
| `input/keys.mjs` `input/popups.mjs` `input/drop.mjs` | shortcuts; settings, help and find panels; files, links and text dropped in |
| `css/index.css` `css/tokens.css` | imports; colors, shadows, font, light/dark |
| `css/chrome.css` | hide tab strip when zoomed out, overlay, marquee |
| `css/look.css` `css/popups.css` | backgrounds, grid, guides, map, toast; help and find |
| `css/card.css` `css/label.css` `css/group.css` `css/hud.css` `css/tuck.css` (grip and top position) `css/settings.css` `css/nav.css` (back, forward, reload on page headers; setting `pageButtons`) `css/fields.css` `css/hints.css` | components |
| `icon.svg` | the logo: source of the Windows icon, Linux launcher icon, README |
| `canvasfox.js` | default prefs (override firefox.js) |

## Install scripts
`installer/windows.ps1` (`windows.cmd` double-click) and `installer/unix.sh` (`linux.sh`, `macos.command`). Args: `new`, `existing [dir]`, `remove [dir]`, `update` (everything found), `check`; Windows uses `-Mode -FirefoxDir` (`-Channel` accepted and ignored: released setup exes pass it); none = menu. An existing install (separate copy, `applied.txt`, found Firefox, old Canvasea) is shown with installed and newest version, update first. A Nightly newer than Stable counts as up to date; for the window it is also sent as `@newest`.
They download `main` as a zip, check its signature and copy `src/` + `loader/` from it, so script and product update independently (`CANVASFOX_SOURCE` = a checkout instead, `CANVASFOX_ARCHIVE` = a local zip). Layout contract: `src/`, `loader/canvasfox.cfg`, `loader/autoconfig.js`, `installer/canvasfox.ico`.
`new`: Mozilla download, verified against `SHA256SUMS` (+ Authenticode on Windows), in `%LOCALAPPDATA%\Canvasfox`, `~/.local/share/canvasfox` or `~/Library/Application Support/Canvasfox`; profile `Profile`. An old ESR copy shows as `<version> on ESR` (so it offers Update), gets latest Firefox and its `Profile-esr` renamed to `Profile`.
`existing`: refuses foreign autoconfig, Snap/Flatpak; records dirs in `applied.txt`.
Old name (`Canvasea`): folder and profiles are moved, files and shortcuts removed. Tab values and prefs are migrated by `bridge/persist.mjs` and the loader.

`installer/CanvasfoxSetup.exe` (`installer/setup/`: `Setup.cs`, `window.xaml`, `app.manifest`; built by `node tools/setup.mjs`, committed, a unit test catches a stale build) downloads `main` and runs its `windows.ps1 -Ui`, so installer logic lives only in the script and old exes keep working. Contract, one line each on stdout: `@newest|v`, `@copy|v|channel`, `@added|v|dir`, `@firefox|dir`, `@open|exe|profile`, `@ask|question|option...` (answered by number on stdin), `@error|text`; any other line is progress text. Keep it backward compatible. It copies itself to the install folder for Windows Apps (`/remove`). The README button (download.svg in `docs/`) links the copy attached to release `v1.0.1`: when the exe changes, attach it to a new release and update both links.

## Self update
At startup (`news.start`, once per session, not with pref `canvasfox.offline`, which tests set): if the version is higher than pref `canvasfox_version`, What's new lists the `CHANGELOG.md` entries in between (no pref yet = nothing); setting `showNews` off only records the version. Setting `updateMode`: `ask` (default) only looks (`peekUpdate`) and asks in a popup (Update / Not now) at every start with a newer version, `off` does not look; Check for updates and a channel change always ask. Notes read in that popup set `canvasfox_version` once the download is ready, so What's new does not repeat them. With `auto`, `bridge/update.mjs` reads `src/version.txt` on the branch of setting `channel` (`core/version.mjs`: `stable` = `main`, `nightly` = `nightly`); if newer than installed, extracts that branch's zip to `canvasfox.download`, then moves the two loader files into place and renames the rest to `canvasfox.new` (in this order: an interrupted update is simply done again at the next check). The loader swaps `canvasfox.new` in at next start. Unwritable app folder -> notice to rerun the installer. GitHub zips carry no file permissions, so `reader.extract` yields read-only files: everything is made writable after extracting and before overwriting or removing. Copies that updated once with 1.0.3 or older are stuck until setup runs once. `checkUpdate` is the same on demand (Settings, Find), answered in a toast.
Changing `channel` checks at once and replaces a staged build of the other channel. A manual check on Stable also takes `main` over an installed 4-part (nightly) version; the startup check never downgrades. Release = bump `src/version.txt` and push. Releases must be signed (below).

## Signed releases
Off for now (director): all four key slots are empty, so nothing is checked. Copies that still hold a key accept only a signed release, so the one that empties it must be signed (`sign.mjs` signs when the slot is empty). `node tools/sign.mjs key` refuses while the key file exists; to turn the check back on, restore the public key in the four files.
`node tools/sign.mjs key` (director, own terminal) makes an RSA-3072 key, stores it passphrase-encrypted (scrypt + AES-GCM) in `~/.canvasfox/release-key.json` (`CANVASFOX_KEY`), writes the public key into `core/release.mjs`, `unix.sh`, `windows.ps1`, `Setup.cs` and rebuilds the exe. `node tools/sign.mjs` asks the passphrase and writes `release.txt` (`version X`, then `sha256  path` of every indexed file in `src/`, `loader/`, both setup scripts, the icon) and `release.sig` (PKCS1 v1.5 SHA-256, base64) at the root. It hashes git index blobs, which is what the branch zip serves. Passphrase input needs a TTY, so nothing can pipe it in.
Self update, setup scripts and the exe reject a download whose signature, hashes or file set differ; self update also requires the signed version to be the offered one and a 3-part one on Stable. An empty key (none made yet) skips the check; so does `CANVASFOX_SOURCE`. An old exe does not check. A lost key strands installed copies until they run a setup with the new key.

`installer/canvasfox.ico` is committed; after editing `src/icon.svg` run `node tools/icon.mjs` (draws it in the test Firefox). Only the installer copies it, self update does not. Set as window icon by root `icon="main-window"`.
Linux and macOS: never run.

## Tools
`tools/sign.mjs`: release key and signing. `tools/browser.mjs`: copies an installed Firefox (`CANVASFOX_FIREFOX` or the default folder) to `.firefox/`, adds Canvasfox with `installer/`'s `existing` mode, launches it on a temp profile. `tools/marionette.mjs`: protocol client. Used by `tests/browser/`, `tools/run.mjs`, `tools/shots.mjs` (live sites to `docs/*.webp`).

## Contracts
- `app = {win, model, tabs, panels, stage, camera, cards, groups, live, notes, ink, items, history, paint, find, menu, keymap, commands, render(), schedule(), layout(), defaultSize(), save(ids), setCamera(c), select(id), shoot(id)}`
- `quiet=true` around our own tab select/close so camera does not move.
- Camera: `screen = world * k + {x,y}`; k 0.1-1.5. Card rect `{x,y,w,h,z,uid,from,fit}` world px = page viewport. `fit` = follows window size until resized by hand.
- A separate copy must add nothing that looks like Firefox: `canvasfox.js` presets the once-only prefs for the private browsing shortcut, per-user `Firefox.lnk` and launch on login. Firefox still writes `Firefox.lnk` while `private_browsing.exe` exists, so setup (and the test copy) delete it; `Remove-Strays` removes ones already made.
- Page zoom: per tab (`browser.zoom.siteSpecific` false). Default `1 / app.rest` (resting camera zoom: 85% -> 118%; `core/view.restZoom`: 100% after resting at full size, back to the setting once the canvas is below it), so text reads at normal size. Head buttons, Firefox's zoom shortcuts and Ctrl+Shift+wheel (page under the pointer, else the current one) set `card.zoom` (persisted); the % and Ctrl+0 reset. PDF viewer left alone.
- HUD bin (`closeTabs`, left of ⋯, which is the rightmost button) closes every unpinned tab. With setting `askClose` (on) and two or more of them it asks for a second click within 4 s; hidden into the ⋯ menu it asks through a submenu.
- Tabs Firefox has not loaded yet (`pending`): ⋯ menu Load all pages (`tabs.loadAll`, one every 150 ms); setting `loadAll` (off) does it after a restore.
- Buttons react to the primary button only: chrome documents also fire `click` for right and middle (`view/stage.mjs` stops those).
- ⋯ menu: About and Customize toolbar on top, hidden buttons, Load all pages, Clear at the bottom, nearest the pointer (director: it opens upwards).
- Toolbar: `BUTTONS` in `core/toolbar.mjs` is the only list (pieces create, pages, view, selection, more; pages has the switcher, only with two or more pages, in tab order, its middle button opens the list, then Overview and Tidy). Setting `toolbarHidden` (comma list, zoom and pages count as one each) moves buttons to the ⋯ menu (`menu.more`); Settings and ⋯ stay. ⋯ and the canvas menu also have Clear notes and drawings (`edit.clearNotes`): only what crosses the view, or everything; one undo step. `hud.fit` drops labels, then wraps, when the bar is wider than the canvas. At the top (`toolbarPlace`, host `cv-bar`), `camera.clear` shifts focus and overview down by `headroom` so page titles stay visible.
- Settings live in `app.settings`; pref change applies to every window. Toolbar tucks (`.cv-tuck`) per `toolbar`.
- Default focus `FOCUS_K` 0.85 = `zoom` setting fallback; the % button toggles 1 (fit card = normal browser viewport). HUD tucks into a grip (`.cv-grip`) at k=1.
- `tabs` setting: `hide` (default; vertical tabs + hidden sidebar, window buttons in nav bar), `auto` (strip while browsing, root `cv-away` hides it zoomed out), `show`. `browsing` = k >= resting zoom of the selected card. A tab opened because another closed is always focused.
- Zoomed out (`.cv-far`), a card under `LABEL_PX` (420) wide shows `.cv-label`: large icon + title over its lower half; centred icon only under 90.
- Welcome pages are off via prefs; Mozilla's privacy notice and terms are left alone.
- Camera is not persisted: windows open on the overview, never closer than page zoom.
- Live: selected + nearest on screen, max `LIVE_LIMIT` (10), only if >= `LIVE_MIN_PX` wide. Others parked: panel hidden, docshell inactive, still shown.
- Below `INTERACT_K` (.45) pages ignore the pointer; shield over them: click flies in, drag moves. Setting `farClick` (on): a plain click on a live page at least `LABEL_PX` wide, so without the big label (`.cv-shield.cv-live`), is replayed into the page (`input/through`) and the camera stays still. Drags, modified clicks and the context menu stay with the canvas. Smaller pages fly in.
- Wheel zoom-in crossing `SNAP_K` 0.55 with the pointer on a page or its title flies to it at 100% (over empty canvas it zooms freely); further zoom-in is ignored until the wheel rests 250 ms. Buttons and keys do not snap.
- Reset settings leaves `updateMode` and `channel` as the user set them, and runs only on a second click within 4 s.
- Settings panel builds itself from `SETTINGS`: a boolean is a switch, `when(settings)` hides a row that does not apply, `note` is a hint beside it. Groups and their columns are in `view/settings.mjs`. `channel` always shows: Check for updates uses it with auto update off too.
- Map (`minimap`): only when zoomed out and something is off screen. Stacks above cards, which carry their own z-index; so does the closed-page prompt (`.cv-prompts`), just below the map. Its scale is fixed while dragged (`map.hold`) and refits on release; grabbing the view box keeps the grip, a press elsewhere centres there.
- Firefox's own pages (Settings, add-ons, tab dialogs) run in-process: their events reach our listeners with targets and coordinates of their own document. Read them through `panels.locate`.
- Flat pages: `panels.show` sizes the panel for the resting zoom (`app.rest`) and sets `fullZoom` to page zoom times that, so at rest there is no `scale()`, which leaves dark seams. Away from rest only `scale()` changes: a page is never laid out again while the camera moves. Read the page zoom with `panels.zoomOf`, not `browser.fullZoom`. PDFs stay scaled.
- Motion: from the third camera change in a row until `STILL_MS` after the last (never while a mouse button is still held, so a paused drag stays light), or until a flight lands (`app.land`), `app.moving` is on (host `cv-moving`): the live set is frozen (the current page still joins), snapshots wait, soft shadows are off. Pointer and wheel go through `camera.move`, one layout per frame; `app.relayout` does the same for drags. Drawing, not our code, is the cost: blurred shadows, `backdrop-filter` and repeated gradients over moving pages took most of a frame. Keep them out; outlines are `outline`, not `box-shadow`.
- Caret: `canvasfox.js` sets `ui.caretWidth` 2, because a 1 px caret vanishes on a page scaled below 100% (Mozilla bug 868570).
- Wheel over a live page scrolls it at any zoom; over empty canvas follows `wheel` setting; ctrl+wheel always zooms canvas; alt+wheel always moves it sideways (the Alt release is swallowed so the menu bar stays shut). Far pages sit under a shield: first wheel sets `.cv-through` and resends the event; mouse move or 1.5s idle restores. A pan keeps panning over pages until a 400ms pause or pointer move.
- Trail: `from` = parent `uid`, from `tab.openerTab`. A link dragged from a page onto the canvas (`sources.drag`, matched by address in `sources.dropped`) opens as its own page there with that page as opener, also with `pageTabs` on. Dropped on a page's header it becomes a tab there (`app.joining`; setting `dropLinks`, `tab`). Links opened in a new tab (middle-click, Ctrl+click, link menu, `target`) get their own page unless setting `linkTabs` (`page`, director) is `tab`.
- Pages never overlap (`core/layout.settle`, `items.separate`, gap `ROOM`): applied when a card is spawned or restored, a drag ends (the dropped pages stay, `items.makeRoom` pushes the others outward just enough, with the notes on them), a page is resized (neighbours move) and on window refit; arrow-key nudges are free. Titles, labels and arrow tags under a higher page are hidden. Notes may sit on pages.
- `why` (card field, 140 chars, `commands.why`, key `W`, shown as "Note…"): the user's note on a page; saved with the tab, searched by Find, added to Markdown.
- A reopened tab is placed twice (a free spot, then its saved rect on `SSTabRestoring`): `sync` re-aims a view that followed it. Restore on a ghost is such a reopen, so it always lands on the page.
- Ghost (setting `ghost`, any whole seconds, default 1, 0 = off; a `count` setting is a number field, not a segment): on `TabClose` (not a window move, not a blank page) the card's place keeps a dashed outline, dashed arrows and a prompt until it expires; hover pauses. Restore finds the SessionStore closed tab by card `uid`, so the page returns to its place. Off-screen ghosts: only the newest prompt, held at the screen edge. Ghost rects count as occupied. The canvas tests run with it off.
- Ctrl/Cmd+click on a page flies to the tab it opens (director). Middle-click and the context menu stay in the background unless setting `followTabs` (off) is on: the pressed button is read in `control/sync.mjs`, not Firefox's `loadInBackground`.
- Mouse pans loop at the canvas edge. Moves, corner resizes and the selection box pan the camera instead (only toward the edge the pointer is heading to), so the item stays in view. Drawing does neither. A move keeps the moved items on screen (`core/wrap.keepIn`): they stop at the edge, header included, and pushing further pans under them (`leavePush`), the harder the faster. While panning, speed eases in and out, snapping is off, items and camera move in one layout per frame, and `app.steady` keeps the live set as it is, so pages do not flash. A drag ends where it is when the window is deactivated. Edge panning gets faster the longer it is held (`core/wrap.panBoost`, up to 3x after 0.9 s, 1.5x for moves). Settings `loop` and `edgePan` (both on) turn each off. A warp not seen within `RETRY_MS` is sent again. Drag moves are read from the window, so a drag whose first move leaves the canvas still starts. The offset counts only once the cursor is seen on the far side, so a platform that cannot move it (Wayland) drags as before.
- Header buttons (`data-nav`, `tabs.nav`) act on their page without selecting it or moving the camera (a header button of a page that is not current does not give keyboard focus back to the current page, which would fly to it); reload is stop while loading. Below 420 px forward goes, below 260 px (or a small far card) all three.
- Header button `.cv-out` runs `frame`: while browsing it is `leave`, zoomed out (`cv-away`) it shows as expand and focuses its page. `leave` (that button, and `toggle`) always zooms out clearly (`core/view.further`, to 80% of the zoom or less): to the last zoomed-out view the camera rested on for `REST_MS` or a page was opened from, if the current page existed then and its centre is in it (`core/view.holds`); else the overview; else (a lone page, where that is no further out) that page at 60% of the resting zoom. Views passed through while wheeling in are not kept, nor is an overview: leaving then fits everything afresh. `toggle` zoomed out goes into the current page.
- Tab id: session-local int from `bridge/tabs.mjs`.
- Group membership = native `tab.group`. Frame derived from member rects, never stored.
- Persisted: tab value `canvasfox` = rect + zoom (ignored without `uid`).
- Selection holds pages (int ids), notes and strokes (string ids). Everything that moves, creates or deletes notes, strokes or rects goes through `history`; a note's own ink has its own undo. Window refit clears history.
- Deleting is one step. The Undo toast shows only with setting `undoBar` (off by default, director: it got in the way); `reopenTab` brings back the last closed tab. Tabs come back through SessionStore, which lists a closed tab a moment late, so Undo retries.
- Notes: world rect like a card, drawn above pages in `.cv-notes`; strokes are vectors in paper px. `clear` paper = text on the canvas, removed when left empty. `image` = file name in profile folder `canvasfox-images/` (a blob URL in private windows); unused files go at the next start.
- Boards: `canvasfox-notes.json` v2 `{boards}`; window value `canvasfox-board` picks one, the first window falls back to the latest. Private windows never write. Saves are debounced, serialized, with `.bak`; a damaged file is renamed, never overwritten. Notes and drawings of closed windows return through Find (`edit.bringLost`), never in a private window; this clears the undo history, because an undo would delete them for good.
- Strokes are cached per `points` array: replace a stroke to change it, never edit points in place after it is committed.
- Shortcuts follow the typed letter; on a non-Latin alphabet they follow the key position (`core/keys.latin`).
- Only shortcuts marked `everywhere` work while a web page has focus. Custom keys: pref `canvasfox_keys`.
- Brush rules: width picks a brush (leaves text); ink while typing colours the note's text; pen, marker, eraser and text keep their own ink; new notes reuse the last paper; on the canvas the eraser removes whole strokes and text makes a `clear` note. Default ink turns light on dark paper and dark canvas. Clear empties a note, but on the canvas it removes only the strokes in view (`splitByView`). `brush.neat` (Perfect strokes, off by default) cleans each stroke when it ends, before it is stored, so one undo removes it. Brush persists in pref `canvasfox_brush`. Tool bar rows: tools and history; ink, width and Perfect strokes; the note's own paper and actions (notes only). The tool bar never takes focus.
- `render()` is idempotent reconcile: any change calls `schedule()`.

- Theme (director): `stage.setLook` sets `cv-dark` on the tabbox from the `theme` setting (`auto` = system). Style dark mode with `#tabbrowser-tabbox[cv-dark]`, never `@media (prefers-color-scheme)`; canvas code asks `stage.dark()`.
- Background `theme`: the picture of the installed Firefox theme (`--lwt-header-image`, `--lwt-additional-images` on the root, set by Firefox), over `#tabbrowser-tabbox` under a 40% tint (setting `picture`: `fill` covers it and blurs, as theme pictures are about 120 px high; `repeat` tiles at the picture's own size) and above the System background, which shows when the theme has no picture. It lies under `#canvasfox`, so panning moves only the grid. Its animation keeps running while the camera moves (director), although an animated SVG doubles the frame time there.
- Name and logo (director): only in Canvasfox's own copy (`ownCopy` path, pref `canvasfox.brand` forces), applied by the loader before any window. Firefox files stay unchanged. The brand `.ftl` originals are read at runtime and rewritten, so new terms survive; the mock L10n source must use metasource `app` or packaged strings win. It also turns `asrouter.useRemoteL10n` off: Firefox's extra `cfr` source next to ours makes async formatting return null (blank buttons in the app menu). Vendor stays Mozilla, the trademark line stays. `firefox.exe`, Task Manager and notification names are still Firefox.

## Test gotchas
- Headless screenshots ignore page zoom (pages paint at 85% of their card); `tools/shots.mjs` sets `canvasfox.zoom` 100. A real window paints correctly.
- Chrome scripts need `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1` (set by `tools/browser.mjs`).
- Content is reached only through the chrome side: test pages report `scrollY` in `document.title`.
- A card with `fit` is resized with the window; set `fit: false` when a test sets its size.
- `#` in a `data:` URL truncates the page: `encodeURIComponent` it.
- Firefox stops painting covered windows: disable `widget.windows.window_occlusion_tracking.enabled` before window captures.

## Not done
- Parked pages never visited show icon only.
- Mozilla privacy notice tab on first launch.
- 30 live pages stutter (median 125 ms frames while zooming), hence `LIVE_LIMIT`.
- Zooming over many heavy pages is slower than panning: Firefox draws every live page again at each scale (software drawing, 7 heavy pages: 69 ms a frame, 7 ms with the pages hidden; panning 14 to 21 ms). Only pictures of pages during the zoom would avoid it, see Decisions.
- Not tried by hand: pen tablets, video fullscreen, Alt+wheel with a visible menu bar.

## Decisions
- The canvas is the browser: real pages as cards, no open/close mode, no thumbnails for near pages. Snapshot-card design rejected by director.
- Director: tab bar hidden by default; `auto`/`show` keep it.
- Fork build removed (2026-12-30): tests run on official Firefox, what users get.
