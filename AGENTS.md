# GhostDeck engineering instructions

GhostDeck is a GPL-3.0 desktop terminal and cinematic intelligence simulator derived from eDEX-UI and edex-ui-fixed. Preserve upstream attribution and license notices.

## Approved requirements
- Linux first; preserve real terminal, file browser and system/network monitoring in both Normal and Simulation modes.
- Agency Engine: configurable themes, language, branding and sound; initial concepts CIA, NSA, MOIS, MI6, FSB and fictional agencies.
- Scenario Engine: synthetic, local, clearly labeled unofficial simulations. Never route scenario input into the real shell, collect credentials, or perform real surveillance or attacks. Keep simulated and real telemetry visibly distinct.
- English project documentation. No confidential employer data.
- Prefer incremental changes; no architectural rewrite without owner approval.

## Development environment
- Docker-first Linux builds; no host Node.js or npm requirement for the packaged application.
- Build in a non-root container with read-only source and a writable artifact output directory. Run the desktop application natively; do not mount host display sockets or Docker socket into the builder.

## Delivery
Read docs/ROADMAP.md before implementation. Establish a working upstream baseline before feature work. Review both package manifests and lockfiles, Electron security settings, native modules and build scripts. Do not disable sandboxing or security checks to make builds pass. Use non-root development. Do not publish releases or change repository settings without approval.
Record exact commands, environment and results. Distinguish source review, unit tests, integration tests and desktop end-to-end verification. Never claim unrun tests passed.

## Approved workstation experience refactor (2026-12-27)
Owner authorizes substantial frontend refactoring while preserving working native core and security boundaries. Read docs/PRODUCT_VISION.md, ARCHITECTURE.md, UI_UX.md, AGENCY_ENGINE.md, AUDIO_ENGINE.md, AUTHENTICATION.md, SIMULATION.md, PERFORMANCE.md and BUG_TRACKER.md under docs/ before implementation. Fullscreen immersive experience, existing startup/typing audio, agency identity and Linux-account login direction are approved. PAM is conditional on secure compatibility validation. Prioritize performance and end-to-end acceptance; keep master unchanged. Documentation approval does not imply implementation or verification.

## Approved delivery policy
Deliver the refactor in four independently usable phases defined in docs/ROADMAP.md. Target one cohesive commit and one packaged AppImage handoff per phase, with documentation and tests included. Minimize intermediate user requests and commits; exceptions are allowed for correctness, security, recovery or reproducibility. Keep code comments concise and limited to non-obvious intent, invariants and security constraints. The developer owns design, implementation, available testing and documentation; the owner performs final desktop acceptance. Routine technical choices are delegated within approved scope. Do not advance past an unaccepted phase without owner approval. Never weaken security or lose working capabilities to meet commit targets. Work only on dev/ghostdeck-0.1.0-candidate; no master changes or release without explicit approval.
