# Version B — a passage through memory

Research and design direction, 11 December 2026. This is a proposal for this portfolio, not a claim that one technique is universally the most beautiful. Official Three.js and MDN documentation was retrieved successfully for the references below. Numerical timings, palette, and artistic choices are design recommendations; performance targets require device testing.

> **14 December update.** Lifta now opens directly on the 3D model. The four-image proposal below is retained for historical reference. See [Lifta viewer](lifta-viewer.md).

## Creative brief in columns

| Visitor experience | Visual and sonic direction | Implementation and acceptance |
| --- | --- | --- |
| Arrive somewhere unfamiliar, quiet, and spacious | A dark indigo field, a distant luminous horizon, faint dust, and an invitation to enter with sound | First interaction offers **Enter with sound** and **Enter silently**. Content remains reachable. Never promise audible autoplay before a gesture. |
| Sense that the universe is alive | Slow depth parallax, distinct clusters, restrained nebula colour, and occasional crossing stars | Keep the existing Three.js particle constellation and perspective fallback. Add sparse meteors that pause with motion controls. Avoid constant bright streaks. |
| Select Lifta and travel there | The selected light becomes a destination; the camera accelerates gently into its region, then settles | Selecting the node routes directly after the flight. No intermediate information card and no second click required. A conventional Index link remains available. |
| Encounter the work immediately | A large photograph or film fills the view, with a short title and minimal interface | Use confirmed project media. Film-derived reconstruction frames must not be presented as Lifta photographs. Loading failure must leave useful project content and navigation. |
| Move through four images by scrolling or swiping | Each image grows toward the viewer, gives way to the next, and reveals another layer of the place | Wheel, touch scrolling, chapter buttons, and keyboard all traverse the same four states. The visitor can reverse direction and leave at any point. Show 01 / 04 progress. |
| Hear an eerie instrumental atmosphere | A low warm drone, slow wavering upper tones, soft stereo movement, and a distant resonant accent | Original Web Audio synthesis avoids dependence on a third-party recording. Persistent mute and level controls; low initial gain; smooth gain ramps; no unexpected restart after mute. |
| Experience the same work comfortably on a phone | Strong images, generous controls, fewer small labels, and less simultaneous movement | Preserve browser pinch zoom outside the dedicated canvas. Use vertical swipes for the image journey, large touch targets, adaptive rendering, and no hover-only action. |
| Choose stillness without losing content | Static star field and discrete image chapters | Honour reduced motion. Replace flight/warp with immediate navigation or a short opacity fade. Keep all imagery, captions, controls, and film access. |

## Technique comparison

| Technique | What it contributes | Cost or failure mode | Recommendation |
| --- | --- | --- | --- |
| Batched `Points` with `BufferGeometry` and a glow shader | Dense stars and soft luminous nodes with a small number of objects | Oversized transparent sprites create overdraw; many CPU updates can stall weaker phones | Reuse the current implementation. Modest background counts and small point sizes; no new mesh per star. [1][2] |
| Curved camera flight with an eased progress parameter | Continuity between the map and a project, rather than an abrupt page cut | Aggressive roll, acceleration, or overshoot can disorient; moving endpoints can cause jitter | Freeze the destination at selection. Ease camera position and look target together; use a small lateral arc and no roll. A `CatmullRomCurve3` can describe the path; `Curve.getPointAt()` provides arc-length sampling if needed. [3][4] |
| Sparse meteor trails | A living atmosphere without distracting from labels | Frequent bright trails compete with the work and can look like a loading effect | One short peripheral event approximately every 5–9 seconds. Disable on reduced motion and when animation is paused. |
| Brief radial/depth streaks during travel | Communicates speed and crossing a threshold | Long tunnels, flashes, or continuous warp effects tire the eye | Use only during the middle of a 1.45–1.7 second flight, fading before arrival. Avoid a white flash. |
| Four depth-separated image planes | An image journey that feels spatial and continuous | Requires real, correctly attributed media; large textures can be expensive; WebGL text is less accessible | Prefer a hybrid: Three.js handles the universe/flight, semantic DOM images handle full-screen chapters with controlled scale and opacity. A plane-based WebGL gallery remains an optional enhancement once assets are ready. `TextureLoader` supports asynchronous texture loading and error callbacks. [5] |
| Multi-pass bloom, distortion, and motion blur | Can make highlights more cinematic | Extra render passes and compounded distortion obscure photographs and cost fill rate | Do not make this the first enhancement. The current glow shader, restrained gradients, and timed transitions can establish the intended character with less complexity. |
| Procedural Web Audio atmosphere | Original, lightweight, infinitely varying sound without downloading music | Audio contexts may be suspended until a user gesture; poor gain choices can be intrusive | Start/resume from the entry click. Use a few oscillators, filtered noise, a soft reverb layer, and persistent user controls. [6][7][8] |

