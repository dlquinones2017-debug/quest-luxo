"""Smoke tests for the Capital and Property ChatGPT Sites schema generators.

Run from the repository root:

    python3 -m unittest tests/sites_schema_generators_test.py
"""
import importlib.util
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
JSON_LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
CANONICAL = re.compile(r'<link\b[^>]*rel="canonical"[^>]*>')
EXECUTABLE = re.compile(r"<script\b.*?</script>", re.S)

CAPITAL_SAME_AS = [
    "https://www.facebook.com/questluxocapital/",
    "https://www.instagram.com/questluxo_capital/",
    "https://www.linkedin.com/company/quest-luxo-enterprises/",
    "https://x.com/QuestLuxo",
]
PROPERTY_SAME_AS = [
    "https://www.facebook.com/questluxoproperty/",
    "https://www.instagram.com/questluxo_property/",
    "https://www.linkedin.com/company/quest-luxo-enterprises/",
    "https://x.com/QuestLuxo",
]
PROPERTY_FAQ = [
    ("What kinds of properties do you consider?",
     "We review houses, rentals, small multifamily buildings, mobile homes and mobile home parks. We also consider vacant or inherited properties and homes that need repairs."),
    ("What should I share about my property?",
     "Start with the address, property type, condition and your preferred timeline. For a mobile home, tell us whether you own the land or lease the lot."),
    ("Does submitting my property commit me to a sale?",
     "No. Sending the details creates no obligation to sell. We review the property, its condition and title before discussing any proposal. You decide whether the terms work for you."),
    ("Will Quest Luxo act as my real estate agent?",
     "No. Quest Luxo Property Acquisitions reviews properties as a potential buyer. We do not represent you as your agent or broker."),
]
CAPITAL_FAQS = {
    "index.html": [
        ("What does Capital Advisory review?", "We review business funding needs."),
        ("Who can start an inquiry?", "Operating companies can start an inquiry."),
        ("Does an inquiry commit us to funding?", "No. An inquiry creates no funding commitment."),
        ("Where is the team based?", "The team is based in Atlanta."),
        ("How do we share invoices?", "Share the invoice amount and the customer name."),
    ],
    "start/index.html": [
        ("What happens after we start?", "We review the materials you send."),
        ("Which documents help?", "Recent invoices and a short overview help."),
        ("Can we ask about timing?", "Yes. Share the timing that matters to you."),
        ("Is there a fee to start?", "Starting the conversation has no fee."),
        ("Who reads the inquiry?", "A Quest Luxo reviewer reads the inquiry."),
    ],
    "invoice-factoring/index.html": [
        ("What is invoice factoring?", "It advances cash against unpaid invoices."),
        ("Which invoices qualify?", "Invoices to commercial customers can qualify."),
        ("Do we keep the customer relationship?", "Yes. You keep the customer relationship."),
        ("When do we hear back?", "We reply after reviewing the invoice details."),
    ],
}
# A previous generator run already patched this file. Only the legal-name
# assertion still uses the retired spelling.
CAPITAL_CHECK_V27 = """import assert from "node:assert/strict";
const executableScripts = html => (html.match(/<script\\b[\\s\\S]*?<\\/script>/g) || [])
  .filter(tag => !tag.startsWith('<script type="application/ld+json">'));
assert.deepEqual(executableScripts(current), executableScripts(original), 'Existing analytics and scripts preserved');
const schema = [...current.matchAll(/<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/g)]
  .map(match => JSON.parse(match[1]));
assert.deepEqual(schema.map(node => node['@type']), ['Organization', 'WebSite', 'FAQPage']);
const [org, site, faq] = schema;
assert.equal(org.legalName, 'Quelux Enterprises LLC');
assert.equal(org.founder.name, 'Denzel Quinones');
assert.equal(org.address.addressLocality, 'Atlanta');
assert.equal(site.publisher['@id'], org['@id']);
assert.equal(faq.mainEntity.length, 5);
for (const question of faq.mainEntity) {
  assert(current.includes('<summary>' + question.name + '</summary><p>' + question.acceptedAnswer.text + '</p>'));
}
"""


