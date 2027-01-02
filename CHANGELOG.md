# Changelog

## 1.4.40.1

### Added

- Setting **Show what's new after updates** (Settings > Updates). Turn it off to skip the list of changes after an update.

## 1.4.40

### Changed

- Canvasfox is now released under the GNU General Public License v3.0.

## 1.4.39

### Added

- A page you have zoomed out from has an expand button that flies back into it, where the shrink button sits.

## 1.4.38

### Changed

- The button for a new tab in a page is now a tab icon, set apart from the zoom buttons by a line.

## 1.4.37

### Fixed

- Pausing in the middle of a drag no longer redraws shadows and pages; they return when you let go.

### Changed

- The **×** at the right of a page with several tabs closes all of them. **Undo** brings them back.

### Added

- When a page has more tabs than fit, scroll over them with the wheel, or open the list button beside them.

## 1.4.36

### Fixed

- The **+** button is hidden on pages that are zoomed far out.

## 1.4.35

### Changed

- **About Canvasfox** shows a plain copyright line for Senecovian.

## 1.4.34

### Added

- **About Canvasfox** in the **⋯** menu.
- **Load all pages** in the **⋯** menu loads every page not loaded yet, such as after a restart. A new setting under Pages, **Load all pages at startup**, does it every time. It is off by default.

### Fixed

- Right-clicking **Tidy** no longer tidies. It only opens the list of layouts.
- Right-clicking or middle-clicking other canvas buttons no longer presses them.

## 1.4.33

### Added

- Drop a link on a page's title bar to add it there as a tab.
- Two settings under Pages: **Links opened in a new tab** and **Links dropped on a page's title**. Each can make a page of its own or a tab in the page.

### Changed

- Links opened in a new tab, such as with a middle-click, now get their own page with an arrow again.

## 1.4.32

### Added

- Drag a tab out of a page onto the canvas to make it its own page, with an arrow from the old one.
- Drop a page by its title on another page's title to add it there as a tab. **Undo** reverts both.

### Changed

- **Tidy** is now next to **See everything** in the toolbar.

### Fixed

- Arrows no longer disappear when you switch to another tab in the page they start from.
- Pages no longer flicker when you come back to Canvasfox from another program.

## 1.4.31

### Added

- Drag a link out of a page onto the canvas to open it there as its own page, with an arrow from the page it came from.

### Fixed

- The prompt to restore a closed page no longer shows through under page titles.

## 1.4.30

### Changed

- **More** is now the last toolbar button, with the bin to its left. In its menu, **Customize toolbar** is at the top and **Clear notes and drawings** at the bottom, closest to the pointer.
- The **Keyboard shortcuts** button shows in the toolbar by default.
- **Ctrl+W** closes the tabs inside a page one by one and stays in that page. With one tab left, it closes the page.

### Fixed

- The **+** now sits right after the last tab inside a page, however long the titles are.
- With many tabs in one page, the current tab is always in view.

## 1.4.29

### Changed

- **Tabs inside pages** is now on by default. You can turn it off under Pages.
- The page header looks the same with several tabs as with one: **+**, zoom, note and address follow the tabs.

## 1.4.28

### Added

- Tabs inside pages have an **×** to close them. Closing the current one shows the next tab in the same page.

## 1.4.27

### Added

- **More ways to tidy**: right-click **Tidy** for a grid, close tiles, a line, pages after the one they came from, or a column for each site. Also under **Tidy as** in the canvas menu.
- **Tabs inside pages**: a new setting under Pages, off by default. Links that open a new tab stay in the same page, and **+** adds a tab to it. Turning it off gives every tab its own page again.

### Fixed

- Letters such as g and y are no longer cut off at the bottom in page titles and addresses.
- Moving around the canvas is much smoother with many pages open or a video playing. Pages no longer switch on and off while you move; they wake up when you stop.
- Zooming in and out no longer makes pages lay themselves out again.

## 1.4.26

### Fixed

- Thin dark lines no longer show across pages at the page zoom. Text there is also sharper.

## 1.4.25

### Fixed

- Tabs no longer show through or cover the map in the corner.

## 1.4.24

### Fixed

- The blinking text cursor no longer disappears at the default zoom. It is slightly thicker now.

## 1.4.23

### Changed

