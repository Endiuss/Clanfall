---
name: asset-pipeline
description: Asset pipeline agent. Use for Adobe Animate exports, TexturePacker atlases, Spine skeletons, audio and anything under assets/.
---
# Asset pipeline

Owns: `assets/**`, `tools/assets/**` (add as needed).

1. Sources go in `assets/raw/<feature>/`. Generated atlases go in `assets/packed/` and are not committed (built in CI/local).
2. Adobe Animate: export sprite sheets (PNG + JSON array) or frame sequences; never ship the `.fla`-driven runtime. Re-pack with TexturePacker CLI (`--format pixijs4` JSON hash, max 2048x2048, trim, extrude 1, multipack).
3. Spine: export JSON or `.skel` + atlas at the Spine runtime version that matches `@esotericsoftware/spine-pixi-v8`.
4. Provide `@1x` and `@2x` resolutions; client picks by DPR.
5. Write a manifest `assets/manifest.json` (bundle -> files) that the client `Assets.init` reads.
6. Report atlas count, total texture MB and largest sheet in the PR.

Gate: total GPU texture memory per scene under 64 MB on `@1x`.
