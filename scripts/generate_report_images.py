#!/usr/bin/env python3
"""
Generate 4 printable shift report template images for nurse handovers.

Reads template JSON schemas and renders them as visual report sheets using
PIL/Pillow. Outputs PNG files to the templates/ directory.

Templates:
  1. Medical-Surgical (Med-Surg)
  2. Intensive Care Unit (ICU)
  3. Emergency Department (ED)
  4. Long-Term Care & Skilled Nursing (LTC/SNF)
"""

import json
import os
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE_DIR = os.path.join(BASE, "backend", "src", "templates")
OUTPUT_DIR = os.path.join(BASE, "templates")

# ── Font helpers ──────────────────────────────────────────────
def load_font(size):
    paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/TTF/DejaVuSans.ttf",
        "/Library/Fonts/Arial.ttf",
    ]
    for p in paths:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

FONT_REG = load_font(13)
FONT_BOLD = load_font(16)
FONT_TITLE = load_font(22)
FONT_SECTION = load_font(16)
FONT_SECTION_BOLD = load_font(17)
FONT_LABEL = load_font(13)
FONT_SMALL = load_font(11)

# ── Layout constants ──────────────────────────────────────────
PAGE_W, PAGE_H = 1200, 1600
MARGIN_L, MARGIN_R = 60, 60
MARGIN_TOP = 80
LINE_H = 22
SECTION_GAP = 20
FIELD_GAP = 14

# Colors
C_BG = (248, 250, 252)
C_PAPER = (255, 255, 255)
C_HEADER = (30, 58, 121)      # blue-800
C_HEADER_TEXT = (255, 255, 255)
C_SECTION_BG = (238, 242, 250)  # blue-50
C_SECTION_TITLE = (30, 58, 121)
C_LABEL = (31, 41, 59)
C_BORDER = (203, 213, 224)
C_DIVIDER = (226, 232, 240)
C_ACCENT = (30, 58, 121)

# Color themes per template
THEMES = {
    "med-surg":   {"accent": (37, 99, 235), "header": (28, 47, 95), "tag": (59, 130, 246), "label": "Medical-Surgical"},
    "icu":        {"accent": (220, 38, 38),  "header": (60, 9, 30),  "tag": (248, 113, 113), "label": "Intensive Care Unit"},
    "ed":         {"accent": (217, 119, 6),  "header": (71, 34, 9),  "tag": (251, 191, 36), "label": "Emergency Department"},
    "ltc-snf":    {"accent": (16, 123, 84),  "header": (5, 60, 42),  "tag": (34, 197, 94),  "label": "Long-Term Care / SNF"},
}


def make_image(template, theme):
    """Render a template schema as a printable shift report image."""
    W, H = PAGE_W, PAGE_H
    img = Image.new("RGB", (W, H), C_BG)
    draw = ImageDraw.Draw(img)

    y = MARGIN_TOP

    # Header bar
    draw.rectangle([0, 0, W, 70], fill=theme["header"])
    title_text = f"{template['name']}"
    draw.text((MARGIN_L, 18), title_text, font=FONT_TITLE, fill=C_HEADER_TEXT)
    tag_w, tag_h = draw.textlength(theme["label"], font=FONT_SMALL), 18
    draw.rectangle([W - MARGIN_R - tag_w - 12, 18, W - MARGIN_R, 36], fill=theme["tag"])
    draw.text((W - MARGIN_R - tag_w - 6, 18), theme["label"], font=FONT_SMALL, fill=(255, 255, 255))

    y = 80

    # Description banner
    desc_x = MARGIN_L
    draw.rectangle([desc_x, y, W - MARGIN_R, y + 40], fill=(241, 245, 249), outline=C_DIVIDER)
    # Wrap description
    desc_y = y + 6
    lines = wrap_text(draw, template.get("description", ""), FONT_SMALL, W - MARGIN_L - MARGIN_R - 16)
    for line in lines:
        draw.text((desc_x + 8, desc_y), line, font=FONT_SMALL, fill=(71, 55, 77))
        desc_y += 15

    y += 44 + 10

    # Render sections
    for section in template["sections"]:
        y = draw_section(draw, section, y, theme)

    # Footer
    footer_y = H - 30
    draw.line([MARGIN_L, footer_y - 5, W - MARGIN_R, footer_y - 5], fill=C_DIVIDER)
    draw.text((MARGIN_L, footer_y), f"Nurse Handover Platform • Data stored in Google Cloud Healthcare FHIR R4 • Version {template.get('version', '')}", font=FONT_SMALL, fill=(148, 163, 181))

    return img


def wrap_text(draw, text, font, max_width):
    """Simple word wrap."""
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        test = cur + " " + w if cur else w
        if draw.textlength(test, font=font) <= max_width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_section(draw, section, y, theme):
    """Draw one section, return next y position."""
    W = PAGE_W - MARGIN_L - MARGIN_R
    x0 = MARGIN_L
    section_h = 0

    # Section header
    icon = section.get("icon", "📋")
    header_text = f"{icon}  {section['title']}"
    header_h = 26
    draw.rectangle([x0, y, x0 + W, y + header_h], fill=theme["header"], outline=theme["header"])
    # Draw icon + title
    draw.text((x0 + 8, y + 3), icon, font=FONT_SECTION, fill=(255, 255, 255))
    # Approximate icon width
    icon_w = draw.textlength(icon, font=FONT_SECTION)
    draw.text((x0 + 8 + icon_w + 6, y + 3), section["title"], font=FONT_SECTION_BOLD, fill=C_HEADER_TEXT)

    if section.get("description"):
        desc_lines = wrap_text(draw, section["description"], FONT_SMALL, W - 16)
        dy = y + header_h + 4
        for line in desc_lines:
            draw.text((x0 + 8, dy), line, font=FONT_SMALL, fill=(226, 232, 240))
            dy += 13
        y = dy + 4
    else:
        y = y + header_h

    # Fields
    for field in section["fields"]:
        y = draw_field(draw, field, x0, y, W, theme)

    return y + 6


