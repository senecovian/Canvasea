# Canvasfox
Canvas layer on official Firefox: tabs live on a pan/zoom canvas. User directs, agents write all code.

## Layout
- Product and repo `senecovian/Canvasfox`. The old name Canvasea survives only in migration code.
- `src/` the product, copied as is into Firefox. `core/` pure, `bridge/` Firefox APIs, `view/` DOM, `control/` behaviour, `input/` events.
- `loader/` autoconfig files that load `src/`. `installer/` user-run install scripts (Windows, Linux, macOS) and `CanvasfoxSetup.exe`, a window over `windows.ps1`.
- `tools/` checks, Firefox test copy, screenshots. `tests/unit/` pure tests. `tests/browser/` tests in real Firefox.
- `ARCH.md` module map and contracts. Read it first, then only the files you need.

## Commands (repo root; Node only, no dependencies)
| cmd | does |
|---|---|
| `node tools/check.mjs` | static invariants + unit tests, seconds. Run after every edit |
| `node tools/test.mjs` | all canvas tests, headless, in 3 parallel copies of the installed Firefox, about 30 s. One test: `node --test --test-name-pattern="..." tests/browser/canvas.test.mjs` |
| `node --test tests/browser/update.test.mjs` | self update, same way |
| `node tools/run.mjs` | visible throwaway Canvasfox |
| `$env:CANVASFOX_SOURCE = "$PWD"; installer\windows.cmd -Mode update` | director only: puts this checkout, logo included, into the installed copy |
| `node tools/icon.mjs` | `installer/canvasfox.ico` from `src/icon.svg`. Rerun after editing the logo |
| `node tools/setup.mjs` | `installer/CanvasfoxSetup.exe` from `installer/setup/` (Windows only, its built-in C# compiler). Rerun after editing those files or the icon |
| `node tools/sign.mjs` | director only, asks the key passphrase: signs what is staged into `release.txt` and `release.sig`. `key` argument makes the key, once |
| `node tools/shots.mjs` | README images `docs/*.webp` (committed) from live sites, needs internet. Look at them before committing. Not `browse.webp`: the director's own screenshot |

## Rules
- No code comments.
- ESM `.mjs`, no dependencies, no bundler, no TypeScript.
- `core/` pure (node-testable). `bridge/` is the only place touching gBrowser tab/group APIs and SessionStore. `view/` builds DOM, no tab logic.
- Files <= 220 lines. New file: add to `ARCH.md` (check enforces).
- Change behavior: update `ARCH.md` in same commit; add a test.
- Shipping a change: bump `src/version.txt`, or installed copies never update. Add a `## <version>` entry to `CHANGELOG.md` (users read it in the update popup).
- Signing: once a key exists, a push to `main` or `nightly` that touches `src/`, `loader/` or the setup scripts must be signed and committed by the director first, or updates and setup reject it. Never ask for or handle the passphrase.
- Channels: `main` is Stable (3-part version), `nightly` is Nightly. A nightly build adds a 4th number to the last stable (`1.3.0.1`). Release: merge into `main` with the next 3-part version, then merge `main` back into `nightly`.
- Commit every meaningful step, Conventional Commits. Push (`origin` = github.com/senecovian/Canvasfox) only when the director asks. No GitHub workflows, no releases: `installer/` reads `main`, self update reads the channel's branch.
- Stop only Firefox processes you started (the copy under `.firefox/`). Never touch the director's own browser or profiles.
