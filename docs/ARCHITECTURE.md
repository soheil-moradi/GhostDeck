# Target architecture

Status: approved refactor scope; component design remains subject to validation.

Refactor frontend substantially where beneficial; preserve working Electron core, native PTY and guarded IPC rather than rewrite them unnecessarily. Separate presentation/layout, theme tokens, agency profiles, audio service, authentication boundary, telemetry scheduling and isolated scenario engine. Migrate legacy privileged renderer toward sandbox, context isolation, narrow validated preload IPC and removal of @electron/remote and inline handlers. Keep real terminal and telemetry distinct from simulation. Linux-first Docker builds remain non-root, source read-only, artifact output writable, no host display or Docker socket mounts. Native desktop testing is separate. No host Node requirement for AppImage. Preserve upstream attribution. No master changes or release without approval.