- Canvasfox now asks before updating by default. **Auto update** in Settings has three choices: **Ask**, **On** and **Off**. Choose **On** again if you want updates to install on their own.

## 1.4.22

### Changed

- The signature check on updates and setup is off for now.

## 1.4.21

### Fixed

- If you read the changes before updating, they no longer pop up again after the restart.

## 1.4.20

### Added

- A popup shows what is new. With **Auto update** off it asks before updating; with it on, it appears after the update.

### Changed

- **Auto update** off now still looks for a new version at startup, and asks you.

### Fixed

- Back, forward and reload on a page that is not current no longer jump the view to the current page.

## 1.4.19

### Changed

- **Hold wheel and scroll to zoom** is now off by default. If you turned it on or off yourself, your choice stays.

## 1.4.18

### Added

- **Signed releases**: every release is signed with a key that is not kept on GitHub. Updates and setup refuse a download that does not match it.

## 1.4.17

### Added

- **Perfect strokes** in the drawing tools: draw roughly, and lines, arrows, circles, boxes and triangles turn clean when you lift the pen. Anything else turns smooth. Press `S` or the wand button. Off by default.

### Changed

- **Clear** on the canvas removes only the drawings in view, not the whole board.
- The drawing tools are grouped: tools with undo and clear on top, colours with widths below, and a note's paper, text size, save and delete on their own row.
- The width dots are easy to see in the dark theme.

## 1.4.16

### Fixed

- **Toolbar buttons** in Settings has more room above it.
- **Keep closed pages for** is now called **Restore closed pages within**.

## 1.4.15

### Added

- The picture of your Firefox theme can be the canvas background, animated ones too. Settings: **Background**, Theme.
- **Theme picture** in Settings: Fill shows one large picture, Repeat keeps it sharp at its own size.
- **Go to links opened in new tabs** in Settings: middle-click and Open Link in New Tab take you to the new page. Off by default.
- A bin at the right end of the toolbar closes all tabs. Pinned tabs stay. With two or more it asks first; turn that off with **Ask before closing all tabs** in Settings. It replaces **Close all**.

### Changed

- **Settings** are in new groups, with switches for on and off and clearer names. **Reset settings** asks for a second click.

### Fixed

- Pinning Canvasfox to the Windows taskbar keeps its own icon and profile. If you pinned it before, unpin it and pin it again.

## 1.4.14

### Added

- Hold the mouse wheel down and scroll to zoom the canvas, like `Ctrl`+wheel. A middle-click on a link opens it when you let go, and Firefox's middle-button autoscroll is off. Settings: **Hold wheel and scroll to zoom**.

### Fixed

- Zooming while you drag the canvas no longer jumps back.

## 1.4.13

### Fixed

- Notes from closed windows can no longer be lost by bringing them back in a private window or by pressing Undo afterwards. Drawings come back too.
- Removing Canvasfox from your own Firefox brings its tab bar back. Your own vertical tabs settings return when you show the tab bar.
- Keyboard shortcuts work with Greek, Cyrillic and other non-Latin keyboards.
- A note's source opens when it is a file on your computer.
- Setup no longer offers the older Stable version as an update to Nightly.
- An update that is interrupted cannot leave Canvasfox half updated.

## 1.4.12

### Fixed

- **Back to the canvas** always zooms out: with a single page open too, and after zooming in with the wheel it returns to where you started, not to a point halfway.

## 1.4.11

### Added

- Back, forward and reload (stop while loading) on every page header. Settings: **Page buttons**.
- Settings to turn off **Loop cursor when panning** and **Pan at edges when dragging**.
- A header button steps out of a page to the view you came from. `Ctrl+Shift+Space` does the same.

### Changed

- Clicking a zoomed-out page now goes into the page and the view stays where it is, until the page is small enough to show its big label; then a click flies to it. Settings: **Click pages when zoomed out**.
- A page you drop stays where you drop it, and the pages under it move aside.
- **Tidy** floats on its own in the toolbar, apart from Settings.
- Moving or resizing something at the edge of the canvas now pans the view, so it stays in sight. A page or note you move stops at the edge of the screen; keep pushing and the canvas pans under it. The selection box does the same. The longer you hold, the faster it goes. Panning still loops the cursor.

### Fixed

