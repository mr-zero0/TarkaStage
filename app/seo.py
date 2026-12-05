"""Search-engine metadata, sitemap.xml, robots.txt, and SSR lesson head enrichment."""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse, PlainTextResponse, Response

from app.models import PhilosophyModule

router = APIRouter()


def _base_url(request: Request) -> str:
    return str(request.base_url).rstrip("/")


def _safe_json_ld(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")


def _render_lesson_head_and_body(html_doc: str, module: PhilosophyModule, base_url: str) -> str:
    canonical = f"{base_url}/lessons/{module.slug}"
    tradition = f"{module.tradition} Philosophy" if module.tradition else "Philosophy"
    title = html.escape(f"{module.title} — TarkaStage | {tradition}", quote=True)
    desc = html.escape(module.one_line_hook, quote=True)
    og_image = html.escape(f"{base_url}/og-card.svg", quote=True)

    ld: dict[str, object] = {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        "name": module.title,
        "headline": module.title,
        "description": module.one_line_hook,
        "about": f"{module.tradition} philosophy",
        "educationalLevel": "Beginner",
        "learningResourceType": "Interactive Philosophy Lesson",
        "inLanguage": "en",
        "url": canonical,
    }
    if module.sources:
        ld["citation"] = [
            ", ".join(part for part in (s.work, s.author, s.period) if part)
            for s in module.sources
        ]

    meta_block = (
        f'<link rel="canonical" href="{html.escape(canonical, quote=True)}" />\n'
        f'<meta name="description" content="{desc}" />\n'
        f'<meta property="og:type" content="article" />\n'
        f'<meta property="og:title" content="{title}" />\n'
        f'<meta property="og:description" content="{desc}" />\n'
        f'<meta property="og:url" content="{html.escape(canonical, quote=True)}" />\n'
        f'<meta property="og:image" content="{og_image}" />\n'
        f'<meta name="twitter:title" content="{title}" />\n'
        f'<meta name="twitter:description" content="{desc}" />\n'
        f'<meta name="twitter:image" content="{og_image}" />\n'
        f'<script id="tarkastage-jsonld" type="application/ld+json">{_safe_json_ld(ld)}</script>'
    )

    steps_html = "".join(f"<li>{html.escape(scene.text)}</li>" for scene in module.core_steps)
    noscript_block = (
        "<noscript>"
        f"<article><h1>{html.escape(module.title)}</h1>"
        f"<p>{html.escape(module.one_line_hook)}</p>"
        f"<p>{html.escape(module.everyday_analogy)}</p>"
        f"<ol>{steps_html}</ol>"
        "</article>"
        "</noscript>"
    )

    updated = re.sub(
        r"<title>.*?</title>",
        f"<title>{title}</title>",
        html_doc,
        count=1,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if updated == html_doc:
        updated = f"<title>{title}</title>\n{updated}"

    # Strip static home defaults before injecting module-specific meta/JSON-LD.
    updated = re.sub(r'<link\s+rel="canonical"[^>]*>\s*', "", updated, flags=re.IGNORECASE)
    updated = re.sub(r'<meta\s+name="description"[^>]*>\s*', "", updated, flags=re.IGNORECASE)
    updated = re.sub(
        r'<meta\s+property="og:(?:type|title|description|url|image)"[^>]*>\s*',
        "",
        updated,
        flags=re.IGNORECASE,
    )
    updated = re.sub(
        r'<meta\s+name="twitter:(?:title|description|image)"[^>]*>\s*',
        "",
        updated,
        flags=re.IGNORECASE,
    )
    updated = re.sub(
        r'<script[^>]*id="tarkastage-jsonld"[^>]*>.*?</script>\s*',
        "",
        updated,
        flags=re.IGNORECASE | re.DOTALL,
    )

    if "</head>" in updated:
        updated = updated.replace("</head>", f"{meta_block}\n</head>", 1)
    else:
        updated = f"{meta_block}\n{updated}"

    if "</body>" in updated:
        updated = updated.replace("</body>", f"{noscript_block}\n</body>", 1)
    else:
        updated = f"{updated}\n{noscript_block}"
    return updated


@router.get("/robots.txt", response_class=PlainTextResponse)
async def robots_txt(request: Request) -> str:
    base = _base_url(request)
    return f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n"


@router.get("/sitemap.xml")
async def sitemap_xml(request: Request) -> Response:
    base = _base_url(request)
    urls = [f"{base}/"] + [f"{base}/lessons/{slug}" for slug in request.app.state.modules]
    entries = "".join(
        f"<url><loc>{html.escape(loc)}</loc><priority>{'1.0' if loc == f'{base}/' else '0.8'}</priority></url>"
        for loc in urls
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"{entries}"
        "</urlset>\n"
    )
    return Response(content=xml, media_type="application/xml")


@router.get("/lessons/{slug}")
async def lesson_seo_page(request: Request, slug: str) -> Response:
    module = request.app.state.modules.get(slug)
    if module is None:
        raise HTTPException(status_code=404, detail=f"no module with slug '{slug}'")

    index_path: Path = request.app.state.web_dir / "index.html"
    if not index_path.is_file():
        return PlainTextResponse(
            "The page is not built yet. In the web folder run: npm ci, then npm run build.",
            status_code=503,
        )

    rendered = _render_lesson_head_and_body(
        index_path.read_text(encoding="utf-8"),
        module,
        _base_url(request),
    )
    return HTMLResponse(content=rendered)
