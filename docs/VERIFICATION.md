# GhostDeck 0.1.0 candidate verification

Date: 2026-12-26. Baseline: ec07a260c0f5309c4a2abb789a373995d6271eb6.

## Observed results (Linux x86_64)
- Baseline native PTY: Electron 37.6.0, Node 22.19.0, ABI 136: passed.
- Candidate: clean npm dependency install, dependency tree checks for minimatch/tar/semver, and native rebuild succeeded.
- `npm test`: 6 passed, 0 failed.
- Native PTY spawn/output/exit: Electron 45.8.2, Node 24.24.0, ABI 150: passed.
- Native PTY through guarded main-process IPC harness: passed; untrusted input rejected and listeners cleaned up.
- Linux AppImage packaging: passed, x86_64, approximately 150 MiB. No release published.
- `npm audit --json`: 6 moderate, 0 high/critical (build tooling dependency chain involving minimatch and Electron Builder).
- `npm audit --prefix src --omit=peer --json`: 0 reported vulnerabilities. Electron itself is managed/audited by the root manifest. Audit is a point-in-time dependency assessment, not a security certification.

## Unverified / limitations
- Docker Compose and complete desktop E2E could not run in the development environment: Docker unavailable, display/Unix socket creation restricted. Electron GUI startup failed at Chromium ProcessSingleton due to socket permission; no sandbox bypass used.
- AppImage was built, not successfully launched. Window-manager association may need improvement (builder desktopName warning).
- Legacy normal renderer still has Node integration, disabled context isolation, @electron/remote and inline handlers. Full isolation migration is required before treating GhostDeck as hardened.
- Localization covers new agency controls, not the entire inherited UI. Optional local GeoIP database is not bundled. Synthetic scenarios are fictional, isolated from actual shell, and not real surveillance features.
- Verify terminal tabs, input/output, resize, filesystem, PDF, telemetry, profile persistence, synthetic mission controls, offline behavior and clean shutdown interactively on a disposable non-root Linux desktop before release.

## Reproduce on a Linux desktop
```sh
docker compose -f compose.yaml -f compose.proxy.yaml build builder
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder check
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder audit
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder build
./dist/GhostDeck-Linux-x86_64.AppImage
```
The audit command returns nonzero for known remaining findings. Omit the proxy overlay when unnecessary. Do not disable the Electron/Chromium sandbox.

## BUG-003–008 iteration (2026-12-26)
Parent: d6276cc9fa7158e5e1196e02d969745311548448 (development branch).
The owner previously built and launched the AppImage (after resolving FUSE), then reported dual-monitor layout and simulation initialization defects. This supersedes the earlier baseline launch limitation, but does not verify this iteration.

Observed in the development workspace:
- `npm test`: 11 passed, 0 failed, including display/cwd, generated-document CSP hashes and simulation UI script contract tests (VM DOM harness, not a browser).
- `ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs`: passed, Electron 45.8.2 / Node 24.24.0 / ABI 150.
- `ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-terminal-ipc.cjs`: passed, trusted IPC, untrusted sender rejection and listener cleanup.
- Native checks used existing candidate dependencies from the adjacent workspace, not a fresh install.
- Full renderer smoke attempted using `./node_modules/.bin/electron src --renderer-smoke --nointro --windowed`; Chromium ProcessSingleton failed on Unix socket creation (Operation not permitted) before UI startup. No sandbox flags or permission bypass used.
- Source checks and `git diff --check` passed. New AppImage build, actual Chromium isolation assertion and visual/dual-monitor acceptance are pending. No release or master change.

