# GhostDeck roadmap

## 0.1.0 Foundation
Baseline upstream commit: 906d43feb7d7b858030a9385c989d795b1d06ba4.
- [x] Repository available and initial manifests reviewed.
- [ ] Review lockfiles, native module compatibility, Electron security and build scripts.
- [ ] Establish reproducible Linux development startup.
- [ ] Verify real shell, tabs, monitoring and clean shutdown.
- [ ] Run security regression and dependency checks.
- [ ] Apply GhostDeck branding while preserving attribution.
- [ ] Build and smoke-test Linux AppImage.

Acceptance: documented non-root Linux startup, functional real shell and monitoring, security regression results and installable artifact. No feature expansion before baseline verification.

## Later milestones
1. Agency Engine: configurable themes and fictionalized agency branding, persistent unofficial simulation label.
2. Scenario Engine: local synthetic events, separate from PTY and real telemetry.
3. Cinematic experience: boot sequences, sound and visual effects.
4. Distribution: reproducible CI and Linux packaging.

## Initial review findings
Root manifest declares 3.0.0, Electron ^37.6.0 and Node >=20; src manifest still declares 2.2.8 and node-pty 0.10.1. Native ABI compatibility and supported runtime versions require verification. README references missing install-linux/install-windows scripts and legacy release links. Upstream security claims are not independently verified. No build or runtime test has been executed.
