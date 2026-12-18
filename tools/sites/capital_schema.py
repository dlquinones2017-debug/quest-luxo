"""Generate reviewable static HTML for Quest Luxo Capital Advisory. Requires Python 3.10+.

Run with the path to this division's separate Sites checkout. Default is a
read-only check. --write updates local files only, never the hosted site.
"""
import argparse
import json
import re
from html import unescape
from pathlib import Path

HOME = "https://capital.questluxo.com/"
NAME_LABEL = 'Quest Luxo Capital Advisory'
LEGAL_NAME = "QueLux Enterprises LLC"
# Spelling used by Sites releases before Brand Kit v1.1. Rewritten in place.
PRIOR_LEGAL_NAME = "Quelux Enterprises LLC"
DESCRIPTION = f"{NAME_LABEL} is the capital advisory initiative of {LEGAL_NAME}, founded by Denzel Quinones in Atlanta."
EMAIL = "info@questluxo.com"
CONTEXT = "https://schema.org"
ORG_ID = HOME + "#organization"
ORGANIZATION = {
    "@context": CONTEXT, "@type": "Organization", "@id": ORG_ID,
    "name": NAME_LABEL, "legalName": LEGAL_NAME,
    "description": DESCRIPTION, "url": HOME, "email": EMAIL,
    "logo": "https://questluxo.com/images/quest-luxo-logo.webp",
    "founder": {"@type": "Person", "name": "Denzel Quinones"},
    "address": {
        "@type": "PostalAddress", "streetAddress": "8735 Dunwoody Place #13735",
        "addressLocality": "Atlanta", "addressRegion": "GA",
        "postalCode": "30350", "addressCountry": "USA",
    },
    "contactPoint": {
        "@type": "ContactPoint", "contactType": "customer service",
        "email": EMAIL, "url": HOME + "#contact",
    },
    "sameAs": [
        "https://www.facebook.com/questluxocapital/",
        "https://www.instagram.com/questluxo_capital/",
        "https://www.linkedin.com/company/quest-luxo-enterprises/",
        "https://x.com/QuestLuxo",
    ],
}
WEBSITE = {
    "@context": CONTEXT, "@type": "WebSite", "@id": HOME + "#website",
    "name": NAME_LABEL, "url": HOME, "publisher": {"@id": ORG_ID},
}
JSON_LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


FAQ_COUNTS = {"index.html": 5, "start/index.html": 5, "invoice-factoring/index.html": 4}
REQUIRED = tuple(FAQ_COUNTS)


def align_visible_entity(html):
    """Rewrite the retired legal-name spelling inside the visible entity sentence.

    A clean v27 checkout still contains PRIOR_LEGAL_NAME in that sentence.
    DESCRIPTION is the current spelling, so a membership test would raise
    before --write could update the sentence. Replacing the whole prior
    sentence leaves an already-current checkout unchanged.
    """
    prior = DESCRIPTION.replace(LEGAL_NAME, PRIOR_LEGAL_NAME)
    return html.replace(prior, DESCRIPTION)


def prepare(page, html):
    html = align_visible_entity(html)
    if page not in FAQ_COUNTS:
        return html, []
    if page == "index.html" and DESCRIPTION not in html:
        raise ValueError("Review the visible Capital entity sentence")
    # Read only the designated visible FAQ, excluding navigation and planner controls.
    if page == "invoice-factoring/index.html":
        section = html.split("Frequently asked questions</h2>", 1)[1].split("<h2", 1)[0]
        pattern = r"<h3>([^<]+)</h3>\s*<p>([^<]+)</p>"
    else:
        section = re.search(r'<section class="[^"]*\bfaq\b[^"]*">(.*?)</section>', html, re.S)[1]
        section = section.replace('<span aria-hidden="true">+</span>', "")
        pattern = r"<details>\s*<summary>([^<]+)</summary>\s*<p>([^<]+)</p>\s*</details>"
    pairs = [(unescape(q.strip()), unescape(a.strip())) for q, a in re.findall(pattern, section)]
    if len(pairs) != FAQ_COUNTS[page]:
        raise ValueError(f"Review visible FAQ structure or count on {page}")
    return html, pairs


