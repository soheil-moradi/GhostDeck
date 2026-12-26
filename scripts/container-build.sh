#!/usr/bin/env bash
set -euo pipefail
umask 022
if [[ "$(id -u)" == 0 ]]; then
    echo "Run the builder as a non-root user." >&2
    exit 1
fi
mode="${1:-build}"
case "$mode" in check|audit|build) ;; *) echo "Usage: check | audit | build" >&2; exit 2;; esac
work="$(mktemp -d)"
proxy_pid=""
trap 'if [[ -n "$proxy_pid" ]]; then kill "$proxy_pid" 2>/dev/null || true; wait "$proxy_pid" 2>/dev/null || true; fi; rm -rf "$work"' EXIT
rsync -a --exclude=.git --exclude=.cache --exclude=node_modules --exclude=dist --exclude=prebuild-src --exclude=.env /workspace/ "$work/"
cd "$work"
if [[ -n "${SOCKS5_UPSTREAM:-}" ]]; then source scripts/proxy-env.sh; fi
node --version
npm --version
npm ci --no-audit
npm ci --prefix src --omit=peer --no-audit
npm test
./node_modules/.bin/install-electron
./node_modules/.bin/electron-rebuild -m src
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-terminal-ipc.cjs
case "$mode" in
    check) ;;
    audit)
        result=0
        npm audit --json > /output/audit-root.json || result=1
        npm audit --prefix src --omit=peer --json > /output/audit-src.json || result=1
        echo "Audit reports saved in dist/"
        exit "$result"
        ;;
    build)
        npm run prebuild-linux
        case "$(uname -m)" in x86_64) arch=--x64 ;; aarch64) arch=--arm64 ;; *) echo "Unsupported architecture" >&2; exit 1 ;; esac
        ./node_modules/.bin/electron-builder build --linux AppImage "$arch" --publish never --config.electronDist=node_modules/electron/dist
        shopt -s nullglob
        artifacts=(dist/*.AppImage)
        (("${#artifacts[@]}" > 0))
        for artifact in "${artifacts[@]}"; do install -m 0755 "$artifact" /output/; done
        ;;
esac