## Composition and timing

### Universe

- Background: near-black ink `#05060c` with very low-contrast violet `#2c244a` and petrol `#17323d` haze. The haze should remain behind the stars and never reduce label contrast.
- Star colour: cool silver `#c4d5ef`; active destination: warm ivory `#eee8d5`. Reserve the warm tone for the destination and progress indicator so selection feels meaningful.
- Use three apparent depth bands: sparse distant fixed stars, the existing interactive constellation, and a few very faint foreground specks. The constellation remains the primary structure.
- Keep titles legible and visually anchored. The universe should not become a field of equally loud labels. Retain the accessible Index as a parallel route.
- Meteors: a thin tail with a small ivory tip, roughly 700–1100 ms per event. Position them away from the main reading area. Do not tie meteor frequency to frame rate.

### Departure and arrival

1. **0–180 ms:** acknowledge selection with a quiet warm halo; prevent duplicate travel actions. Freeze the selected world position for the path.
2. **180–1100 ms:** ease camera and look target inward with a small sideways arc. Fade unrelated labels. Let the star streaks emerge gradually rather than flashing on.
3. **1100–1600 ms:** decelerate. Streaks dissolve. Blend in the first project image and its short title.
4. **Arrival:** allow the image to rest. Show a restrained “Scroll to explore” cue and chapter count. Do not continue camera drift over a photograph while the visitor tries to inspect it.

For reduced motion, omit spatial flight and streaks. Prefer an immediate change or a fade no longer than about 180 ms. MDN explicitly identifies scaling/panning as motion that can be problematic for some visitors. [9]

### Four-image journey

Use one normalized progress value across the four chapters. This keeps wheel, touch, keyboard, chapter buttons, and the progress indicator consistent. Avoid launching independent scroll timelines that can disagree.

For each chapter, give the image a clear resting range, then a small scale increase and crossfade into the next chapter. A restrained starting range is 1.0–1.14 scale; the transition should feel like moving through a memory without cropping away the subject. Test each image's focal point on portrait screens. Captions should be short and remain readable rather than scaling with the image.

Use real vertical scrolling where practical, with a sticky scene driven by scroll progress. Preserve a visible exit back to the universe, and let the final chapter lead naturally into the project information or next project. If wheel events are intercepted for a dedicated experience, release control at the boundaries and keep ordinary navigation available. Do not globally disable touch gestures: `touch-action` determines which gestures the browser handles, and a blanket `none` can interfere with zoom accessibility. [10]

The four recommended image roles are **place**, **detail**, **documentation process**, and **reconstructed interpretation**. These are editorial roles, not claims that matching media is already available. Each must be selected from confirmed project material. Where only the archival reconstruction film is available, build that project's sequence from its own frames and clearly retain its separate identity.

## Sound direction

Create a quiet, original sound bed rather than playing a recognizable commercial track. A suitable starting palette is a soft low D/A drone, a more distant C/E colour, very slow detuning, low-pass filtered air, and a sparse bell-like tone. The musical suggestion is an art direction, not a researched requirement.

Use a small number of sine/triangle oscillators and gentle modulation. A generated impulse response through `ConvolverNode` can add a diffuse reverberant tail; keep a dry signal so the sound retains clarity. `OscillatorNode` and `ConvolverNode` are the relevant Web Audio building blocks. [7][8]

