#!/usr/bin/env bash
set -euo pipefail
umask 022
if [[ "$(id -u)" == 0 ]]; then
    echo "Run the builder as a non-root user." >&2
    exit 1
fi
work="$(mktemp -d)"
proxy_pid=""
trap 'if [[ -n "$proxy_pid" ]]; then kill "$proxy_pid" 2>/dev/null || true; wait "$proxy_pid" 2>/dev/null || true; fi; rm -rf "$work"' EXIT
rsync -a --exclude=.git --exclude=.cache --exclude=node_modules --exclude=dist --exclude=prebuild-src --exclude=.env /workspace/ "$work/"
cd "$work"
if [[ -n "${SOCKS5_UPSTREAM:-}" ]]; then
    source scripts/proxy-env.sh
fi
node --version
npm --version
if [[ "${1:-build}" == "remediate" ]]; then
    npm install --package-lock-only --ignore-scripts --no-audit --prefix src --save-exact systeminformation@5.33.41 ws@7.5.16 nanoid@3.3.20 smoothie@1.36.1
    npm ci
    npm ci --prefix src
    ./node_modules/.bin/electron-rebuild -m src
    ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
    mkdir -p /output/remediation/src
    cp src/package.json src/package-lock.json /output/remediation/src/
    echo "Candidate manifests exported; review and commit together before use."
    exit 0
fi
npm ci
npm ci --prefix src
./node_modules/.bin/electron-rebuild -m src
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
case "${1:-build}" in
    check) ;;
    audit)
        result=0
        npm audit --json > /output/audit-root.json || result=1
        npm audit --prefix src --json > /output/audit-src.json || result=1
        echo "Audit reports saved in dist/"
        exit "$result"
        ;;
    build)
        # Use upstream staging without its multi-architecture build command.
        npm run prebuild-linux
        case "$(uname -m)" in
            x86_64) arch=--x64 ;;
            aarch64) arch=--arm64 ;;
            *) echo "Unsupported build architecture" >&2; exit 1 ;;
        esac
        ./node_modules/.bin/electron-builder build --linux AppImage "$arch" --publish never
        shopt -s nullglob
        artifacts=(dist/*.AppImage)
        (("${#artifacts[@]}" > 0))
        for artifact in "${artifacts[@]}"; do
            install -m 0755 "$artifact" /output/
        done
        ;;
    *) echo "Usage: check | audit | build | remediate" >&2; exit 2 ;;
esac