def load_module(name):
    path = ROOT / "tools" / "sites" / f"{name}.py"
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def prior_sentence(module):
    replaced = module.DESCRIPTION.replace(module.LEGAL_NAME, module.PRIOR_LEGAL_NAME)
    if replaced == module.DESCRIPTION:
        raise AssertionError("prior sentence did not change the legal name")
    return replaced


def nodes(html):
    return [json.loads(raw) for raw in JSON_LD.findall(html)]


def executable_scripts(html):
    return [tag for tag in EXECUTABLE.findall(html) if "application/ld+json" not in tag]


def snapshot(root):
    data = {}
    for path in sorted(root.rglob("*")):
        if path.is_file():
            data[path.relative_to(root).as_posix()] = path.read_bytes()
    return data


def run_generator(script, checkout, *args):
    return subprocess.run(
        [sys.executable, str(script), str(checkout), *args],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )


def form(form_id):
    return (
        f'<form id="{form_id}" action="https://formsubmit.co/denzel@questluxo.com" method="post">'
        '<input type="hidden" name="_subject" value="Division inquiry">'
        '<input type="hidden" name="entity" value="Quelux Enterprises LLC">'
        '<input type="email" name="email" required>'
        "</form>"
    )


def capital_document(canonical, body, extra_head=""):
    return f"""<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Quest Luxo Capital Advisory</title>
<link rel="canonical" href="{canonical}">
<script src="/analytics.js"></script>
<script>window.dataLayer=window.dataLayer||[];</script>
{extra_head}</head><body>
{body}
{form("inquiry-form")}
</body></html>
"""


def details_faq(pairs, marker_on_first=False):
    rows = []
    for index, (question, answer) in enumerate(pairs):
        marker = '<span aria-hidden="true">+</span>' if marker_on_first and index == 0 else ""
        rows.append(
            f"<details>\n<summary>{question}{marker}</summary>\n<p>{answer}</p>\n</details>"
        )
    return '<section class="band faq">\n' + "\n".join(rows) + "\n</section>"


def factoring_faq(pairs):
    rows = "\n".join(f"<h3>{question}</h3>\n<p>{answer}</p>" for question, answer in pairs)
    return f"<h2>Frequently asked questions</h2>\n{rows}\n<h2>Next steps</h2>"


def property_faq_block():
    rows = "\n".join(
        f"<details><summary>{question}</summary><p>{answer}</p></details>"
        for question, answer in PROPERTY_FAQ
    )
    return f"""<!-- seller FAQ -->
<section class="wrap seller-faq" aria-labelledby="faq-title">
  <div class="eyebrow">Seller questions</div>
  <h2 id="faq-title">Before you share a property</h2>
  {rows}
</section>
<!-- end seller FAQ -->"""


class CapitalSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = load_module("capital_schema")

    def test_brand_kit_constants(self):
        mod = self.mod
        self.assertEqual(mod.LEGAL_NAME, "QueLux Enterprises LLC")
        self.assertNotIn(",", mod.LEGAL_NAME)
        self.assertEqual(mod.PRIOR_LEGAL_NAME, "Quelux Enterprises LLC")
        self.assertEqual(mod.ORGANIZATION["legalName"], mod.LEGAL_NAME)
        self.assertEqual(mod.ORGANIZATION["email"], "info@questluxo.com")
        self.assertEqual(mod.ORGANIZATION["contactPoint"]["email"], "info@questluxo.com")
        self.assertEqual(mod.ORGANIZATION["description"], mod.DESCRIPTION)
        self.assertIn(mod.LEGAL_NAME, mod.DESCRIPTION)
        self.assertEqual(mod.ORGANIZATION["sameAs"], CAPITAL_SAME_AS)
        self.assertEqual(mod.ORGANIZATION["contactPoint"]["url"], "https://capital.questluxo.com/#contact")
        self.assertNotIn("denzel@questluxo.com", Path(mod.__file__).read_text(encoding="utf-8"))

    def test_prepare_rewrites_old_sentence_and_keeps_other_guards(self):
        mod = self.mod
        old = prior_sentence(mod)
        page = capital_document(
            "https://capital.questluxo.com/",
            f"<p>{old}</p>\n" + details_faq(CAPITAL_FAQS["index.html"], marker_on_first=True),
        )
        updated, pairs = mod.prepare("index.html", page)
        self.assertIn(mod.DESCRIPTION, updated)
        self.assertNotIn(old, updated)
        self.assertEqual(pairs, [(q.strip(), a.strip()) for q, a in CAPITAL_FAQS["index.html"]])
        self.assertEqual(mod.prepare("index.html", updated)[0], updated)

        already_current = page.replace(old, mod.DESCRIPTION)
        self.assertEqual(mod.prepare("index.html", already_current)[0], already_current)

        missing = page.replace(old, "Operated by Quelux Enterprises LLC.")
        with self.assertRaisesRegex(ValueError, "Review the visible Capital entity sentence"):
            mod.prepare("index.html", missing)

    def test_v27_write_then_recheck_is_idempotent(self):
        mod = self.mod
        old = prior_sentence(mod)
        script = ROOT / "tools" / "sites" / "capital_schema.py"
        with tempfile.TemporaryDirectory() as tmp:
            checkout = Path(tmp)
            dist = checkout / "dist"
            pages = {
                "index.html": capital_document(
                    "https://capital.questluxo.com/",
                    f"<p class=\"entity\">{old}</p>\n"
                    + details_faq(CAPITAL_FAQS["index.html"], marker_on_first=True),
                    extra_head=self.prior_schema(old),
                ),
                "start/index.html": capital_document(
                    "https://capital.questluxo.com/start/",
                    details_faq(CAPITAL_FAQS["start/index.html"]),
                ),
                "invoice-factoring/index.html": capital_document(
                    "https://capital.questluxo.com/invoice-factoring",
                    factoring_faq(CAPITAL_FAQS["invoice-factoring/index.html"]),
                ),
                "notes/index.html": capital_document(
                    "https://capital.questluxo.com/notes",
                    f"<p class=\"entity\">{old}</p>",
                ),
            }
            for name, html in pages.items():
                path = dist / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(html, encoding="utf-8")
            check = checkout / "agent" / "check.mjs"
            check.parent.mkdir(parents=True)
            check.write_text(CAPITAL_CHECK_V27, encoding="utf-8")
            before = snapshot(checkout)

            dry = run_generator(script, checkout)
            self.assertEqual(dry.returncode, 1, dry.stderr)
            self.assertIn("would change", dry.stdout)
            self.assertEqual(snapshot(checkout), before)

            written = run_generator(script, checkout, "--write")
            self.assertEqual(written.returncode, 0, written.stderr)
            self.assertIn("updated", written.stdout)
            after = snapshot(checkout)
            self.assertNotEqual(after, before)

            again = run_generator(script, checkout)
            self.assertEqual(again.returncode, 0, again.stderr)
            self.assertIn("0 files would change", again.stdout)
            self.assertEqual(snapshot(checkout), after)

            rewrite = run_generator(script, checkout, "--write")
            self.assertEqual(rewrite.returncode, 0, rewrite.stderr)
            self.assertEqual(snapshot(checkout), after)

            self.assert_capital_checkout(checkout, old)

    def test_fresh_check_injection_uses_current_legal_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            checkout = Path(tmp)
            path = checkout / "agent" / "check.mjs"
            path.parent.mkdir()
            path.write_text(
                'import assert from "node:assert/strict";\n'
                'assert.deepEqual(current.match(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/g), '
                'original.match(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/g), '
                '"Existing analytics and scripts preserved");\n',
                encoding="utf-8",
            )
            changes = {}
            self.mod.update_checks(checkout, changes)
            updated = changes[path]
            self.assertIn("const executableScripts = ", updated)
            self.assertIn("assert.equal(org.legalName, 'QueLux Enterprises LLC');", updated)
            self.assertNotIn("Quelux", updated)
            self.assertIn("Existing analytics and scripts preserved", updated)
            self.assertNotIn("assert.deepEqual(current.match(/<script", updated)

    def prior_schema(self, old_sentence):
        blocks = [
            {
                "@context": "https://schema.org",
                "@type": "Organization",
                "url": "https://capital.questluxo.com/",
                "legalName": "Quelux Enterprises LLC",
                "email": "denzel@questluxo.com",
                "description": old_sentence,
            },
            {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "url": "https://capital.questluxo.com/",
            },
            {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "url": "https://capital.questluxo.com/",
                "mainEntity": [],
            },
            {
                "@context": "https://schema.org",
                "@type": "Article",
                "headline": "Working capital notes",
                "publisher": {
                    "@type": "Organization",
                    "name": "Quest Luxo Capital Advisory",
                    "url": "https://capital.questluxo.com/",
                },
            },
        ]
        return "\n".join(
            f'<script type="application/ld+json">{json.dumps(block)}</script>'
            for block in blocks
        )

    def assert_capital_checkout(self, checkout, old_sentence):
        mod = self.mod
        expected_canonical = {
            "index.html": "https://capital.questluxo.com/",
            "start/index.html": "https://capital.questluxo.com/start/",
            "invoice-factoring/index.html": "https://capital.questluxo.com/invoice-factoring",
            "notes/index.html": "https://capital.questluxo.com/notes",
        }
        for name, canonical in expected_canonical.items():
            html = (checkout / "dist" / name).read_text(encoding="utf-8")
            self.assertEqual(CANONICAL.findall(html), [f'<link rel="canonical" href="{canonical}">'])
            self.assertIn(form("inquiry-form"), html)
            self.assertEqual(html.count("Quelux Enterprises LLC"), 1)
            self.assertNotIn(old_sentence, html)
            self.assertEqual(
                executable_scripts(html),
                [
                    '<script src="/analytics.js"></script>',
                    "<script>window.dataLayer=window.dataLayer||[];</script>",
                ],
            )
            parsed = nodes(html)
            types = [node["@type"] for node in parsed]
            self.assertEqual(types.count("Organization"), 1)
            self.assertEqual(types.count("WebSite"), 1)
            org = next(node for node in parsed if node["@type"] == "Organization")
            site = next(node for node in parsed if node["@type"] == "WebSite")
            self.assertEqual(org["legalName"], "QueLux Enterprises LLC")
            self.assertEqual(org["email"], "info@questluxo.com")
            self.assertEqual(org["contactPoint"]["email"], "info@questluxo.com")
            self.assertEqual(org["description"], mod.DESCRIPTION)
            self.assertEqual(org["url"], "https://capital.questluxo.com/")
            self.assertEqual(org["sameAs"], CAPITAL_SAME_AS)
            self.assertEqual(site["publisher"], {"@id": org["@id"]})
            for raw in JSON_LD.findall(html):
                self.assertNotIn("Quelux", raw)
                self.assertNotIn("denzel@questluxo.com", raw)
            if name in CAPITAL_FAQS:
                faq = next(node for node in parsed if node["@type"] == "FAQPage")
                self.assertEqual(faq["url"], canonical)
                self.assertEqual(faq["@id"], canonical + "#faq")
                self.assertEqual(
                    [(item["name"], item["acceptedAnswer"]["text"]) for item in faq["mainEntity"]],
                    CAPITAL_FAQS[name],
                )
            else:
                self.assertNotIn("FAQPage", types)
                self.assertIn(mod.DESCRIPTION, html)
        index = (checkout / "dist" / "index.html").read_text(encoding="utf-8")
        article = next(node for node in nodes(index) if node["@type"] == "Article")
        self.assertEqual(article["headline"], "Working capital notes")
        self.assertEqual(article["publisher"]["@id"], "https://capital.questluxo.com/#organization")
        check = (checkout / "agent" / "check.mjs").read_text(encoding="utf-8")
        self.assertEqual(
            check,
            CAPITAL_CHECK_V27.replace(
                "assert.equal(org.legalName, 'Quelux Enterprises LLC');",
                "assert.equal(org.legalName, 'QueLux Enterprises LLC');",
            ),
        )
        self.assertIn("executableScripts(current), executableScripts(original)", check)


class PropertySchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = load_module("property_schema")

    def test_brand_kit_constants(self):
        mod = self.mod
        self.assertEqual(mod.LEGAL_NAME, "QueLux Enterprises LLC")
        self.assertNotIn(",", mod.LEGAL_NAME)
        self.assertEqual(mod.ORGANIZATION["legalName"], mod.LEGAL_NAME)
        self.assertEqual(mod.ORGANIZATION["email"], "info@questluxo.com")
        self.assertEqual(mod.ORGANIZATION["contactPoint"]["email"], "info@questluxo.com")
        self.assertEqual(mod.ORGANIZATION["description"], mod.DESCRIPTION)
        self.assertIn(mod.LEGAL_NAME, mod.DESCRIPTION)
        self.assertEqual(mod.ORGANIZATION["sameAs"], PROPERTY_SAME_AS)
        self.assertEqual(mod.FAQ, PROPERTY_FAQ)
        self.assertEqual(
            mod.ORGANIZATION["contactPoint"]["url"],
            "https://realty.questluxo.com/#property-form",
        )
        self.assertNotIn("denzel@questluxo.com", Path(mod.__file__).read_text(encoding="utf-8"))

    def test_prepare_updates_old_sentence_without_a_second_paragraph(self):
        mod = self.mod
        old = prior_sentence(mod)
        heading = "Sound fundamentals. Thoughtful acquisitions.</h2>"
        existing = (
            "<!DOCTYPE html><html><head><style>\n"
            "/* existing-seller-faq */\n"
            ".seller-faq summary { font-weight: 650; }\n"
            "</style></head><body>\n"
            f"<h2>{heading}\n<p>{old}</p>\n"
            f"{property_faq_block()}\n"
            '  <nav class="wrap guides-nav" aria-label="Guides"></nav>\n'
            "</body></html>"
        )
        updated, pairs = mod.prepare("index.html", existing)
        self.assertEqual(pairs, PROPERTY_FAQ)
        self.assertEqual(updated.count(f"<p>{mod.DESCRIPTION}</p>"), 1)
        self.assertNotIn(old, updated)
        self.assertNotIn("acquisitions.</h2><p>", updated)
        self.assertIn(f"acquisitions.</h2>\n<p>{mod.DESCRIPTION}</p>", updated)
        self.assertEqual(updated.count("/* existing-seller-faq */"), 1)
        self.assertNotIn(".seller-faq { padding-block", updated)
        self.assertEqual(updated.count(property_faq_block()), 1)
        self.assertEqual(mod.prepare("index.html", updated)[0], updated)

        missing = existing.replace(f"<p>{old}</p>\n", "")
        inserted, _pairs = mod.prepare("index.html", missing)
        self.assertEqual(inserted.count(f"<p>{mod.DESCRIPTION}</p>"), 1)
        self.assertIn(f"{heading}<p>{mod.DESCRIPTION}</p>", inserted)
        self.assertEqual(mod.prepare("index.html", inserted)[0], inserted)

    def test_v19_write_then_recheck_is_idempotent(self):
        mod = self.mod
        old = prior_sentence(mod)
        script = ROOT / "tools" / "sites" / "property_schema.py"
        index = f"""<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Quest Luxo Property Acquisitions</title>
<link rel="canonical" href="https://realty.questluxo.com/">
<style>
/* existing-seller-faq */
.seller-faq summary {{ font-weight: 650; }}
</style>
<script src="/analytics.js"></script>
<script type="application/ld+json">{json.dumps({
    "@context": "https://schema.org",
    "@type": "Organization",
    "url": "https://realty.questluxo.com/",
    "legalName": "Quelux Enterprises LLC",
    "email": "denzel@questluxo.com",
    "description": old,
})}</script>
</head><body>
<h2>Sound fundamentals. Thoughtful acquisitions.</h2>
<p>{old}</p>
{property_faq_block()}
  <nav class="wrap guides-nav" aria-label="Guides"></nav>
{form("leadForm")}
</body></html>
"""
        guide = f"""<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Quest Luxo Realty</title>
<link rel="canonical" href="https://realty.questluxo.com/selling-mobile-homes-and-parks.html">
<script src="/guide.js"></script>
</head><body>
<h1>Quest Luxo Realty guide</h1>
{form("leadForm")}
</body></html>
"""
        with tempfile.TemporaryDirectory() as tmp:
            checkout = Path(tmp)
            dist = checkout / "dist"
            dist.mkdir()
            (dist / "index.html").write_text(index, encoding="utf-8")
            (dist / "selling-mobile-homes-and-parks.html").write_text(guide, encoding="utf-8")
            sentinel = checkout / "agent" / "check.mjs"
            sentinel.parent.mkdir()
            sentinel.write_text("/* property checks stay untouched */\n", encoding="utf-8")
            before = snapshot(checkout)

            dry = run_generator(script, checkout)
            self.assertEqual(dry.returncode, 1, dry.stderr)
            self.assertEqual(snapshot(checkout), before)

            written = run_generator(script, checkout, "--write")
            self.assertEqual(written.returncode, 0, written.stderr)
            after = snapshot(checkout)

            again = run_generator(script, checkout)
            self.assertEqual(again.returncode, 0, again.stderr)
            self.assertIn("0 files would change", again.stdout)
            self.assertEqual(snapshot(checkout), after)

            rewrite = run_generator(script, checkout, "--write")
            self.assertEqual(rewrite.returncode, 0, rewrite.stderr)
            self.assertEqual(snapshot(checkout), after)
            self.assertEqual(after["agent/check.mjs"], before["agent/check.mjs"])

            home = (dist / "index.html").read_text(encoding="utf-8")
            guide_html = (dist / "selling-mobile-homes-and-parks.html").read_text(encoding="utf-8")
            self.assertEqual(home.count(f"<p>{mod.DESCRIPTION}</p>"), 1)
            self.assertNotIn(old, home)
            self.assertNotIn("acquisitions.</h2><p>", home)
            self.assertIn(property_faq_block(), home)
            self.assertEqual(home.count("/* existing-seller-faq */"), 1)
            self.assertNotIn(".seller-faq { padding-block", home)
            self.assertIn(form("leadForm"), home)
            self.assertIn(form("leadForm"), guide_html)
            self.assertNotIn("Quest Luxo Realty", guide_html)
            self.assertIn("<h1>Quest Luxo Property Acquisitions guide</h1>", guide_html)
            self.assertIn("<title>Quest Luxo Property Acquisitions</title>", guide_html)
            self.assertEqual(
                CANONICAL.findall(home),
                ['<link rel="canonical" href="https://realty.questluxo.com/">'],
            )
            self.assertEqual(
                CANONICAL.findall(guide_html),
                ['<link rel="canonical" href="https://realty.questluxo.com/selling-mobile-homes-and-parks.html">'],
            )
            self.assertEqual(executable_scripts(home), ['<script src="/analytics.js"></script>'])
            self.assertEqual(executable_scripts(guide_html), ['<script src="/guide.js"></script>'])
            for html, expect_faq in ((home, True), (guide_html, False)):
                parsed = nodes(html)
                types = [node["@type"] for node in parsed]
                org = next(node for node in parsed if node["@type"] == "Organization")
                self.assertEqual(org["legalName"], "QueLux Enterprises LLC")
                self.assertEqual(org["email"], "info@questluxo.com")
                self.assertEqual(org["contactPoint"]["email"], "info@questluxo.com")
                self.assertEqual(org["url"], "https://realty.questluxo.com/")
                self.assertEqual(org["sameAs"], PROPERTY_SAME_AS)
                self.assertEqual(types.count("Organization"), 1)
                self.assertEqual(types.count("WebSite"), 1)
                for raw in JSON_LD.findall(html):
                    self.assertNotIn("Quelux", raw)
                    self.assertNotIn("denzel@questluxo.com", raw)
                if expect_faq:
                    faq = next(node for node in parsed if node["@type"] == "FAQPage")
                    self.assertEqual(faq["url"], "https://realty.questluxo.com/")
                    self.assertEqual(
                        [(item["name"], item["acceptedAnswer"]["text"]) for item in faq["mainEntity"]],
                        PROPERTY_FAQ,
                    )
                else:
                    self.assertNotIn("FAQPage", types)
            self.assertEqual(home.count("Quelux Enterprises LLC"), 1)
            self.assertEqual(guide_html.count("Quelux Enterprises LLC"), 1)


if __name__ == "__main__":
    unittest.main()