Desktop smoke (isolated temporary profile, non-root, graphical Linux; does not use the builder's display):
```sh
npm ci --no-audit
npm ci --prefix src --omit=peer --no-audit
./node_modules/.bin/install-electron
./node_modules/.bin/electron-rebuild -m src
./node_modules/.bin/electron src --renderer-smoke --nointro --windowed
```
Alternatively use the normal Docker build command above and run the resulting AppImage with `--renderer-smoke --nointro --windowed`. The smoke tests actual viewport containment, mission initialization/controls, agency refresh, terminal retention and opaque-origin/Node/network isolation. Manual checks: normal and simulation layout at both displays, F11, custom mission import, agency persistence, keyboard, tabs, PDF, monitoring and clean shutdown. Wayland compositor owns window placement; selecting a specific global position is not guaranteed. Changing agency/locale/accent or leaving Simulation resets the exercise. Current mission narrative text remains English; controls support EN/FA/RU. Existing cues are reused, not new custom soundtracks. Legacy privileged renderer remains outside the isolated simulation and still requires the separate security migration in the roadmap.

## Workstation experience refactor acceptance (2026-12-27)
Documentation only; no new tests claimed. Owner reported inconsistent colors, severe slowness and compressed keyboard after desktop launch. Record exact baseline/after profiling environment and results per PERFORMANCE.md. Verify fullscreen single-display behavior on dual-monitor Wayland and X11 where available, F11, 1920x1080 and 1280x720 layout, keyboard input and width, coherent agency palettes and persistence, readable FA RTL, boot/typing/backspace audio and volume/mute, login/lock/logout and failure handling if secure OS auth implemented, real terminal tabs/cwd/filesystem/PDF/monitoring, synthetic mission controls/import and Chromium isolation, clean shutdown. Run unit, native PTY/IPC, renderer smoke, dependency audits, Docker build and AppImage launch as separate evidence. No sandbox bypass. Authentication and legacy renderer migration remain security gates. No release until owner acceptance.

## Four-phase acceptance gates
Status: approved plan only; no implementation or test results implied.
- Phase 1: measured before/after performance under comparable workload; responsive typing; correct keyboard geometry, coherent theme, Persian RTL, fullscreen/windowed and dual-display layout; real terminal, tabs, filesystem, monitoring and existing audio remain functional.
- Phase 2: all seven agency profiles change visual/audio identity coherently; boot, typing/backspace, volume/mute and persisted settings work; no material performance regression; assets have reviewed provenance and unofficial labeling.
- Phase 3: secure login, failure/cancellation, lock/re-authentication, logout, idle timeout and session boundaries; non-root execution, no password persistence/logging/network or exposure to untrusted renderer. Real PAM is gated on threat model and distro/AppImage compatibility; unverified or deferred authentication must be explicitly reported.
- Phase 4: complete synthetic mission workflow and actual Chromium isolation, no regression of real terminal or earlier phases; native PTY/IPC, renderer tests, dependency audits, performance and clean shutdown; packaged Linux desktop acceptance and owner approval before release.

For each phase record commit, artifact/build command, environment, exact tests and results, limitations, known bugs and owner acceptance. Distinguish implemented, unit-tested, integration-tested, desktop-verified and accepted. Run available tests before handoff; consolidate owner desktop checks into one practical acceptance session. If packaging or GUI testing is blocked, report it and provide reproducible commands rather than claiming a usable artifact was verified. Preserve previous accepted baseline and do not proceed on failed acceptance without explicit owner approval.

### Phase 1 candidate, 2026-12-27

Linux x64, Node 24.24.0, Electron 45.8.2 (ABI 150), base f6d1654. BUG-009 through BUG-013 have candidate changes pending desktop acceptance. The default fullscreen setting still respects saved window state and --windowed. F11 toggles fullscreen. The agency toolbar provides a drag area.

- npm test passed 11 tests before and 12 after. Ran npm ci --no-audit --no-fund and npm ci --prefix src --ignore-scripts --no-audit --no-fund, then node node_modules/electron/install.js and node_modules/.bin/electron-rebuild -v 45.8.2 -m src -w node-pty.
- ELECTRON_RUN_AS_NODE=1 node_modules/.bin/electron scripts/check-native.cjs and ELECTRON_RUN_AS_NODE=1 node_modules/.bin/electron scripts/check-terminal-ipc.cjs passed.
- node /tmp/profile.cjs (temporary Node VM harness): median of 21 calls to the grouping block in Toplist.updateList, excluding fixture setup, 58.65 ms before and 0.61 ms after (0.84 ms repeat). Each list had 5000 ascending PIDs starting at zero, name proc plus PID modulo 2500, CPU and memory both 1. Grouping enabled. No DOM or real telemetry in this measurement.
- node_modules/.bin/electron src --renderer-smoke --windowed --nointro stopped before rendering because ProcessSingleton socket creation was denied. Docker unavailable locally. Pending packaged visual, audio, scrolling, multi-display and performance checks per PERFORMANCE.md. No whole-app speedup or desktop acceptance claimed.
