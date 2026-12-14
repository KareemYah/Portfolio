# Lifta viewer · Version B

14 December 2026 · Production build for `/Portfolio/` · [Setup and controls](../README.md#lifta-architectural-viewer)

## Integration

The existing Vite application uses plain JavaScript, Three.js, CSS, local DM Sans and Manrope fonts and hash routing. Selecting Lifta from the constellation, Index, Work or Documentation opens the full-screen viewer in Orbit mode. `#/work/lifta` resolves to `#/work/lifta/models/1` without adding a history entry. The arrow returns to the originating view, with Work as the default for an external link. Leaving the viewer disposes its canvas. Model numbers follow the upload names. The orientation dial is relative to the model axes.

## Matterport tours

The optional `matterportId` in each model record follows the owner's mapping. OpenVL's Matterport titles use different house numbers. Model 01 maps to House #6, 02 to #4, 03 to #1, 04 to #7, 05 to #8, 06 to #9, 07 to the Lifta village tour and 08 to #10. The village tour includes Arabic room labels supplied by the host.

Only the tour action or a direct `#/work/lifta/models/{id}/tour` link mounts an iframe. The embedded player uses `play=1` and `title=0` to start the selected space while keeping the portfolio model label. The external link retains the original URL. The parent viewer stops camera updates during the tour and discards the iframe on close or navigation. The 3D model button works even when focus is inside Matterport, where the host may handle Escape.

## Model preparation

The original models remain unchanged in the local, untracked `assets-source/` directory. [The manifest](lifta-models.json) records SHA-256 checksums, geometry counts and bounds measurements. The glTF Transform script removes unused UVs from these untextured models, flattens the hierarchy, joins compatible geometry, welds vertices and applies Meshopt compression with 16-bit positions and 12-bit normals. It decodes the output and compares bounding boxes.

| Lifta | Original bytes | Web bytes | Saved | Triangles | Primitives before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 | 7,479,384 | 1,139,140 | 84.8% | 253,297 | 39 → 1 |
| 02 | 2,659,908 | 417,344 | 84.3% | 43,264 | 31 → 1 |
| 03 | 8,633,008 | 1,228,516 | 85.8% | 264,474 | 163 → 1 |
| 04 | 2,385,144 | 352,892 | 85.2% | 65,395 | 62 → 1 |
| 05 | 741,712 | 100,476 | 86.5% | 22,483 | 45 → 1 |
| 06 | 4,065,976 | 588,872 | 85.5% | 82,133 | 19 → 1 |
| 07 | 1,695,904 | 241,700 | 85.7% | 47,649 | 50 → 1 |
| 08 | 717,768 | 106,024 | 85.2% | 19,425 | 42 → 1 |
| **Total** | **28,378,804** | **4,174,964** | **85.3%** | **798,120** | **451 → 8** |

Triangle counts matched for all eight buildings. Counts include repeated placements. Vertex counts went from 716,649 to 701,097. The largest change to an outer bounding coordinate was 0.465 mm. This check does not establish surveying accuracy. Keep the originals for engineering use.

## Rendering and load budget of the initial 3D release

The initial viewer assets total **1,745,388 bytes** before transfer compression. This estimate sums HTML, favicon, entry and viewer scripts and styles, renderer and crease workers, all WOFF2 fonts and eight WebP thumbnails in the Pages build. The 3 MB target excludes the model itself. The separate single-file offline preview embeds all eight models up front.

The site requests the selected GLB first, then conditionally fetches one neighbor after rendering. Walk collision code loads on demand. The drawing interface and PDF.js load separately. Each current building has one opaque surface draw per main pass. Outlines and shadows add work. The scene uses instanced grid marks, frustum culling, a pixel ratio cap of 2, adaptive resolution and effects, and a render worker with a main-thread fallback.

### Lighthouse 13.8.0 before drawing integration

The production server was tested at `/Portfolio/#/work/lifta/models/1` in cloud Chromium.

| Profile | Performance | Accessibility | Best practices | SEO | LCP | Blocking time | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 98 | 100 | 100 | 100 | 1.1 s | 0 ms | 0 |
| Mobile | 77 | 100 | 100 | 100 | 5.6 s | 120 ms | 0 |

Mobile loading remains the main performance limitation. CLS is rounded as displayed by Lighthouse. Software WebGL in this environment cannot establish sustained 60 fps on a mid-range laptop or 30 fps on a physical phone.

## Original viewer checks

- `npm run models:check` verified eight source hashes, optimized GLBs, extensions and thumbnails.
- `PORTFOLIO_TEST_BASE=/Portfolio npm run test:viewer` passed 21 tests. The browser matrix covered 8 buildings × 3 modes × 2 viewports (1440 × 900 desktop and 390 × 844 touch). There were no console errors, uncaught exceptions or failed asset responses in those runs. Tested interactions included mouse and touch movement, wireframe, switching, reset, the original language toggle, Escape and navigation history. Pointer lock and double-click focus also passed separate checks.
- Walk uses a 1.7 m eye height and a BVH collision capsule. Tests covered walls, sliding, long frames, corners, stairs, gravity, overhead clearance and walks on every optimized building. No clipping appeared on the tested paths. This coverage cannot rule out every path through gaps in the original geometry. Fly deliberately passes through surfaces.
- `PORTFOLIO_TEST_BASE=/Portfolio npm test` passed all 15 existing portfolio tests on the Pages build.

## Engineering drawings

The eight user-provided PDFs had 98 pages, including eight supplier covers. The public sets contain 90 sheets. See `scripts/prepare-drawings.py` for the fixed page geometry, redaction, link removal, regenerated metadata, thumbnails and content checks. The original technical drawings include plans, elevation views, sections, room areas and spatial studies. The site plan for model 07 retains extra space above the frame for the A101 callout.

| Model | Sheets | Sections marker opens |
| --- | ---: | --- |
| 01 | 10 | A201 · Sections A & B |
| 02 | 11 | A201 · Sections A & B |
| 03 | 15 | A202 · Section B |
| 04 | 11 | A201 · Section A |
| 05 | 11 | A201 · Sections A & B |
| 06 | 10 | A201 · Sections A & B |
| 07 | 11 | A201 · Sections A & B |
| 08 | 11 | A201 · Sections A & B |

The interface now uses English only. Each marker links a building to its section sheets. It does not claim to locate a surveyed section cut. The web reader preserves a zoomable full-page view and can load additional PDF detail. The offline viewer embeds the 90 web plates. Its download links use the adjacent cleaned PDFs.
