# Canvasea
Canvas layer on official Firefox: tab strip replaced by a pan/zoom canvas of tab cards. User directs, agents write all code.

## Layout
- `src/` all custom code. Junctioned into `engine/browser/components/canvasea`. Edit here only.
- `loader/` autoconfig files that load `src/` into official Firefox. `_installer/` user-run install scripts (Windows, Linux, macOS).
- `patches/*.patch` harness-only upstream edits. Shipped product has none: hook internals at runtime in `bridge/`.
- `engine/` upstream Firefox at `engine.json` tag. Gitignored. Never search it unscoped; never commit into it.
- `tools/` build driver, checks. `tests/unit/` node tests. `src/test/browser/` mochitests, `src/test/marionette/` restart test.
- `branding/` name overlay on upstream `unofficial` branding; `tools/icon.mjs` draws every icon (edit `SHAPES`). Images are generated, never committed (except `_installer/canvasea.ico`).
- `ARCH.md` module map and contracts. Read it first, then only the files you need.

## Commands (repo root)
| cmd | does |
|---|---|
| `node tools/check.mjs` | static invariants + unit tests, seconds. Run after every edit |
| `node tools/cv.mjs setup` | clone engine, apply patches, bootstrap |
| `node tools/cv.mjs sync` | regenerate `src/jar.mn`, link, patch. After adding/removing a src file |
| `node tools/cv.mjs build` | full artifact build. `test`, `run`, `smoke` already do `build faster` |
| `node tools/cv.mjs test` | headless mochitests + restart test. Rarely hangs at startup: rerun once |
| `node tools/cv.mjs smoke` | Windows: real visible launch, throwaway profile; writes `shots/launch.png`, `shots/window-icon.png`. Run after boot, window or branding changes |
| `node tools/cv.mjs run` | launch browser |
| `node tools/cv.mjs shots` | headless render of the README images `docs/*.png` (committed) from `tools/shots/`. Rerun after visual changes |

## Rules
- No code comments.
- ESM `.mjs`, no dependencies, no bundler, no TypeScript.
- `core/` pure (node-testable). `bridge/` is the only place touching gBrowser tab/group APIs and SessionStore. `view/` builds DOM, no tab logic.
- Files <= 220 lines. New file: add to `ARCH.md` (check enforces).
- Change behavior: update `ARCH.md` in same commit; add a test.
- Artifact build: no C++/Rust/WebIDL changes. Need one: ask the director first.
- Commit every meaningful step, Conventional Commits. Push (`origin` = github.com/senecovian/Canvasea) only when the director asks. No GitHub workflows, no releases: users run `_installer/` from a checkout.
- Patch change: edit in `engine/`, then `git -C engine diff > patches/NNNN-name.patch`.
- `engine/AGENTS.md` is upstream guidance; applies only to work inside `engine/`.
