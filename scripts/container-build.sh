#!/usr/bin/env bash
set -euo pipefail
umask 022
if [[ "$(id -u)" == 0 ]]; then
    echo "Run the builder as a non-root user." >&2
    exit 1
fi
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
rsync -a --exclude=.git --exclude=node_modules --exclude=dist --exclude=prebuild-src --exclude=.env /workspace/ "$work/"
cd "$work"
node --version
npm --version
npm ci
npm ci --prefix src
./node_modules/.bin/electron-rebuild -m src
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/check-native.cjs
case "${1:-build}" in
    check) ;;
    audit)
        result=0
        npm audit || result=1
        npm audit --prefix src || result=1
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
    *) echo "Usage: check | audit | build" >&2; exit 2 ;;
esac
