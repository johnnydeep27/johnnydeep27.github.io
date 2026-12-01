"""Validate the approved source surfaces and a public portfolio artifact."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ORIGIN = "https://johnnydeep27.github.io"
EMAIL = "john.curbi27@gmail.com"
SEARCH_CONSOLE_FILE = "google3ac7c5a34d53e0ef.html"
ROUTES = {
    "/", "/contact/", "/experience/", "/resume/", "/projects/", "/privacy/", "/project-inquiry/",
    "/projects/ai-web-development-toolkit/", "/projects/casa-elena/", "/projects/gcs-farmhouse/", "/404.html",
}
INQUIRY_SCRIPT = re.compile(r"_astro/project-inquiry\.astro_astro_type_script_index_0_lang\.[A-Za-z0-9_-]+\.js")
PROJECT_SCREENSHOTS = {
    "images/projects/gcs-farmhouse/home-desktop.webp",
    "images/projects/gcs-farmhouse/gallery-mobile.webp",
}
STATIC = {
    "favicon.ico", "social-preview.png", "john-curbi-resume.pdf", "robots.txt",
    "fonts/inter-OFL.txt", "fonts/manrope-OFL.txt", "analytics.js", SEARCH_CONSOLE_FILE,
}
PDF_LINKS = {
    f"mailto:{EMAIL}", f"{ORIGIN}/", "https://github.com/johnnydeep27",
    "https://www.linkedin.com/in/john-curbi-244327109/",
}


class Document(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_source():
    approved_attachments = {"public/john-curbi-resume.pdf", "public/social-preview.png"} | {
        f"public/{path}" for path in PROJECT_SCREENSHOTS
    }
    paths = subprocess.check_output(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    ).decode("utf-8").split("\0")
    for path in filter(None, paths):
        name = Path(path)
        require(not path.startswith((".review/", "docs/phase-4a/", "docs/phase-4b-")),
                f"Local review material is Git-visible: {path}")
        require(name.suffix.lower() not in {".pdf", ".docx", ".zip", ".webp", ".png", ".jpg", ".jpeg",
                                           ".eml", ".msg", ".mbox", ".pst", ".csv", ".xlsx"}
                or path in approved_attachments,
                f"Unexpected publishable attachment: {path}")
        if path.startswith("src/content/projects/"):
            require(re.search(r"^publication: public\s*$", name.read_text(encoding="utf-8"), re.M),
                    f"Project is missing public approval: {path}")


def validate_pdf(path):
    pdf = path.read_bytes()
    links = set(re.findall(rb"/URI\s*\(([^\r\n)]*)\)", pdf))
    require(pdf.startswith(b"%PDF-") and 1 <= len(re.findall(rb"/Type /Page\b", pdf)) <= 2,
            "Résumé is missing or exceeds the two-page limit.")
    require(b"/StructTreeRoot" in pdf and b"/Lang (en)" in pdf and b"/Title " in pdf,
            "Résumé requires tagging, language and title metadata.")
    require(links == {url.encode("ascii") for url in PDF_LINKS} and b"file:///" not in pdf,
            "The résumé contains missing or unapproved link targets.")


def validate_output(root, indexable, target):
    pages = {}
    for path in root.rglob("*.html"):
        relative = path.relative_to(root).as_posix()
        if relative == SEARCH_CONSOLE_FILE:
            continue
        route = "/" + relative
        if route.endswith("/index.html"):
            route = route.removesuffix("index.html")
        html = path.read_text(encoding="utf-8")
        require("Historical mobile measurements" not in html and 'class="performance-table"' not in html,
                f"Pending comparison in {route}")
        pages[route] = Document(html)
    routes = ROUTES
    if target == "pages":
        routes = ROUTES - {"/project-inquiry/"}
    elif target == "netlify":
        routes = {"/", "/privacy/", "/project-inquiry/"}
    require(set(pages) == routes, "Built HTML differs from the approved route inventory.")
    files = {path.relative_to(root).as_posix() for path in root.rglob("*") if path.is_file()}
    static = STATIC | PROJECT_SCREENSHOTS | {"404.html"}
    if target == "netlify":
        require(not indexable, "The Netlify inquiry artifact uses noindex.")
        static = {"favicon.ico", "robots.txt", "analytics.js", "fonts/inter-OFL.txt", "fonts/manrope-OFL.txt"}
    expected = static | {f"{route.lstrip('/')}index.html" for route in routes if route != "/404.html"}
    if indexable:
        expected.add("sitemap.xml")
    inquiry_script = None
    if "/project-inquiry/" in pages:
        inquiry_scripts = [attrs.get("src", "").lstrip("/") for tag, attrs in pages["/project-inquiry/"].tags
                           if tag == "script" and attrs.get("type") == "module"]
        require(len(inquiry_scripts) == 1 and INQUIRY_SCRIPT.fullmatch(inquiry_scripts[0]),
                "Expected one bundled project inquiry module.")
        inquiry_script = "/" + inquiry_scripts[0]
        expected.add(inquiry_scripts[0])
    require(expected <= files, "Missing required distributable assets.")
    if target != "netlify":
        require((root / SEARCH_CONSOLE_FILE).read_bytes() == f"google-site-verification: {SEARCH_CONSOLE_FILE}".encode("ascii"),
                "Search Console verification file differs from the supplied content.")
    require(all(re.fullmatch(r"_astro/[A-Za-z0-9_.-]+\.(?:css|woff2)", extra) for extra in files - expected),
            "Unexpected file in the distributable artifact.")
    for route, doc in pages.items():
        robots = [a.get("content") for tag, a in doc.tags if tag == "meta" and a.get("name") == "robots"]
        expected_robots = "index, follow" if indexable and route != "/404.html" else "noindex, follow"
        if target == "netlify" and route == "/":
            require(any(tag == "meta" and attrs.get("http-equiv") == "refresh" and
                        attrs.get("content") == "0;url=/project-inquiry/" for tag, attrs in doc.tags),
                    "Netlify root must redirect to the inquiry.")
        else:
            require(robots == [expected_robots], f"Incorrect robots metadata in {route}")
        for tag, attrs in doc.tags:
            require(tag != "script" or attrs.get("type") == "application/ld+json"
                    or attrs.get("src") == "/analytics.js"
                    or (route == "/project-inquiry/" and attrs.get("type") == "module"
                        and inquiry_script and attrs.get("src") == inquiry_script), f"Unexpected script in {route}")
            if tag == "link" and attrs.get("rel") in {"icon", "stylesheet", "preload"}:
                require(attrs.get("href", "").lstrip("/") in files, f"Missing asset in {route}")
            if tag != "a":
                continue
            href = attrs.get("href", "")
            require(not href.startswith("mailto:") or href == f"mailto:{EMAIL}", f"Unapproved mail link in {route}")
            if not href or urlsplit(href).scheme:
                continue
            destination = urlsplit(urljoin(route, href))
            require(destination.path in pages or destination.path.lstrip("/") in files, f"Broken local link in {route}")
            if destination.fragment:
                require(destination.path in pages and any(a.get("id") == destination.fragment for _, a in pages[destination.path].tags),
                        f"Broken local anchor in {route}")
    robots = (root / "robots.txt").read_text(encoding="utf-8")
    require(("Sitemap:" in robots) == indexable and "Disallow: /" not in robots, "Incorrect robots.txt.")
    if indexable:
        xml = ElementTree.parse(root / "sitemap.xml")
        locations = [node.text for node in xml.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        require(len(locations) == len(routes) - 1 and set(locations) == {ORIGIN + r for r in routes - {"/404.html"}},
                "Sitemap URLs differ from the approved indexable routes.")
    if target != "netlify":
        validate_pdf(root / "john-curbi-resume.pdf")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    parser.add_argument("--indexing", choices=("true", "false"), default="false")
    parser.add_argument("--target", choices=("portfolio", "pages", "netlify"), default="portfolio")
    args = parser.parse_args()
    validate_source()
    if args.output:
        validate_output(args.output, args.indexing == "true", args.target)
    print("Publication checks passed.")


if __name__ == "__main__":
    main()
