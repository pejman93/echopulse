"""Pages load everything from this site, so no other company sees visitors."""

import re
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / "src" / "hopes_sorrows" / "web"


def test_templates_load_nothing_from_other_sites():
    for page in (WEB / "templates").glob("*.html"):
        tags = re.findall(r"<(?:script|link|img|iframe|source)\b[^>]*>", page.read_text())
        outside = [tag for tag in tags if re.search(r"""(?:src|href)=["'](?:https?:)?//""", tag)]
        assert not outside, f"{page.name}: {outside}"


def test_styles_load_nothing_from_other_sites():
    for sheet in (WEB / "static").rglob("*.css"):
        outside = re.findall(r"""(?:url\(|@import)\s*["']?(?:https?:)?//[^\s)]+""", sheet.read_text())
        assert not outside, f"{sheet.name}: {outside}"


def test_font_files_exist():
    css = WEB / "static" / "css" / "fonts.css"
    fonts = re.findall(r"url\('([^']+)'\)", css.read_text())
    assert fonts
    assert all((css.parent / font).is_file() for font in fonts)