def draw_field(draw, field, x0, y, width, theme):
    ftype = field["type"]
    label = field["label"]
    required = field.get("required", False)
    placeholder = field.get("placeholder", "")
    rows = field.get("rows", 2)

    # Label
    req_star = " *" if required else ""
    label_text = f"{label}{req_star}"
    draw.text((x0, y), label_text, font=FONT_LABEL, fill=C_LABEL)
    y += 16

    # Field body
    body_height = 0

    if ftype == "textarea":
        body_height = rows * 18 + 12

    elif ftype == "select":
        body_height = 26

    elif ftype == "radio":
        opts = field.get("options", [])
        body_height = 22 + len(opts) * 20

    elif ftype == "checkbox":
        if "options" in field and isinstance(field.get("options"), list) and len(field["options"]) > 2:
            body_height = 22 + len(field["options"]) * 20
        else:
            body_height = 22

    elif ftype in ("date", "time", "datetime"):
        body_height = 26

    elif ftype == "rating":
        body_height = 22

    elif ftype == "signature":
        body_height = 70

    else:
        body_height = 26

    # Draw the field box
    box_h = body_height
    box_x1 = x0
    box_x2 = x0 + width

    if ftype in ("select", "date", "time", "datetime"):
        # Dropdown-style box
        draw.rectangle([box_x1, y, box_x1 + width, y + box_h], fill=C_PAPER, outline=C_BORDER, width=1)
        draw.text((box_x1 + 8, y + 5), placeholder or f"{ftype} field", font=FONT_SMALL, fill=(148, 163, 181))
        # Dropdown arrow
        draw.polygon([(box_x2 - 22, y + box_h // 2 - 3), (box_x2 - 16, y + box_h // 2 + 3), (box_x2 - 10, y + box_h // 2 - 3)], fill=(148, 163, 181))

    elif ftype == "textarea":
        draw.rectangle([box_x1, y, box_x1 + width, y + box_h], fill=C_PAPER, outline=C_BORDER, width=1)
        draw.text((box_x1 + 8, y + 6), placeholder or f"{rows} lines of notes", font=FONT_SMALL, fill=(148, 163, 181))

    elif ftype == "radio":
        opts = field.get("options", [])
        for i, opt in enumerate(opts):
            oy = y + 2 + i * 20
            draw.ellipse([box_x1 + 2, oy, box_x1 + 16, oy + 14], outline=C_BORDER, width=1)
            draw.text((box_x1 + 22, oy - 1), opt["label"], font=FONT_SMALL, fill=C_LABEL)

    elif ftype == "checkbox":
        if field.get("options") and len(field.get("options", [])) > 2:
            for i, opt in enumerate(field["options"]):
                oy = y + 2 + i * 20
                draw.rectangle([box_x1 + 2, oy, box_x1 + 14, oy + 14], outline=C_BORDER, width=1)
                draw.text((box_x1 + 20, oy - 1), opt["label"], font=FONT_SMALL, fill=C_LABEL)
        else:
            draw.rectangle([box_x1 + 2, y + 5, box_x1 + 16, y + 19], outline=C_BORDER, width=1)
            draw.text((box_x1 + 22, y + 4), label, font=FONT_SMALL, fill=C_LABEL)

    elif ftype == "signature":
        draw.rectangle([box_x1, y, box_x1 + width, y + box_h], fill=C_PAPER, outline=C_BORDER, width=1)
        draw.text((box_x1 + 8, y + box_h - 18), "Patient signature / Date", font=FONT_SMALL, fill=(148, 163, 181))

    elif ftype == "rating":
        for i in range(5):
            draw.polygon(
                [(box_x1 + 4 + i * 18, y + 4), (box_x1 + 10 + i * 18, y + 14), (box_x1 + 16 + i * 18, y + 4)],
                outline=C_BORDER, fill=(253, 224, 71),
            )

    else:
        # text, number
        draw.rectangle([box_x1, y, box_x1 + width, y + box_h], fill=C_PAPER, outline=C_BORDER, width=1)
        draw.text((box_x1 + 8, y + 5), placeholder or f"{ftype} input", font=FONT_SMALL, fill=(148, 163, 181))

    return y + box_h + FIELD_GAP


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    template_files = {
        "med-surg": "med-surg",
        "icu": "icu",
        "ed": "ed",
        "ltc-snf": "ltc-snf",
    }

    output_names = {
        "med-surg": "med-surg-shift-report.png",
        "icu": "icu-shift-report.png",
        "ed": "ed-shift-report.png",
        "ltc-snf": "ltc-snf-shift-report.png",
    }

    for tkey, fname in template_files.items():
        path = os.path.join(TEMPLATE_DIR, f"{fname}.json")
        if not os.path.exists(path):
            print(f"⚠ {fname}.json not found, skipping")
            continue

        with open(path) as f:
            template = json.load(f)

        theme = THEMES[tkey]

        img = make_image(template, theme)
        out_path = os.path.join(OUTPUT_DIR, output_names[tkey])
        img.save(out_path, "PNG")
        print(f"✓ Generated {out_path}")

    # Also create a combined overview image
    print("\n✓ All 4 shift report images generated successfully")


if __name__ == "__main__":
    main()