def update_checks(checkout, changes):
    # Preserve the existing byte comparison for every executable script.
    path = checkout / "agent" / "check.mjs"
    source = path.read_text(encoding="utf-8")
    marker = "const executableScripts = "
    stale = "assert.equal(org.legalName, 'Quelux Enterprises LLC');"
    current_assert = "assert.equal(org.legalName, 'QueLux Enterprises LLC');"
    if marker in source:
        # v27 already has the executable-script check. Refresh only the legal name.
        if stale in source:
            changes[path] = source.replace(stale, current_assert)
        return
    targets = [line for line in source.splitlines()
               if line.startswith("assert.deepEqual(current.match(/<script")
               and "Existing analytics and scripts preserved" in line]
    if len(targets) != 1:
        raise ValueError("Review the existing script preservation check")
    replacement = r'''const executableScripts = html => (html.match(/<script\b[\s\S]*?<\/script>/g) || [])
  .filter(tag => !tag.startsWith('<script type="application/ld+json">'));
assert.deepEqual(executableScripts(current), executableScripts(original), 'Existing analytics and scripts preserved');
const schema = [...current.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(match => JSON.parse(match[1]));
assert.deepEqual(schema.map(node => node['@type']), ['Organization', 'WebSite', 'FAQPage']);
const [org, site, faq] = schema;
assert.equal(org.legalName, 'QueLux Enterprises LLC');
assert.equal(org.founder.name, 'Denzel Quinones');
assert.equal(org.address.addressLocality, 'Atlanta');
assert.equal(site.publisher['@id'], org['@id']);
assert.equal(faq.mainEntity.length, 5);
for (const question of faq.mainEntity) {
  assert(current.includes('<summary>' + question.name + '</summary><p>' + question.acceptedAnswer.text + '</p>'));
}'''
    changes[path] = source.replace(targets[0], replacement)


def script(node):
    data = json.dumps(node, ensure_ascii=False, indent=2).replace("<", r"\u003c")
    return f'<script type="application/ld+json">{data}</script>'


def render(page, source):
    html, pairs = prepare(page, source)
    canonical = next((tag for tag in re.findall(r"<link\b[^>]*>", html)
                      if 'rel="canonical"' in tag), "")
    href = re.search(r'href="([^"]+)"', canonical)
    if not href or not href[1].startswith(HOME) or html.count("</head>") != 1:
        raise ValueError(f"Check domain and head on {page}")
    url = href[1]
    nodes = [ORGANIZATION, WEBSITE]
    if pairs:
        if len({q for q, _ in pairs}) != len(pairs) or any(
                not q.endswith("?") or not a.strip() for q, a in pairs):
            raise ValueError(f"Invalid FAQ entries on {page}")
        nodes.append({
            "@context": CONTEXT, "@type": "FAQPage", "@id": url + "#faq",
            "url": url, "mainEntity": [
                {"@type": "Question", "name": q,
                 "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in pairs
            ],
        })

    def reconcile(match):
        existing = json.loads(match[1])
        kind = existing.get("@type")
        if kind in ("Organization", "WebSite", "FAQPage"):
            if existing.get("url") != (url if kind == "FAQPage" else HOME):
                raise ValueError(f"Unrelated {kind} on {page}")
            return ""
        # Link existing article bylines and publishers to the same entity.
        for key in ("publisher", "author"):
            ref = existing.get(key, {})
            if ref.get("@type") == "Organization" and ref.get("url") == HOME:
                ref["@id"] = ORG_ID
        return script(existing)

    head, body = JSON_LD.sub(reconcile, html).split("</head>")
    result = head.rstrip() + "\n" + "\n".join(map(script, nodes)) + "\n</head>" + body
    parsed = [json.loads(raw) for raw in JSON_LD.findall(result)]
    for node in nodes:
        if [v for v in parsed if v["@type"] == node["@type"]] != [node]:
            raise ValueError(f"Missing or duplicate schema on {page}")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    root = args.checkout / "dist"
    changes = {}
    for path in sorted(root.rglob("*.html")):
        page = path.relative_to(root).as_posix()
        before = path.read_text(encoding="utf-8")
        after = render(page, before)
        if render(page, after) != after:
            raise ValueError(f"Generation is not repeatable on {page}")
        if before != after:
            changes[path] = after
    if not all((root / name).is_file() for name in REQUIRED):
        raise ValueError("Expected the division's own Sites checkout")
    update_checks(args.checkout, changes)
    if args.write:
        for path, html in changes.items():
            path.write_text(html, encoding="utf-8")
    print(f"{len(changes)} files {'updated' if args.write else 'would change'}")
    if changes and not args.write:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
