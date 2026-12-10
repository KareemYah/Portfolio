# Kerago reference inspection

Inspected in cloud Chrome on 2026-12-08:
- https://kerago.co/
- https://kerago.co/about/
- https://kerago.co/work/
- https://kerago.co/work/bangkok-bank-design-system/

## Verified visual observations

The home page presents a black background, white/gray type, blue primary action, and a connected-node navigation list. It explicitly reports that the browser cannot render its 3D constellation and displays a fallback. The full 3D scene, camera motion, and AI interaction have NOT been verified.

About, Work, and the Bangkok Bank case study load successfully. They use a pale gray canvas, oversized black sans-serif headlines with tight spacing, generous margins, and a persistent top navigation. The navigation includes Work, Services, Talks & workshops, About, a Spec view toggle, and a pill-shaped Book an audit action.

Blue design-spec annotations are visible around headings, including corner handles, labels, and dimensions. The toggle's behavior has not yet been tested.

Work uses large rounded project images followed by client/category metadata and a large linked project title. Clicking the first image opens a dedicated case-study route. The case-study introduction uses breadcrumbs and an oversized multiline headline.

## Still to inspect

- Full 3D home experience on a graphics-capable browser
- Hover states, transitions, camera movement, and AI behavior
- Mobile layouts
- Remaining case-study sections and Spec view toggle behavior

A local graphics-capable Chrome session or a user-provided recording can supply the missing 3D visual reference. Cloud development can continue here; no additional plugin is required for the observed pages.

## Public client implementation inspection (2026-12-08)

Inspected the JavaScript asset referenced by the home page to identify interaction mechanics, without incorporating its source or assets into the portfolio. Evidence: a perspective camera with 50-degree field of view; bounded exponential wheel zoom; spherical orbit coordinates; focus transitions that move both camera and look target; nodes, edges, dust, satellites, and a bloom pass. The reference also manages label visibility, pointer drag thresholds, and reduced motion.

The portfolio now implements an original Three.js network with a perspective camera, damped orbit/zoom, seven clusters, node focus flights, traveling particles, depth-scaled glow, mobile pinch, and reset controls. Its Canvas fallback shares the spatial model and camera rather than replacing it with a static diagram. No reference AI/voice backend or assets were copied. Exact appearance and timing remain unverified against a fully rendered reference scene.
