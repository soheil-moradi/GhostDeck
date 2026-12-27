# Performance and profiling

Status: approved priority; root cause of reported severe slowness not established.

P0: profile before optimizing. Record baseline and after measurements on same Linux host, display, agency and workload: startup/login time, terminal input latency, CPU/RAM idle and active, frame timing, long tasks, IPC rates and timer counts. Inspect monitoring polling, duplicate timers, DOM churn, globe/WebGL, CSS animations, hardware acceleration and simultaneous Normal/Simulation workloads. Coalesce telemetry, avoid overlapping requests, pause hidden/deactivated visual effects, clean up listeners/timers, reuse audio assets and avoid unnecessary rerenders where profiling supports it. Do not sacrifice terminal correctness or security. Acceptance: responsive typing, smooth interactions, no persistent runaway resource growth, measurable improvement versus baseline; set numeric budgets after baseline measurement, not invented results. Test fullscreen/windowed and both modes.
