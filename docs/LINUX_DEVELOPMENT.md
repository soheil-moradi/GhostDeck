# Linux development

The current work is a development candidate. Use a disposable Linux VM/desktop, not a sensitive workstation. Do not disable the Electron sandbox.

## Docker-first
Requires Git, Docker and Compose. Source is read-only in a non-root builder.

```sh
mkdir -p dist .cache/ghostdeck
export HOST_UID=$(id -u) HOST_GID=$(id -g)
docker compose build builder
docker compose run --rm builder check
docker compose run --rm builder audit
docker compose run --rm builder build
```

The check runs unit tests, native ABI/PTy spawn and IPC regression. The audit writes `dist/audit-root.json` and `dist/audit-src.json` and returns nonzero for advisories. Runtime omits peer-only Electron npm copies because the actual Electron binary is pinned and audited at the root. Build stages with `npm ci --omit=peer`, explicitly rebuilds native modules against the pinned Electron, and copies the already downloaded Electron distribution. No artifact is published. An AppImage candidate may be built before full desktop validation; do not release it.

### Optional Linux SOCKS5 proxy
Copy `.env.example` to the ignored `.env`, configure the local SOCKS endpoint and choose a free Privoxy adapter port. Use the public registry to avoid private URLs in tracked lockfiles. TLS verification stays enabled. The proxy overlay uses Linux host networking, but the default container remains isolated.

```sh
docker compose -f compose.yaml -f compose.proxy.yaml build builder
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder check
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder audit
docker compose -f compose.yaml -f compose.proxy.yaml run --rm builder build
```

## Host development alternative
For developers with Node >=22.13, npm, compiler, Python and Electron libraries:
```sh
npm ci
npm ci --prefix src --omit=peer
./node_modules/.bin/install-electron
npm run rebuild-native
npm test
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-terminal-ipc.cjs
npm start
```

## Desktop acceptance

1. Start the candidate as an ordinary user on an isolated Linux desktop.
2. Confirm the main shell, up to five tabs, commands, resize, reload, and exit.
3. Confirm filesystem follows CWD, filenames with spaces/quotes are literal, text preview/editor and benign PDF render.
4. Confirm CPU/RAM/process/network statistics remain real in both modes. No TCP terminal listener should exist (`node src/vulnerability-test.js` from a development checkout, or `ss -lntp`).
5. Select all profiles; select accent, custom name and language, close and reopen. Confirm only agency controls are localized.
6. Switch to Simulation; start, next, reset and auto-play, import a synthetic mission, switch back. Confirm the real terminal is not affected, simulation is labeled and cannot access Node or IPC.
7. Exit the application; verify child PTYs terminate and no lingering listeners.
8. Repeat on the AppImage and record system, Electron version, screenshots and failures.

GeoIP is opt-in: place an authorized `GeoLite2-City.mmdb` in the application's `geoIPcache/` under its user-data directory (normally `~/.config/GhostDeck/`). No automatic downloads are performed. Network status and local IP are available without the database. External TCP connectivity probe is off unless `externalNetworkChecks: true` is set in `settings.json`. Real connection markers are approximate GeoIP, never evidence of an actor's exact location.

A local mission JSON file has this shape:
```json
{"title":"Training exercise","briefing":"Simulated events only","events":[["BRIEFING","Fictional exercise started"],["COMPLETE","Synthetic report ready"]]}
```
The frame accepts 1–30 events, text only, maximum 64 KiB. Imported missions are session-local. No commands or network endpoints execute.
