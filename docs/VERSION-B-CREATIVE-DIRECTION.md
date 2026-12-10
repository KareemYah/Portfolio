# Version B — creative direction (proposal)

Version A is preserved on branch `version-a` and annotated tag `version-a-v1`, commit `975ec47`. Do not move that tag or overwrite that branch during Version B development. Version B begins from the same working implementation. This document proposes the next design; the new portrait experience has not yet been implemented.

## Recommended experience: Portrait → Constellation → Project Worlds

1. Arrival: luminous particles assemble into Kareem's portrait against a deep black background. A short entrance can be skipped, and reduced-motion users receive a composed static portrait.
2. Presence: gentle breathing-like motion, depth parallax, and a restrained response to the pointer. Optional prerecorded narration plays only after the visitor explicitly enables sound. Captions accompany speech.
3. Transition: the portrait's particles disperse and reorganize into project clusters. Keep one continuous camera and particle system so this feels like moving through a space, not switching slides.
4. Exploration: orbit, zoom, or use accessible navigation. Selecting a project frames a small world containing project images, process artifacts, and spatial typography.
5. Reading: full case studies remain conventional, legible pages. A clear return control restores the constellation overview.

This is an original implementation informed by the reference's interaction mechanics. Exact visual fidelity requires observing its fully rendered introduction and motion; no claim of a match is made yet.

## Creative alternatives

- Living portrait: particles form the face, breathe gently, and morph into project worlds. Best initial direction for a personal portfolio.
- Spatial atelier: a quiet gallery with floating studies, sketches, videos, and process objects. Strong when the work is visual and needs generous image space.
- Constructed self: points form contours, then wireframes and surfaces; project ideas assemble from sketches into finished artifacts. Particularly suited to architecture, product design, or a process-centered portfolio.
- Gaussian-splat memory: move through a captured studio, object, or portrait with photographic depth. A separate rendering/capture workflow; Gaussian splats are not interchangeable with a simple particle cloud. More demanding assets and performance, so validate a small scene first.

## Capture tiers

### Start without specialized equipment

Supply one sharp frontal portrait, optional left/right three-quarter portraits, and an optional 10–20 second introduction video. Use soft even light, a plain background, a steady camera, no beauty filters, and a relaxed expression. Keep the entire head and shoulders visible. A phone camera is sufficient. Record voice in a quiet room; audio can be extracted from the video.

This supports an artistic 2.5D image/depth portrait and a limited camera orbit. It does not capture the hidden sides or back of the head, nor promise accurate lip synchronization.

### True orbitable portrait

Supply a textured head/upper-body mesh (GLB preferred; OBJ plus textures also usable), or a colored PLY point cloud. A suitable scanning workflow may reconstruct these from depth capture or multi-view photography. Keep still during the scan; speak in a separate recording because facial movement can impair reconstruction. Capture quality must be inspected before promising detail or a full 360-degree view.

Do not require the user to collect hundreds of photos or buy hardware before a small capture sample has been evaluated. Confirm their device and available scanning tools first.

### Animated speaking portrait

A rigid scan plus audio-reactive displacement creates expressive motion, but not matching mouth shapes. Accurate speech animation requires facial tracking/rigging or a dynamic capture/reconstruction pipeline. Ordinary video does not automatically provide a volumetric point-cloud sequence. Treat this as a separate scope decision after the static portrait works.

## Technical direction

- Reuse Three.js and the existing orbit, focus, and fallback architecture.
- Sample a portrait mesh or image/depth surface into particles, normalize its bounds, and establish particle correspondence between portrait and constellation targets.
- Use GPU vertex interpolation and procedural displacement for morphs; choose particle counts based on measured device performance.
- Use a synchronized camera timeline, depth-aware glow, restrained noise fields, and subtle particle trails.
- Optional audio response uses an analyser after an explicit sound-on action; audio energy affects particle motion, not a fake claim of lip synchronization.
- Provide fallback imagery/index navigation, keyboard controls, reduced-motion behavior, readable labels, and a visible skip-intro control.
- Keep raw scans and large source videos outside ordinary Git history; decide compression/LFS or asset hosting after inspecting file sizes.

## First milestone

Evaluate a small portrait/capture sample and approve one visual direction. Then build a short portrait-to-constellation sequence with a placeholder head or supplied capture, test it on desktop/mobile, and compare camera timing and motion with a recording of the reference. Leave Version A untouched throughout.
