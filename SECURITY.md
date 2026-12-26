# Security policy (development candidate)

GhostDeck is not approved for use on sensitive or production workstations while the legacy privileged renderer remains. Report security issues privately via the repository owner's established contact channels; avoid posting credentials or exploit details publicly.

- The application exposes no legacy PTY TCP or WebSocket listener. Only the expected UI main frame can send PTY/telemetry IPC.
- A sandboxed, opaque-origin simulation iframe has no Node integration, no IPC bridge, and a restrictive content policy.
- PDF.js uses a maintained dependency and explicitly disables evaluation/XFA. Local PDF rendering remains subject to desktop testing.
- GeoIP is optional and reads an authorized local MMDB; archives are never downloaded automatically.
- Navigation and popup creation are denied; Chromium experimental features and arbitrary systeminformation dispatch are disabled.
- Legacy Node integration, context isolation disabled, remote module, inline event handlers and additional input surfaces remain open risks. Do not treat the above as equivalent to full Electron isolation.
- Build candidates must not be released until residual advisories, native ABI, UI regression and sandbox behavior have been verified. Never use `npm audit fix --force` or `--no-sandbox`.
