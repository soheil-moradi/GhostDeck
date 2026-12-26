# Linux development baseline

Status: source reviewed; runtime not yet verified. Run as an ordinary user on a disposable Linux desktop or VM, not a production administrator workstation. Do not expose terminal ports or disable Electron sandbox protections.

## Docker-first candidate setup (preferred)

Requires Git, Docker Engine and Compose on the host. Create the output directory as your regular user. From the repository root:

```sh
mkdir -p dist .cache/ghostdeck
export HOST_UID=$(id -u) HOST_GID=$(id -g)
docker compose build builder
docker compose run --rm builder check
docker compose run --rm builder audit
docker compose run --rm builder build
```

The audit command can fail on reported vulnerabilities; investigate them before trusting or running the artifact. The build targets the container's native x64 or arm64 architecture and disables publishing. Run the resulting AppImage as a regular user on an isolated Linux desktop after review. Its filename retains upstream branding until the branding milestone. Docker builds and runtime checks remain unverified. The current implementation uses a disposable workspace rather than persistent dependency volumes to avoid stale native modules.

## Alternative host-based candidate setup

Install Git, a supported Node.js runtime (start with Node 22), npm, Python 3, make, C/C++ compiler, rsync and your distribution's Electron runtime libraries. From the repository root:

```sh
npm ci
npm ci --prefix src
./node_modules/.bin/electron-rebuild -m src
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
npm run start
```

These commands are a proposed baseline, not a verified installation. Stop at the first failure and record the full output and Node/npm versions. Do not use sudo npm or --no-sandbox.

## Acceptance checks

- Desktop renders, real shell accepts input, tabs work, CWD and system monitoring update.
- Terminal listener binds only to 127.0.0.1; inspect with ss -lntp.
- Verify normal terminal reconnection and single-client behavior without relaxing security controls.
- Audit both dependency trees with npm audit and npm audit --prefix src.
- Record clean shutdown and absence of lingering terminal listeners.
- Build and test an AppImage only after startup and security checks pass.

## Outstanding risks

Electron renderer has Node integration enabled and context isolation disabled; a separate security migration is required. Loopback binding and corrected client counting reduce exposure but do not authenticate clients. Existing security test is not reliable as an automated regression test (no meaningful exit status and assumptions about HTTP status). Native node-pty 0.10.1 compatibility with Electron 37 remains unverified. Both lockfile headers were inspected; the root version differs from its manifest. No dependencies have been upgraded and no runtime or audit result is claimed. Existing README installation scripts are obsolete.

## Dependency remediation (stage 1)

Run `docker compose run --rm builder remediate` to resolve the four candidate runtime dependency updates, install them in a disposable workspace and run the Electron PTY test. On success, candidate manifests appear in `dist/remediation/src/`. Review and commit both files together; the existing tracked manifests remain unchanged until then. `docker compose run --rm builder audit` writes separate JSON reports to `dist/`. Persistent download caches live in `.cache/ghostdeck/`; create this directory as the host user before starting Compose. No global npm audit fix --force is used.

## Optional Linux proxy

Copy .env.example to .env and adjust the local SOCKS endpoint if necessary. Start with the public npm registry to avoid private registry URLs in generated lockfiles. If using an authorized private npm group, set NPM_CONFIG_REGISTRY and add its host to PROXY_BYPASS as needed; inspect generated manifests and lockfiles for private URLs before committing. Do not put credentials in tracked files.

```sh
docker compose -f compose.yaml -f compose.proxy.yaml build builder
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder remediate
```

The override uses Linux host networking to access the host loopback SOCKS5 endpoint. Privoxy listens on host loopback only for the lifetime of the build; choose a free adapter port. TLS verification stays enabled. The default Compose file remains isolated. Proxy mode has not yet been runtime tested.
