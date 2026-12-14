"""Build Lifta study plates from the original, consistently formatted PDF sets.

Run from the repo root with Python, PyMuPDF 1.26 and Pillow.
The input directory can contain subfolders, including one per upload.
Originals stay outside the served tree. The page geometry is specific to these sets.
"""
import argparse
import json
import re
from pathlib import Path

import pymupdf as fitz
from PIL import Image, ImageChops

# Measured in PDF points, top-left coordinates. Preserve the full drawing frame.
FRAME = fitz.Rect(32, 32, 2268, 1696)
STRIP = 2270
SIZE = (2592, 1728)
DEST = Path("public/docs")

def frame(model, number):
    # The site plan for 07 places an elevation callout above the printed border.
    if (model, number) == (7, 1):
        return fitz.Rect(32, 0, 2268, 1696)
    return FRAME

def titles(model):
    plans = {
        1: ["Basement plan", "Floor plan"],
        3: ["Site plan", "Level 1 plan", "Level 2 plan", "Level 3 plan", "Level 4 plan"],
        4: ["Site plan", "Levels 1 & 2", "Levels 3 & 4"],
    }.get(model, ["Site plan", "Floor plan", "Roof plan"])
    elevations = {
        1: ["North & south", "East & west"],
        2: ["North & east", "South & west"],
    }.get(model, ["East & north", "South & west"])
    sections = {
        1: ["Sections A & B", "Sections C, D & E"],
        3: ["Section A", "Section B", "Section C", "Section D"],
        4: ["Section A", "Sections B & C"],
        6: ["Sections A & B"],
    }.get(model, ["Sections A & B", "Sections C & D"])
    groups = [
        (0, "Plans", plans), (1, "Elevations", elevations), (2, "Sections", sections),
        (3, "Areas", ["Area plan & schedule"]),
        (4, "Spatial studies", ["Axonometric view", "Material study", "Point cloud"]),
    ]
    return [dict(code=f"A{group}{i:02}", group=category, title=title)
            for group, category, names in groups for i, title in enumerate(names, 1)]

def raster(page, scale, clip=None):
    pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), clip=clip, annots=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)

def prepare(file, model):
    data = titles(model)
    out = DEST / f"LIFTA_{model}.pdf"
    plates = DEST / f"LIFTA_{model}"
    plates.mkdir(parents=True, exist_ok=True)
    expected = []
    with fitz.open(file) as doc, fitz.open() as clean:
        assert len(doc) == len(data) + 1, file
        # Omit the cover. Redact first so that the original text, images and
        # title block cannot be recovered by undoing the visible page crop.
        for i, sheet in enumerate(data, 1):
            page = doc[i]
            assert (int(page.rect.width), int(page.rect.height)) == SIZE
            words = page.get_text("words")
            assert sheet["code"] in [w[4] for w in words if w[0] > STRIP], (file, i, sheet)
            assert all(w[0] > STRIP or w[2] < STRIP for w in words)
            expected.append([w[4] for w in words if w[2] < STRIP])
            page.add_redact_annot(fitz.Rect(STRIP, 0, page.rect.width, page.rect.height), fill=None)
            page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_PIXELS,
                                  graphics=fitz.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED)
            assert [w[4] for w in page.get_text("words")] == expected[-1]
        for i, sheet in enumerate(data, 1):
            area = frame(model, i)
            target = clean.new_page(width=area.width, height=area.height)
            target.show_pdf_page(target.rect, doc, i, clip=area)
        clean.set_toc([[1, sheet["code"] + "  " + sheet["title"], i] for i, sheet in enumerate(data, 1)])
        clean.set_metadata({"title":f"Lifta {model:02} | Architectural drawings",
                            "subject":"For study only. Unsuitable for construction or permitting."})
        clean.save(out, garbage=4, clean=True, deflate=True, use_objstms=1)
    # Independent reopen. Compare the rendered frame and the full text to the
    # drawing area of the original, and check for any retained outside objects.
    with fitz.open(file) as source, fitz.open(out) as check:
        for i, page in enumerate(check):
            sheet = data[i]
            assert [w[4] for w in page.get_text("words")] == expected[i]
            assert not any(img[2:4] == (731, 587) for img in page.get_images())
            assert not page.get_links()
            assert not re.search(r"[\u0600-\u06ff\ufb50-\ufeff]", page.get_text())
            before = raster(source[i+1], .5, frame(model, i+1))
            after = raster(page, .5)
            changed = sum(ImageChops.difference(before, after).convert("L").histogram()[30:])
            assert changed < before.width*before.height*.001, (model, i+1, changed)
            # Leave the outer technical frame in the PDF, trim it from the web plates.
            plate = raster(page, 1, fitz.Rect(6, 6 if (model,i)!=(7,0) else 0, 2226, page.rect.height-6))
            plate.save(plates / (sheet["code"]+".webp"), quality=91, method=4)
            plate.thumbnail((220, 164), Image.Resampling.LANCZOS)
            plate.save(plates / (sheet["code"]+"-thumb.webp"), quality=88)
            sheet["text"] = " ".join(page.get_text().split())
        (plates/"index.json").write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n")
    print(f"{out}   {len(data)} sheets   {out.stat().st_size:,} bytes   verified", flush=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--model", type=int, choices=range(1,9))
    args = parser.parse_args()
    for n in ([args.model] if args.model else range(1,9)):
        [file] = args.directory.rglob(f"LIFTA {n}.pdf")
        prepare(file, n)
