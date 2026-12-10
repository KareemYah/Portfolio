# Version B — four connected experiences

Status: user selected all four directions on 2026-12-10, with Captured Memory prioritized for the Sheikh Mohammed project and Spatial Atelier for selected artworks. The scenes described below are production specifications, not a claim that the new experiences have been implemented.

Version A remains on branch `version-a`, snapshot tag `version-a-v1`, commit `975ec4750e8001c6f1ac1911c83f2d6a84ad1e95`. Do not amend that snapshot or update its branch during Version B work. The working Version B application currently inherits Version A's tested constellation.

## Art direction

One visual language, four treatments: deep black surroundings, luminous points, tactile surfaces, restrained typography, and deliberate camera movement. Keep the work recognizable and readable. Avoid a universal effect applied indiscriminately to every project.

The constellation remains the connective map. Visitors can enter projects directly without watching the portrait intro. Conventional project pages and an index remain available throughout.

## 01 — Captured Memory (priority)

Assignment: Sheikh Mohammed project. Its medium, setting, story, and assets must be supplied by the owner; do not invent architecture, a client relationship, a commission, or project outcomes.

### Experience

1. A short title and an optional sentence from the creator introduce why this project matters.
2. A field of fragments resolves into a captured subject or space. A slow camera move reveals depth; the user can take control immediately.
3. Discreet hotspots reveal a detail, an archival image, a process note, or an optional narrated memory. Avoid placing long paragraphs inside a moving 3D scene.
4. A deliberate transition opens the full case study. Returning restores the previous view.

### Choose the renderer from the actual media

- Gaussian splat: for a reconstructable physical subject with enough overlapping views. Visitors can move within a tested viewing region. Never imply that reconstruction supplies unseen interiors or reliable views from every angle.
- Photogrammetry mesh: useful when geometry, surface rendering, measurement-like presentation, or particle sampling matters.
- Existing GLB/CAD model: preferable when the project already exists digitally; a synthetic scene is described as a reconstruction or design visualization, not a real-world scan.
- Stitched 360 panorama: immersive look-around from one fixed station, with optional transitions between captured stations. It is not translational 3D or a Gaussian splat.
- 2D layered archive: if only photographs/artwork exist, use explicitly artistic depth layers rather than pretending to have captured a volume.

### Candidate artistic effects

A restrained reveal from fragments; a brief dissolve between source photograph and reconstructed view; sparse handwritten annotations tied to project details; audio ambience only after sound is enabled. Prototype the rendering first, then choose effects that the asset can support. Splat shaders, sorting, and reveal techniques depend on the selected renderer and asset format.

## 02 — Spatial Atelier

Assignment: selected artworks.

### Experience

A quiet virtual exhibition with a few floating panels or sculptural plinths, generous negative space, and soft pools of light. Wheel/drag navigation moves between curated stations; next/previous buttons provide the same route. Clicking an artwork eases the camera into a front-facing inspection view with title, medium, year, and a readable caption. Videos play on request, never all at once.

### Inputs

Start with 3–6 artworks, one high-quality image per artwork, an optional detail crop and process image, and captions. If dimensions are supplied, preserve relative proportions. A scan of the physical room is optional: the gallery itself can be designed in Three.js. Use no invented thumbnails as if they were the user's work.

### Candidate effects

Very subtle paper displacement or relief; a stroke or detail trace that reveals making; a gallery-to-case-study transition where the selected panel becomes the page's cover. Keep color reproduction neutral and allow an undistorted image view.

## 03 — Living Portrait

Assignment: personal introduction, optional and skippable.

### Experience

Particles gather into the creator's likeness. Gentle independent motion creates presence. Optional prerecorded speech influences particle amplitude; captions remain available. On entry, the portrait disperses into the constellation.

### Inputs and limits

One frontal portrait plus two three-quarter views supports an artistic image/depth treatment with limited parallax. A mesh/point-cloud scan supports true spatial sampling. Ordinary video is not a volumetric point-cloud sequence. Accurate speaking facial motion requires tracking/rigging or dynamic reconstruction; audio-reactive particles alone are not lip synchronization.

Keep speaking footage and still-pose scan capture separate. Do not require a specific scanning app until device models and export capabilities are known.

## 04 — Constructed Self / Constructed Work

Assignment: process transitions and projects with useful intermediate stages.

### Experience

A project moves through three legible states: points/gesture → contours/wireframe → finished surface or artwork. A scrub control lets visitors explore the transformation at their own pace. This can bridge the constellation and a case study rather than becoming another mandatory intro.

### Inputs

Use a sketch, a development image or wireframe, and a final image of the same subject. A mesh with meaningful geometry enables true wireframe and surface states. With images only, use an honest composited reveal rather than simulated geometric reconstruction. Document which interpretation is used.

## Shared interaction requirements

- Always-visible return, reset, and conventional index navigation.
- Wheel/pinch zoom with limits; damped camera motion and a way to interrupt programmed flights.
- Sound off initially, explicit sound-on action, captions and pause controls.
- Skip intro; reduced-motion alternatives; keyboard navigation; stable reading states.
- Phone-specific framing and texture/particle budgets determined by measurements.
- Load heavy project media only when entering that project; dispose of textures, buffers, and listeners on exit.
- Low-capability fallback: static image or panorama plus project text. Never label the fallback as volumetric capture.
- No third-party upload of the user's media without destination-specific authorization.

## Production order

1. Review a small Sheikh Mohammed sample and device details. Determine whether a scan, existing model, panorama, or 2D treatment fits the actual project.
2. Build a Captured Memory proof using that sample; test image quality, camera freedom, loading cost, and mobile behavior before a large shoot.
3. Build the Spatial Atelier using 3–6 supplied works.
4. Integrate Living Portrait and Constructed Work as connective transitions, maintaining direct entry and skip paths.
5. Compare the reference opening's framing and timing against a supplied screen recording. Exact parity is not established by the current public-code inspection alone.

## Files and preservation

See CAPTURE-GUIDE.md for device-specific constraints and the starter upload kit. Keep raw recordings/scans outside normal Git history. Review derived web assets before copying them into public/media; never put private originals in public/. Maintain Version A unchanged while iterating on version-b.
