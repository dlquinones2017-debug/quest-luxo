"""Generate reviewable static HTML for Quest Luxo Property Acquisitions. Requires Python 3.10+.

Run with the path to this division's separate Sites checkout. Default is a
read-only check. --write updates local files only, never the hosted site.
"""
import argparse
import json
import re
from html import escape
from pathlib import Path

HOME = "https://realty.questluxo.com/"
NAME_LABEL = 'Quest Luxo Property Acquisitions'
LEGAL_NAME = "QueLux Enterprises LLC"
# Spelling used by Sites releases before Brand Kit v1.1. Rewritten in place.
PRIOR_LEGAL_NAME = "Quelux Enterprises LLC"
DESCRIPTION = f"{NAME_LABEL} is the property acquisitions initiative of {LEGAL_NAME}, founded by Denzel Quinones in Atlanta."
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
        "email": EMAIL, "url": HOME + "#property-form",
    },
    "sameAs": [
        "https://www.facebook.com/questluxoproperty/",
        "https://www.instagram.com/questluxo_property/",
        "https://www.linkedin.com/company/quest-luxo-enterprises/",
        "https://x.com/QuestLuxo",
    ],
}
WEBSITE = {
    "@context": CONTEXT, "@type": "WebSite", "@id": HOME + "#website",
    "name": NAME_LABEL, "url": HOME, "publisher": {"@id": ORG_ID},
}
JSON_LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


REQUIRED = ("index.html", "selling-mobile-homes-and-parks.html")
# Render the seller FAQ and JSON-LD from one list.
FAQ = [
    ("What kinds of properties do you consider?",
     "We review houses, rentals, small multifamily buildings, mobile homes and mobile home parks. We also consider vacant or inherited properties and homes that need repairs."),
    ("What should I share about my property?",
     "Start with the address, property type, condition and your preferred timeline. For a mobile home, tell us whether you own the land or lease the lot."),
    ("Does submitting my property commit me to a sale?",
     "No. Sending the details creates no obligation to sell. We review the property, its condition and title before discussing any proposal. You decide whether the terms work for you."),
    ("Will Quest Luxo act as my real estate agent?",
     "No. Quest Luxo Property Acquisitions reviews properties as a potential buyer. We do not represent you as your agent or broker."),
]


def align_visible_entity(html):
    """Rewrite the retired legal-name spelling inside the visible entity sentence.

    A clean v19 checkout already contains that sentence with PRIOR_LEGAL_NAME.
    DESCRIPTION is the current spelling, so the membership test would insert a
    second paragraph. Replacing the whole prior sentence updates it once, and
    a later run finds DESCRIPTION and leaves the paragraph in place.
    """
    prior = DESCRIPTION.replace(LEGAL_NAME, PRIOR_LEGAL_NAME)
    return html.replace(prior, DESCRIPTION)


def prepare(page, html):
    html = html.replace("Quest Luxo Realty", NAME_LABEL)
    html = align_visible_entity(html)
    if page != "index.html":
        return html, []
    heading = "Sound fundamentals. Thoughtful acquisitions.</h2>"
    if DESCRIPTION not in html:
        if html.count(heading) != 1:
            raise ValueError("Check the investment approach section")
        html = html.replace(heading, heading + f"<p>{escape(DESCRIPTION)}</p>")
    start, end = "<!-- seller FAQ -->", "<!-- end seller FAQ -->"
    rows = "\n".join(
        f"<details><summary>{escape(q)}</summary><p>{escape(a)}</p></details>"
        for q, a in FAQ
    )
    block = f"""{start}
<section class="wrap seller-faq" aria-labelledby="faq-title">
  <div class="eyebrow">Seller questions</div>
  <h2 id="faq-title">Before you share a property</h2>
  {rows}
</section>
{end}"""
    anchor = '<nav class="wrap guides-nav"'
    if start in html and html.count(end) == 1:
        html = html.split(start, 1)[0] + block + html.split(end, 1)[1]
    elif html.count(anchor) == 1 and start not in html and end not in html:
        html = html.replace(anchor, block + "\n  " + anchor)
    else:
        raise ValueError("Check seller FAQ placement")
    if ".seller-faq summary" not in html:
        styles = """
    .seller-faq { padding-block: 3rem 1rem; }
    .seller-faq details { border-top: 1px solid currentColor; }
    .seller-faq summary { font-weight: 650; cursor: pointer; padding-block: 1rem; }
    .seller-faq p { max-width: 70ch; margin: 0 0 1.25rem; }
  """
        html = html.replace("  </style>", styles + "</style>", 1)
    return html, FAQ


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
    if args.write:
        for path, html in changes.items():
            path.write_text(html, encoding="utf-8")
    print(f"{len(changes)} files {'updated' if args.write else 'would change'}")
    if changes and not args.write:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