The entry control creates/resumes the audio context within the user's gesture. Sound begins from zero with a smooth ramp. The persistent control should expose the actual on/off state and a volume slider. Handle a rejected `resume()` without breaking the visual experience. A navigation transition may gently open a filter or add a very soft accent, but should not change the user's selected volume. Muting remains authoritative across routes. [6]

When the document becomes hidden, suspend or fade the sound and pause visual work. On return, respect the stored sound choice and actual audio-context state; do not assume the browser will resume automatically. The Page Visibility API provides the relevant visibility events. [11]

## Performance and verification

- Reuse buffers and typed arrays rather than constructing objects for every star on every frame. `BufferGeometry` stores positions, colours, and custom attributes in buffers for the GPU. [2]
- Keep device pixel ratio capped. The existing maximum of 2 is a reasonable upper limit; consider 1.5 for the mobile scene if profiling shows excessive fill cost. This is a project recommendation, not a universal threshold.
- Preload the first confirmed project image before committing the flight. Load the next image during the resting part of the current chapter. Provide a visible, useful fallback if an image fails.
- Avoid decoding multiple large videos together. Keep the supplied film playable with native controls and pause it on route exit.
- Dispose geometries, materials, textures, animation frames, event listeners, and observers on route exit. A second visit must not create a second audio graph or a duplicate canvas.
- Verify mouse wheel, touch swipe, chapter buttons, reverse navigation, browser Back, direct project URLs, reduced motion, keyboard access, muted state, and rejected audio startup.
- Verify at 320 px and 390 px widths as well as desktop. Measure frame timing on an actual target phone before promising a frame rate. Headless browser timing is not a substitute for device profiling.
- Retain the `/Portfolio/` asset base and the preserved Version A deployment.

## Execution prompt

> Design and implement Karim Yehia's portfolio as a cinematic passage through places and memory. Begin with a quiet cosmic atmosphere and an optional original, eerie instrumental soundscape activated by the visitor. Animate a restrained constellation with depth, slow parallax, and occasional crossing stars. Selecting Lifta must initiate a continuous camera journey into its own world, without opening an information card. On arrival, foreground confirmed project imagery in a four-chapter, full-screen sequence: wheel scrolling, touch swipes, keyboard controls, and chapter buttons move through the same visual progression, with gentle depth and dissolves. Preserve image detail and source identity; never relabel another project's footage as Lifta. Keep sound controls persistent, motion optional, and navigation clear. Use the current Three.js architecture where it supports this direction, retain a useful fallback, test mobile and reduced-motion behaviour, preserve Version A, and verify the GitHub Pages build. The work itself—photographs, films, models, and testimony—must remain the centre of the experience.

## Verified references

1. Three.js, **Points**: https://threejs.org/docs/pages/Points.html — point-cloud object accepting geometry and material.
2. Three.js, **BufferGeometry**: https://threejs.org/docs/pages/BufferGeometry.html — buffered geometry attributes and lifecycle APIs.
3. Three.js, **CatmullRomCurve3**: https://threejs.org/docs/pages/CatmullRomCurve3.html — smooth 3D spline through control points.
4. Three.js, **Curve**: https://threejs.org/docs/pages/Curve.html — curve sampling, including normalized arc-length sampling.
5. Three.js, **TextureLoader**: https://threejs.org/docs/pages/TextureLoader.html — asynchronous image texture loading and failure handling.
6. MDN, **Web Audio API best practices**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices — gesture-based context startup, `resume()`, and play/mute/volume controls.
7. MDN, **OscillatorNode**: https://developer.mozilla.org/en-US/docs/Web/API/OscillatorNode — periodic waveform source.
8. MDN, **ConvolverNode**: https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode — convolution using an impulse response.
9. MDN, **prefers-reduced-motion**: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion — respecting reduced-motion preferences.
10. MDN, **touch-action**: https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action — coordination of browser and application touch gestures.
11. MDN, **Page Visibility API**: https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API — reacting to visible/hidden state.

No paid plugin, additional MCP, or new Three.js dependency is required for these recommendations.
