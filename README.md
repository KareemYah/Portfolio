# Karim Yehia — Portfolio

Version B connects digital documentation, curation and museology, and selected artworks through a Three.js constellation, an interactive architectural viewer and conventional project navigation. Built with Vite, JavaScript, CSS and an original Web Audio soundscape; fonts and selected project media are bundled locally.

Version B is published at [kareemyah.github.io/Portfolio](https://kareemyah.github.io/Portfolio/). Version A remains available at [Portfolio/version-a](https://kareemyah.github.io/Portfolio/version-a/), on branch `version-a`, and at tag `version-a-v1`.

The Version B snapshot before the galaxy and sound upgrade is tagged `version-b-before-galaxy` (`8772a59`) and archived at [Portfolio/version-b-1](https://kareemyah.github.io/Portfolio/version-b-1/).

## Spatial experience

- Choose **Enter with sound** or **Enter quietly**. The original synthesized score starts only after an explicit sound gesture; mute and volume stay available across routes. Hidden pages suspend audio. Returning to the site never implies permission to autoplay.
- Selecting a constellation node makes a short camera flight directly into its destination. Escape or Reset cancels the flight. Crossing meteors and nebula light share the existing pause control.
- Lifta opens on the village survey. The house index and all eight individual models also have direct links.
- The project collection and case studies include captioned OpenVL photographs; the supplied archival-reconstruction film retains playback, scrubbing and its particle treatment.

`docs/EXPERIENCE-MASTER-PROMPT.md` records the owner's brief in columns and the execution prompt. `docs/SPATIAL-ART-DIRECTION.md` records the research and official technical references.

## Lifta village survey

[Explore Lifta](https://kareemyah.github.io/Portfolio/#/work/lifta) from Work, Documentation, the home index or the constellation. The headline controls let visitors turn on a soundscape of synthesized wind and tones or open **Field note** to compare two OpenVL photographs of the same façade. Both photographs load on demand. The portfolio and Lifta share a single audio context and mute state.

- **Points / Image** reveals a WebGL study sampled from the village cover. Reduced motion skips the entrance. A still image remains available without WebGL.
- **Explore the village** opens a zoomable image. Pan with a drag, the arrow keys or the small overview. Zoom with the wheel, buttons or plus and minus. **Explore 3D in Nira** opens the [measured survey](https://openvl.nira.app/a/zAANKHONT7yhUbLhQpMHwQ/1) in its own tab for first-party storage access. Streaming requires a network connection.
- **[Eight houses](https://kareemyah.github.io/Portfolio/#/work/lifta/houses)** opens the house index. Select a render to open the corresponding 3D model. The index avoids placing map pins without verified survey coordinates.

The app loads the survey module in `src/lifta/` on demand. Its styles and SVG symbols are scoped to the survey. The house index uses the IDs in `src/data/models.json`. Only house selection loads the model viewer.

## Lifta architectural viewer

[Open Model 01](https://kareemyah.github.io/Portfolio/#/work/lifta/models/1) to go directly to the building. [Sections A & B](https://kareemyah.github.io/Portfolio/#/work/lifta/models/1/drawings/5) open inside the same site. The direct route is `#/work/lifta/models/1`. Changing the number selects a different building. The selected model loads on entry to the viewer. One neighbor is fetched after the first frame, unless the tab is hidden or data saving or a 2G connection is detected. Ordinary portfolio routes do not load the GLBs. The model picker updates the current link in place. The back arrow returns to the selected house in the index. The wordmark at the top of the survey returns to the originating portfolio view or to Work for direct visits.

Install with Node 22.13+ or Node 24 and `npm ci`. Start the local server with `npm run dev`. A direct viewer visit starts silently.

| Mode | Controls |
| --- | --- |
| Orbit | Drag to orbit, right-drag to pan, wheel to zoom. On touch, drag with one finger and pan or pinch with two. Double-click or double-tap a surface to focus. Arrow keys rotate and plus/minus zoom. |
| Walk | WASD moves, Shift runs. Click inside to lock the pointer. Drag to look where locking is unavailable. On touch, move the left stick while dragging elsewhere to look. |
| Fly | WASD flies in camera space. Q descends and E ascends. Z and X roll. Scroll or use plus/minus to change speed. Touch uses the stick, drag and vertical arrows. |

Escape leaves first person. If Drawings is open, Escape closes it first. R or Reset returns to the initial orbit. The scale bar indicates metres at the orbit target. The dial indicates model orientation, without claiming geographic north. The interface, sheet index and drawing annotations are in English. Previously stored language settings are ignored.

### Virtual tours

All eight Lifta models have a virtual tour, marked by a gold panorama symbol on each thumbnail. Select the model and choose **Virtual tour** beside **Drawings**. Choose **3D model** to return to the same view. The top-right link opens the original Matterport tour in a separate tab.

Copy the address while a tour is open to share it directly, for example [Model 02](https://kareemyah.github.io/Portfolio/#/work/lifta/models/2/tour). A direct tour link defers the building download until someone returns to 3D. Regular model links make no requests to Matterport until the tour opens.

To add a tour, put the case-sensitive value of the Matterport URL's `m` parameter in the model's optional `matterportId` field in [models.json](src/data/models.json). Omit the field to hide the tour button. Run `npm run models:check`, update the tour expectations in `tests/viewer.test.mjs`, and verify the public embed in a browser. Matterport’s original titles have a separate numbering scheme.

### Add a building

1. Place a static, Y-up GLB in `assets-source/`, for example `assets-source/LIFTA_9.glb`. Retain the source transforms so glTF metres are correct. Keep raw files outside `public/`.
2. Add a record to [src/data/models.json](src/data/models.json). Use a unique positive integer ID and set `glb` and `thumbnail` to matching paths relative to `public/`. The first item sets the first tile. In the example below remove the PDF and hotspot entries until the file exists.
3. Run `npm run models:optimize` then `npm run models:thumbnails`. The thumbnail script uses local Chromium, creates 672 × 432 WebP renders for the house index and renders the first model at 1344 × 864 for the Work page (`public/models/LIFTA_cover.webp`). Override `CHROMIUM_PATH` if needed. These commands regenerate derivatives for every configured record. [The size manifest](docs/lifta-models.json) includes SHA-256 checksums of the untouched originals.
4. Review the result. `view` is the initial azimuth and elevation in degrees. The viewer applies node transforms, centers X and Z on the bounds and moves the lowest Y to zero. Optional `entry` is a feet position in this normalized coordinate frame. Omit it for automatic placement. For topographic models, verify entry on an actual accessible surface. The solver checks clearance before use.
5. Run `npm run models:check`, `npm run build` and `npm run test:viewer`. Update the expected ID list in the regression test when intentionally changing the eight-building collection.

```json
{
  "id": 9,
  "title": "Model 09",
  "glb": "models/LIFTA_9.glb",
  "thumbnail": "models/LIFTA_9.webp",
  "view": [32, 25],
  "pdfs": [
    {"label": "Ground floor plan", "file": "docs/LIFTA_9-plan.pdf"}
  ],
  "hotspots": [
    {"position": [2.2, 1.85, 3.6], "label": "Entrance", "pdf": 0, "page": 2}
  ],
  "notes": ""
}
```

### Explore the drawings

Choose **Drawings** to open the first plan for the current building, or choose **Sections** on its surface in Orbit mode. A direct link such as `#/work/lifta/models/1/drawings/5` opens the fifth sheet in the cleaned set. The address follows sheet changes. Select a thumbnail or use the arrow keys. Search matches drawing names, codes and technical text. Zoom with the wheel, pinch, double-click, or use the controls. Drag to pan. Press 0 to fit the page. Choose **3D model** or press Escape to close.

Eight PDFs contain 90 sheets. The original covers and supplier information are excluded. Each web index loads on demand with its own WebP thumbnails. Normal browsing loads only the selected plate at full preview resolution. Deeper zoom uses PDF.js to render finer detail. **Download PDF** saves the complete cleaned set for the selected building.

The public sets are for study only. Raw uploads stay outside the published site and repository. The web build works directly from the optimized models and cleaned drawings. Restore the original GLBs in the ignored `assets-source/` directory before rerunning the optimizer.

### Add engineering drawings

Copy approved PDFs into `public/docs/`. Put each file into the correct model’s `pdfs` array. Use paths like `docs/LIFTA_1-plan.pdf` with the exact filename spelling. Multiple PDFs are supported. Without an index, the viewer renders pages using PDF.js. An indexed set uses an optional `index` path like `docs/LIFTA_1/index.json`. The index contains the ordered sheet codes, groups, names and extracted text. Each code corresponds to a WebP plate and a smaller `-thumb.webp` in that folder. In a hotspot, `pdf` starts at zero and `page` starts at one. Position the marker on or slightly outside the surface in normalized metres. Markers obscured by geometry are hidden. The example coordinates above are illustrative.

`npm run models:check` validates file presence and signatures, indexes, coordinate formats and optimized model hashes. When `assets-source/` is present, it also verifies the original model hashes. Confirm page content and placement visually. Rebuild after editing the JSON or adding documents. PDF.js, its worker and supporting data load from the site on demand. Search requires a text layer. Scans may need OCR. Any files put under `public/` are downloadable when the site is published.

The preparation script is specific to the eight original sets. To reproduce the derivatives install PyMuPDF 1.26 and Pillow, then run `python scripts/prepare-drawings.py /path/to/originals`. Keep those original files outside the served site. The script expects filenames such as `LIFTA 1.pdf`, checks the known title-block geometry and compares the result with the input. It overwrites the derivatives. Other layouts need their own measurements and review.

### Architecture and QA

The route dynamically imports `src/viewer/index.js`. Presentation lives in `ui.js` and `viewer.css`. The rendering code uses an OffscreenCanvas worker when available and a main-thread WebGL 2 fallback. `navigation.js` uses OrbitControls and first-person controls. `walk.js` handles the BVH, gravity and capsule contacts. `documents.js` renders the drawing index and viewer. `pdf.js` loads the PDF engine on demand. See [viewer QA](docs/lifta-viewer.md) for measurements and [the changelog](CHANGELOG.md) for this release.


## Develop and preview

Requires Node.js 22.13+ (validated with Node 24).

```sh
npm ci
npm run dev -- --strictPort
```

The server binds to `0.0.0.0:3000`. The Cloud environment must have an HTTP preview on port 3000 for an owner-accessible link. `vite.config.js` allows the verified hostname for this environment; update that explicit hostname if the environment changes. It does not allow arbitrary hosts. Cloud-local localhost links only work inside the Cloud computer.

`npm run build` creates a root-based `dist/`; `npm run preview` serves that build. Use the Pages build below for the public site.

## GitHub Pages

Pages publishes the root of `gh-pages`, with no custom domain. The project URL requires the `/Portfolio/` base path:

```sh
npm run build:pages
PORTFOLIO_TEST_BASE=/Portfolio npm test
PORTFOLIO_TEST_BASE=/Portfolio npm run test:viewer
```

Vite rewrites bundled assets for this base, and project media URLs use `import.meta.env.BASE_URL`. Navigation uses hash routes, so direct project links do not require server rewrites.

To publish, copy `dist/` into a separate checkout of `gh-pages`, retain `.nojekyll`, commit, and push normally. Preserve `version-a/`, `version-b-1/`, `version-b/`, `media/` and the existing hashed files in `assets/`: the archived Version A page still uses those root assets. Do not use a clean deployment that deletes the archive or old assets. No automatic source-branch deployment is configured.

The original Version A Pages snapshot is commit `c14fbcc77f97a4ebcfa3ad93c9177ba3c272c2ad`; its history is retained for rollback. Source Version A is commit `975ec4750e8001c6f1ac1911c83f2d6a84ad1e95`.

## Validate

```sh
npm run build
npm test
```

Tests use Playwright with `/usr/bin/chromium` (override with `CHROMIUM_PATH`). The suite starts its own production preview on port 3001. It covers curated navigation, mobile layout, keyboard access, reduced motion, camera flight/cancellation, zoom/orbit/reset, touch pinch, WebGL context recovery, direct Lifta entry, viewer exits, photograph decoding, film playback/seeking, particle controls, sound entry/mute/volume, process disclosures, and the preview-host boundary. Screenshots are written to ignored `test-results/`.

## Content and evidence

`src/content.js` holds the profile, three practice areas, and selected project introductions. Source-backed organizational project descriptions do not establish personal authorship of every output. Keep personal responsibilities and collaborator credits explicit.

- `docs/PRACTICE-RESEARCH.md`: public-source ledger, supported facts, access limits, and uncertainties.
- `docs/PROJECT-INVENTORY.md`: project selection, roles, methods, source links, and missing material.
- `docs/RIJKSMUSEUM-MEMORY-STUDY.md`: the forensic film and the portfolio's wider philosophy.
- `docs/MEMORY-ASSET-PROVENANCE.json`: metadata and hashes for supplied media derivatives.
- `docs/LIFTA-MEDIA-PROVENANCE.json`: four genuine views from three published OpenVL assets, including the two states of a photographic comparison.
- `docs/PROJECT-MEDIA-PROVENANCE.json`: six project/venue-specific photographs selected from OpenVL's official presentation.
- `docs/PROFILE-MEDIA-PROVENANCE.json`: the explicitly identified OpenVL portrait, retained at its modest native size.

The selected cases are Lifta, the archival reconstruction film, Visualising Saffuriya, Sheikh Mwanis, FRAMELESS London, and an introduction to the separate grandmother-memory project. The former demo projects have been removed. Selected Artworks intentionally contains no invented works.

## Routes and interaction

- `#/`: spatial constellation and accessible Index.
- `#/work`: curated project collection.
- `#/practice/documentation`, `#/practice/curation`, `#/practice/artworks`: practice areas.
- `#/work/lifta` opens the village survey, with its index at `#/work/lifta/houses`. Links to individual models, tours and drawing sheets work independently.
- `#/work/archival-reconstruction`: “Reconstructing absence,” supplied film and particle study.
- `#/work/a-place-remembered`: the separate grandmother-memory project introduction.
- `#/work/<slug>`: other case narratives, process disclosures, credits and sources.
- `#/memory`: compatibility alias for the archival film study.
- `#/about`, `#/contact`: biography, philosophy, interview, and public links.

Drag to orbit the constellation, wheel/pinch to zoom, and select a node for a destination flight. Keyboard controls: arrow keys rotate, +/− zoom, 0 resets, Escape cancels a flight. The Index provides ordinary links. Motion can be paused; reduced-motion preferences are respected. Scene renderers, listeners and film playback are released on route changes; the soundscape is mounted once and remains separately controllable.

## Media boundaries

The supplied `take-1.mp4` is a four-second silent reconstruction film. Its particle treatment is derived from an image, not the underlying 3D model. It has not been assigned to Lifta, Sheikh Mwanis or the grandmother project. The Rijksmuseum interview informs the broader philosophy; it is not evidence identifying the film's subject.

`Recreation.zip` exceeds the attachment transfer limit of 32 MiB and remains unreviewed. The Windows folders `D:\PORTFOLIO-WEBSITE` and `D:\LIFTA_MUHAMMED` are not mounted in Cloud. No grandmother recording, selected artwork, or source 3D model from those locations is included yet. Selected, explicitly identified public OpenVL photographs are bundled with provenance and credit. No individual photographic authorship or blanket reuse license is asserted.

The village cover comes from the OpenVL Nira survey preview. The point effect uses its image pixels. The two field note photographs and the survey cover are credited in `docs/LIFTA-MEDIA-PROVENANCE.json`.

Personal LinkedIn returned HTTP 999. The public OpenVL company page, official website, project narrative, exhibition programme and Rijksmuseum interview provided the available research. Exact individual production credits, the relationship of “Sheikh Mohammed” to the other projects, and selected media remain to be confirmed.

The implementation is original and inspired by the reference site's spatial interaction; exact visual parity has not been established. No backend, analytics, AI chat, or form submission is connected.