- Pages return to their compensated zoom after you zoom the canvas to 100% and out again.
- Dragging past an edge no longer sticks.
- Dragging on the map no longer jumps when the view gets near a page.

## 1.4.10

### Added

- Dragging past the edge of the canvas moves the cursor to the opposite side, so a pan, move or resize can continue.

### Fixed

- Pages have square corners at 100% zoom.

## 1.4.9

### Added

- Click an arrow, or its label, to fly to the page at the other end; click again to come back. Hovering highlights it and names the target.
- While drawing, right-drag moves the canvas and `Shift`+right-click opens the menu. Both are in the `?` help.

### Changed

- An arrow shows the clicked link's text only when the target page's title is out of sight.

### Fixed

- Zooming in snaps to 100% only when the pointer is on a page or its title; over empty canvas it zooms freely.

## 1.4.8

### Changed

- The restore timer for closed pages defaults to 1 second (was 5). A timer you set yourself is kept.

## 1.4.6

### Fixed

- A second click on `⋯` or the page counter closes its menu.

## 1.4.5

### Added

- **Clear notes and drawings**, only what is in view or everywhere, in the `⋯` menu and the canvas menu. One undo step; pages stay.

### Changed

- Overview sits beside the page switcher.

## 1.4.4

### Added

- Page switcher on the toolbar: previous, next and a list of all pages (`Ctrl+PageUp` / `Ctrl+PageDown`).
- Zoom only the page with `Ctrl`+`Shift`+wheel, `Ctrl`+`+` / `-` and `Ctrl`+`0`. Range 30% to 500%, remembered per page.
- Toolbar settings: position (bottom or top), layout, labels, size and which buttons show. Hidden buttons move to `⋯`.

### Changed

- Toolbar split into three pieces with icons (create, view, more); a selection piece appears when needed.
- **Close all** and **Shortcuts** moved to `⋯`.
- Settings panel in two columns, centred.

## 1.4.3

### Changed

- Page zoom is 85% for startup, new tabs and overview (startup fitted the window and new tabs used 80%).
- Toolbar `−` and `+` stop at 85% and 100%.
- Double-clicking empty canvas always opens a full-size page.
- Changing a page's size keeps it centred.
- Grouping pages or recovering lost notes moves the view to them if off screen.

### Fixed

- No oversized unstyled logo while the browser starts.
- **Restore** always goes to the restored page instead of leaving the view on empty canvas.
- Toolbar buttons no longer keep the bar stuck open.
- Overview refits when the window is resized.
- Clicking the resize corner no longer stops a page following the window size.
- A failed update restores the previous version.

### Performance

- Background pages pause while the window is minimised.
- Closed pages are released from memory.
- Off-screen pages are skipped when drawing.

## 1.4.2

### Changed

- **Keyboard shortcuts** and **Reset settings** sit on the right of the settings panel.

## 1.4.1

### Changed

- Restore timer uses a `−` value `+` control that no longer overlaps.
- Settings open above their button.

## 1.4.0

### Added

- **Note…** on a page (`W`): why you opened it. Stays with the page, searchable with Find, included in Markdown.
- Closing a page leaves a dashed outline and arrows with a countdown and **Restore**, then it puffs away. Timer of any length, 0 turns it off (default 5 s).

### Fixed

- Pages no longer overlap: dropped or resized pages slide apart. Covered titles and arrow labels are hidden.

## 1.3.0

### Added

- Update channel setting: Stable (`main`) or Nightly (`nightly`).

## 1.2.0

### Added

- Arrows show the text of the link you clicked.
- Text copied or dragged from a page onto the canvas keeps a link back to it.

### Fixed

- A pan started on the canvas continues when a page slides under the pointer.
- Linux and macOS installers create the profile, refuse `sudo` and repair files owned by root ("Profile Missing" error).

## 1.1.0

### Changed

- New default background, **System**: plain, following light or dark. Softer Mint, Sand, Sky and Slate.

### Removed

- Paper background.

## 1.0.9

### Fixed

- The "set as default" card in the ☰ menu had no text.

## 1.0.8

### Fixed

- Background choices are clearly different in light and dark.

## 1.0.7

### Added

- Canvas theme: System, Light or Dark.

### Fixed

- Close button on coloured notes is readable in dark mode.

## 1.0.6

### Changed

