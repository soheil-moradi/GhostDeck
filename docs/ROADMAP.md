# GhostDeck roadmap

Baseline upstream commit: 906d43feb7d7b858030a9385c989d795b1d06ba4.
Stage-one verified repository commit: ec07a260c0f5309c4a2abb789a373995d6271eb6.

## 0.1.0 development candidate (Linux first)
- [x] Review upstream manifests, lockfiles, native module compatibility, Electron settings and build scripts.
- [x] Upgrade Electron, PDF.js, native node-pty and tooling; replace terminal TCP/WebSocket transport with guarded local IPC.
- [x] Add GhostDeck name, Linux icon, attribution and reproducible container staging.
- [x] Implement initial Agency Engine, profile persistence, configurable accents, localized agency controls and effect toggle.
- [x] Implement initial Scenario Engine: three offline missions, import of bounded synthetic JSON, timeline and controls in a sandboxed iframe.
- [x] Add cinematic startup, unit and native regression checks and CI candidate workflow.
- [ ] Verify Desktop E2E: real terminal, tabs, filesystem, PDF, monitoring, simulation controls, clean shutdown.
- [ ] Complete legacy renderer migration: sandbox/context isolation, remove @electron/remote, and replace inline event handlers.
- [ ] Verify Linux AppImage on a disposable host and compatibility of remaining build dependencies.
- [ ] Release only after security review and owner approval.

Implementation status is not release readiness. See [verification](VERIFICATION.md) for observed results, not assumptions.

## Follow-on improvements

1. Finish secure normal renderer and full-workstation localization.
2. Custom scenario/agency packages, richer fictional maps/dossiers, accessibility and visual refinement.
3. Additional cinematic sound profiles and boot variations.
4. CI desktop smoke tests, signed releases and broader platform support (after Linux baseline acceptance).

## Candidate desktop bug-fix iteration (BUG-003–008)
Source implementation and regression coverage completed; desktop acceptance remains open.
- BUG-003: viewport grid, primary/selected display bounds, movable window, F11, resize-aware terminal.
- BUG-004/005: self-contained opaque-origin simulation with hashed local CSS/scripts and mission initialization, controls and import.
- BUG-006: migrate old generated userData cwd to home without replacing a custom setting.
- BUG-007: bounded, two-column system summary and scrollable side panels.
- BUG-008: consistent profile accent across interface, terminal, charts and globe; fictional agency identity, localized simulation controls and existing effect cues.
- Renderer acceptance: run the desktop smoke on a non-root graphical Linux session and manually verify Wayland dual-monitor placement and the packaged AppImage.

## Approved workstation experience refactor (2026-12-27)
Requirements: [product vision](PRODUCT_VISION.md), [architecture](ARCHITECTURE.md), [UI](UI_UX.md), [agency](AGENCY_ENGINE.md), [audio](AUDIO_ENGINE.md), [authentication](AUTHENTICATION.md), [simulation](SIMULATION.md), [performance](PERFORMANCE.md), [bugs](BUG_TRACKER.md).
1. Profile and fix BUG-009; establish baseline.
2. Refactor frontend, fullscreen layout, keyboard, overflow and RTL; unify theme (BUG-010–013).
3. Expand agency identity, emblems, boot and audio; preserve existing sound cues.
4. Implement access/login and lock after authentication threat model and PAM compatibility validation.
5. Expand cinematic simulation without weakening isolation; finish legacy renderer hardening.
6. Run regression, actual renderer, performance and packaged Linux desktop tests; owner acceptance before release. All new work pending implementation.

## Approved four-phase delivery plan
This plan groups and supersedes the six-step scheduling above, without removing any requirements. Phase 1 has candidate changes pending desktop validation. Phases 2–4 are pending implementation. Each phase targets one cohesive commit and one usable Linux AppImage, subject to actual build and desktop verification.

### Phase 1 — Core Stabilization & UI Refactor
Profile and fix BUG-009–013; rebuild responsive workstation layout, unify theme tokens, default to frameless fullscreen with F11/windowed and multi-monitor support, correct keyboard width, overflow and Persian RTL, optimize monitoring/globe based on measurements. Preserve real terminal, file browser, simulation isolation and existing sounds. Deliver a daily-use workstation. Target commit: `refactor(core): stabilize performance and rebuild workstation UI`.

### Phase 2 — Agency Identity & Cinematic Experience
Complete seven agency profiles, original unofficial emblems, distinct visual identity, cinematic boot, centralized audio with startup/typing/backspace and interaction cues, agency sound profiles, volume/effect/language settings and persistence. Deliver a coherent audiovisual workstation. Target commit: `feat(experience): introduce agency identities and cinematic audio`.

### Phase 3 — Secure Access & Login
Migrate relevant privileged renderer/IPC boundaries before real credential entry. Deliver fullscreen agency login, current Linux username, secure PAM integration only if validated, lock/logout, idle timeout, session lifecycle and audio/animation. If PAM cannot be safely supported, explicitly label non-security cinematic access or defer real authentication; report the unmet requirement. Target commit: `feat(access): implement secure workstation login and session management`.

### Phase 4 — Intelligence Simulation & Release Candidate
Complete fictional briefing, dossiers, synthetic map/radar, messages, alerts, reports and agency missions. Preserve offline isolation and real workstation functionality. Finish security hardening, renderer/native tests, dependency audits, performance regression and AppImage verification. Deliver 0.1.0 release candidate, not a published release. Target commit: `feat(simulation): complete intelligence experience and release candidate`.

Acceptance gates are in VERIFICATION.md. Do not expand scope before validating each phase's core workflow.
