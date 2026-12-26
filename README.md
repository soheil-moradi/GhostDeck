# GhostDeck

A Linux-first cinematic intelligence workstation derived from eDEX-UI and edex-ui-fixed. GhostDeck combines a real local terminal and monitoring environment with an explicitly fictional, offline simulation panel.

**Development candidate — not a production security certification or official agency tool.**

## Features

- Real local terminal (up to five tabs), filesystem browser, CPU/RAM and network telemetry.
- Agency profiles inspired by fictionalized CIA, NSA, MOIS, MI6 and FSB interfaces, plus Ghost Division and custom branding. Agency controls support English, Persian and Russian; legacy controls remain English.
- Local synthetic missions with timeline, progression, reset and automatic playback. The sandboxed simulation frame cannot send terminal commands, use network APIs or access real telemetry.
- Optional sound effects, original Linux app icon, cinematic startup and configurable accents.
- Optional local GeoIP database; no automatic database archive download or public-IP lookup.

## Linux development

Requires Docker Engine, Compose and Git; host Node.js is not required.

```sh
mkdir -p dist .cache/ghostdeck
export HOST_UID=$(id -u) HOST_GID=$(id -g)
docker compose build builder
docker compose run --rm builder check
docker compose run --rm builder audit
docker compose run --rm builder build
```

For the optional local SOCKS5 bridge, add `-f compose.yaml -f compose.proxy.yaml` to Compose commands. See [Linux development](docs/LINUX_DEVELOPMENT.md). Audit can exit nonzero, which must be investigated before trusting an artifact. Use a disposable non-root Linux desktop to test the candidate, not a production workstation. Do not disable Electron sandbox protections.

## Security

The previous TCP/WebSocket PTY endpoint has been replaced by Electron IPC. The legacy real-workstation renderer still uses Node integration and @electron/remote, so the application is **not fully hardened**. Migration to an isolated, least-privilege preload is required before production release. The simulation frame is separately sandboxed and has no bridge to the real terminal. See [security](SECURITY.md), [roadmap](docs/ROADMAP.md) and [verification notes](docs/VERIFICATION.md).

## License and credits

GPL-3.0. Original work by Gabriel “Squared” Saillard and the upstream contributors. See [attribution](docs/ATTRIBUTION.md), [license](LICENSE) and [historical upstream documentation](docs/UPSTREAM_README.md).
