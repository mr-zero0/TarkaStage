import json
import re
import xml.etree.ElementTree as ET

import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def seo_client(tmp_path, monkeypatch):
    web = tmp_path / "web" / "dist"
    web.mkdir(parents=True)
    (web / "index.html").write_text(
        '<!doctype html><html><head><title>TarkaStage</title>'
        '<meta name="description" content="Default" />'
        '<link rel="canonical" href="/" />'
        '<script id="tarkastage-jsonld" type="application/ld+json">{}</script>'
        "</head><body><div id='root'></div></body></html>",
        encoding="utf-8",
    )
    monkeypatch.setenv("PHILOSOPHY_WEB_DIR", str(web))
    return TestClient(create_app())


def test_robots_txt_points_to_sitemap(seo_client):
    res = seo_client.get("/robots.txt")

    assert res.status_code == 200
    assert "User-agent: *" in res.text
    assert "Allow: /" in res.text
    assert "Sitemap: http://testserver/sitemap.xml" in res.text


def test_sitemap_xml_lists_root_and_all_12_lessons(seo_client):
    res = seo_client.get("/sitemap.xml")

    assert res.status_code == 200
    assert "application/xml" in res.headers["content-type"]
    root = ET.fromstring(res.text)
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [el.text for el in root.findall("sm:url/sm:loc", ns)]
    assert "http://testserver/" in locs
    assert "http://testserver/lessons/ship-of-theseus" in locs
    assert len(locs) == 13


def test_lesson_route_renders_per_module_meta_jsonld_and_noscript(seo_client):
    res = seo_client.get("/lessons/ship-of-theseus")

    assert res.status_code == 200
    assert "The Ship of Theseus — TarkaStage | Greek Philosophy" in res.text
    assert 'rel="canonical" href="http://testserver/lessons/ship-of-theseus"' in res.text
    assert "<noscript><article><h1>The Ship of Theseus</h1>" in res.text

    match = re.search(
        r'<script id="tarkastage-jsonld" type="application/ld\+json">(.*?)</script>',
        res.text,
        re.DOTALL,
    )
    assert match is not None
    ld = json.loads(match.group(1))
    assert ld["@type"] == "LearningResource"
    assert ld["name"] == "The Ship of Theseus"
    assert ld["citation"]


def test_unknown_lesson_seo_route_returns_404(seo_client):
    assert seo_client.get("/lessons/no-such-lesson").status_code == 404
