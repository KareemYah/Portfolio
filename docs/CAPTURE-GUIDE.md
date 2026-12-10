# Version B capture guide

## Before recording everything

Please identify the exact iPad model (Settings → General → About → Model Name) and Insta360 model. Also describe whether the Sheikh Mohammed project is a physical site/object accessible now, a digital design, an artwork, or an archive. These determine the capture method.

A 2021 iPad Pro has rear LiDAR; other iPads from that generation should not be assumed to have it. LiDAR can help with room-scale geometry, but does not guarantee a detailed face or a high-quality Gaussian splat. Scanning/export support depends on the app and device. Do not buy equipment or an app yet.

An Insta360 may supply stitched 360 imagery or conventional reframed video, depending on its model. A panorama captures directions from one location; it does not by itself encode a complete 3D scene. Multi-view 360 reconstruction is possible with suitable workflows but requires handling lens projections, stitching, and camera positions; it is not the default assumption.

## First upload: a small diagnostic batch

1. Sheikh Mohammed: 5–10 existing images and a short note describing the project, your role, why it matters, and what physically exists.
2. If you can visit a relevant physical subject: one short 20–40-second sample moving slowly around a static, textured subject with your regular camera. Move sideways enough to change viewpoint; panning from one spot is not sufficient. Keep the subject still, sharp, and evenly lit. No need for a complete scan yet.
3. If your Insta360 supports 360 capture: one stitched equirectangular JPG/PNG panorama, typically 2:1, at its useful original resolution. Export as 360, not a reframed flat image or little-planet view. Retain the original camera files separately. Do not merely stretch a normal photo to 2:1.
4. Selected artworks: three images with titles and short captions.
5. Portrait: one clear front-facing image. Speaking footage is optional at this stage.

A 360 sample and a perspective sample are separate tests. Send whichever already exists; do not delay the first review to collect every item.

## 01 — Living Portrait

- Frontal portrait, left three-quarter portrait, right three-quarter portrait; neutral expression and matching light/background.
- Frame the full head and shoulders. Use original-resolution files, no beauty filters, and avoid cropped hair or chin.
- Optional 10–20-second introduction: steady camera, quiet room, soft frontal light. Suggested content: your name, the kind of work you make, and one sentence about why you make it. Use your own words; do not read a long script.
- Optional real 3D capture after a sample review: textured GLB or colored PLY; OBJ plus textures is also useful. Keep still while another person moves the camera, if that method is selected. Speak in a separate recording.
- Rigged facial motion is a separate workflow. Do not assume that a still scan will move its mouth correctly from audio.

## 02 — Spatial Atelier

For each of 3–6 works, supply:
- A front-facing, full-resolution image with the complete work visible.
- One optional detail crop and one optional process image.
- Title, year, medium, dimensions if relevant, your role, and a 1–3-sentence caption.
- Optional short MP4/WebM clip, plus a still poster image.

Avoid reflections and strong perspective distortion when photographing flat work. Keep original color; we can make web derivatives later. A scanned room is not required for a designed virtual gallery.

## 03 — Constructed Work

Choose one project first. Supply sketch/initial state, development/wireframe state, and final state of the same subject. Include existing GLB, OBJ, or source-model exports if available. Describe the intended order. Do not export every CAD file until we know which geometry and textures matter.

## 04 — Sheikh Mohammed / Captured Memory

If this is a physical place or object:
- Explain the subject and the viewing path you imagine.
- For a scan trial, use multiple translated viewpoints with generous overlap (roughly 70–80% is a starting target, not a guarantee), steady exposure/focus where available, and slow deliberate movement.
- Prefer static, textured surfaces. Mirrors, glass, glossy surfaces, featureless walls, changing light, and moving people can create reconstruction artifacts.
- Do not rely on a single panoramic station to produce free camera movement. Several panoramic stations can instead become a navigable tour.
- Keep originals. Do not run stabilization/reframing/compression exports intended for social media before preserving capture sources.

If this is a digital project:
- Supply a few renders and any existing model export. An existing model may be more useful than reconstructing rendered images.

If this is a 2D artwork or archive:
- Supply scans/photos, captions, and any source layers. We can build an artistic spatial interpretation, clearly distinct from a measured capture.

For a supplied Gaussian splat, include its originating tool and export type. A .ply extension alone does not identify a Gaussian splat; ordinary point clouds and splat data have different attributes and rendering requirements.

## Export and upload

- Portrait/artwork: original JPG/PNG; do not send only screenshots of photos.
- Standard video: MP4 or MOV; preserve the camera original.
- 360: stitched equirectangular JPG/PNG or MP4, plus original-format notes. Raw .insv may need export through the manufacturer's software before browser use; retain original source files.
- Mesh: GLB preferred, or OBJ with all texture files.
- Point cloud: colored PLY, with a note about scale/orientation and capture source.
- Splat: retain the format produced by the reconstruction tool and name that tool; validate compatibility before conversion.

Use the folder kit, zip a small first batch, and upload it in the chat. Local computer folders do not automatically sync to this cloud environment. If a file exceeds the uploader's displayed limit, send a smaller representative export first and keep the original; do not split or compress blindly.

Do not commit raw footage, high-resolution scans, or private originals to ordinary Git history. Asset hosting/LFS decisions come after we know file sizes and publication needs.
