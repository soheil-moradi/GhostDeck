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