- The separate copy shows the Canvasfox name inside the browser.

## 1.0.5

### Changed

- The browser starts in the overview, fitted to the window.

### Removed

- Firefox ESR support: setup installs only the latest Firefox.

### Fixed

- The separate copy no longer adds Firefox shortcuts or starts with Windows.

## 1.0.4

### Changed

- `Ctrl`+click on a link goes to the new tab.

### Fixed

- Auto update works more than once (downloaded files were read-only).
- Closing a linked tab no longer stops the canvas redrawing.

## 1.0.3

### Fixed

- Firefox's own pages (Settings, Add-ons) scroll, zoom at the pointer and take clicks on the canvas.

## 1.0.2

### Added

- **Reopen closed tab** in the canvas menu.
- **Undo message** setting.

### Changed

- The "Closed 1 tab / Undo" message is off by default.

## 1.0.1

### Added

- `CanvasfoxSetup.exe`: one-window Windows setup to install, update or remove.
- **Check for updates** in Settings and Find.

### Changed

- Install scripts detect an existing copy and offer to update it.
- The toolbar stays visible while drawing.

## 1.0.0

### Added

- Undo and redo for moves, resizing, tidying, notes and drawings.
- Pages, notes and drawings can be selected, moved, duplicated and deleted together, with lining-up guides.
- Right-click menus for pages, notes, groups and canvas, including phone, tablet and laptop page sizes.
- Small map when something is off screen.
- **Undo** button after closing tabs or deleting notes.
- Settings for lining up and the map.
- Find (`Ctrl+Shift+L`) across pages, notes, groups and commands.
- Paste or drop pictures, text and links; type straight on the canvas in four sizes.
- Copy links and notes as Markdown.
- Backgrounds, grid styles, accent colours and editable shortcuts (`?`).
- `Alt`+wheel moves left and right.

### Changed

- Each window has its own notes; private-window notes vanish with the window.
- Deleting a note takes one click.
- Notes save more safely, with a backup file; drawing repaints less.

## 0.3.4

### Added

- Text colours, tool shortcuts, `Shift` snapping, notes that grow with text, light ink on dark surfaces.

### Changed

- Choosing a width picks a brush; highlighter and eraser keep their own settings; the tool bar no longer takes focus.

## 0.3.3

### Added

- Draw on the empty canvas.
- Delete notes from their tools or the keyboard.

### Removed

- Canvas button in the Firefox toolbar.

### Fixed

- Zoom icons stay visible on hover.

## 0.3.1

### Changed

- Page zoom sits next to the tab name.

## 0.3.0

### Added

- Notes with painting (pen, highlighter, eraser, lines, arrows, shapes; save as image).
- **Close all** and per-page zoom that offsets canvas zoom.
- Install scripts for Windows, Linux and macOS: separate copy, add to your Firefox, or remove.
- Self update from `main`.
- Tab bar setting (hidden by default).
- First-run hints, bookmark import offer and labels on pages when zoomed out.

### Changed

- Renamed to Canvasfox; profile, layout and settings carry over.
- Scripts live in `installer/` and always fetch the latest code.
- Installer questions are numbered choices and handle a running browser.

### Removed

- Setup file (returned in 1.0.1).

### Fixed

- Closing the last tab focuses the new one.
- Crisp toolbar `−` / `+` icons.

## 0.2.3

### Changed

- Subtle close button again, red on hover.

## 0.2.2

### Added

- Updates and the downloaded Firefox are verified against SHA-256 checksums.

## 0.2.1

### Added

- Zooming in snaps to 100%.

### Fixed

- Reinstalling clears Firefox's startup cache so new files load.

## 0.2.0

### Added

- Windows installer for latest or ESR Firefox, with self update.
- Runs on official, unmodified Firefox.
- Canvas settings panel: page zoom, live pages, scroll behaviour, toolbar hiding, link arrows, automatic updates.
- Pages scroll at any zoom.

### Fixed

- Faint card corners and tiled background; red close button.

## 0.1.0

First release, for Windows.

### Added

- Live, full-size pages on an infinite canvas instead of a tab bar.
- Move, resize, group and tidy pages; arrows from parent to child tab.
- Overview (`Ctrl+Shift+Space`), 80% default zoom, hideable toolbar.
- Layout restored after restart.
- Windows zip package.
