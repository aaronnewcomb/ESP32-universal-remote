# Development roadmap

Proposed milestones, not published releases.

- **v0.1 — Prototype baseline.** Preserve the sample setup, schematic, simulated preview and tests. Verify installation, learning, replay and persistence on hardware before tagging.
- **v0.2 — Generic device management.** Freeze the original slot map, migrate learned commands to stable IDs and test rename, reorder and deletion before enabling editable devices. Make the home theater an optional example.
- **v0.3 — Shared configuration.** Store settings on the ESP32, validate versioned JSON backups and test restore and interrupted writes.
- **v0.4 — Activities and layouts.** Edit ordered commands, delays and custom remote layouts.
- **v0.5 — Installation.** Package the learner as an ESPHome external component and simplify setup.
- **v0.6 — Device library.** Define a contribution format with source, licensing and hardware verification status.
- **v0.7 — Optional Home Assistant integration.** Expose commands and distinguish selected activity from actual device state.
- **v1.0 — Public release.** Document supported boards, test upgrades and recovery, and publish reproducible builds and source.
