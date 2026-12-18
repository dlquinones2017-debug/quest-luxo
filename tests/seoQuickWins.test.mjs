import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); } catch (error) {
      if (!specifier.startsWith(".")) throw error;
      for (const suffix of [".ts", "/index.ts"]) {
        try { return next(specifier + suffix, context); } catch {}
      }
      throw error;
    }
  },
});

const { collectionRegistry } = await import("../src/data/collectionRegistry.ts");
const { collectionPath, referencePath } = await import("../src/lib/routes/collectionRoutes.ts");
const { validateStructuredData } = await import("../src/lib/seo/structuredDataContract.ts");
const { SERVICE_AREA_LINE, SITEMAP_LASTMOD, PUBLIC_STREET_ADDRESS } = await import("../src/data/organizationProfile.ts");

const referenceMeta = (collection, asset) =>
  asset.questLuxoView ??
  `Quest Luxo reference profile for ${collection.brand} ${collection.name} ${asset.displayReference ?? asset.reference}.`;

test("family hubs no longer reuse a reference meta description", () => {
  const duplicates = [];
  for (const collection of collectionRegistry) {
    for (const asset of collection.assets) {
      if (collection.description === referenceMeta(collection, asset)) {
        duplicates.push(`${collectionPath(collection.brandSlug, collection.slug)} = ${referencePath(collection.brandSlug, collection.slug, asset.reference)}`);
      }
    }
  }
  assert.deepEqual(duplicates, []);
  const rewritten = [
    "patek-philippe/aquanaut",
    "tudor/pelagos",
    "breitling/superocean",
    "hublot/classic-fusion",
    "hublot/aerofusion",
    "hublot/big-bang-unico",
    "hublot/spirit-of-big-bang",
    "vacheron-constantin/historiques",
    "vacheron-constantin/traditionnelle",
    "vacheron-constantin/american-1921",
    "tudor/black-bay-chrono",
    "franck-muller/rabbit",
    "franck-muller/crazy-hours",
    "franck-muller/yachting",
    "jaeger-lecoultre/master-control",
    "jaeger-lecoultre/master-grande-tradition",
  ];
  const descriptions = rewritten.map((key) => {
    const collection = collectionRegistry.find((entry) => `${entry.brandSlug}/${entry.slug}` === key);
    assert.ok(collection, key);
    assert.ok(collection.description.length <= 160, `${key} is ${collection.description.length} characters`);
    return collection.description;
  });
  assert.equal(new Set(descriptions).size, descriptions.length);
});

test("structured data matches schema.org and Google FAQ and Organization rules", () => {
  const checks = validateStructuredData("https://questluxo.com");
  const failed = checks.filter((check) => !check.ok);
  assert.deepEqual(failed, [], failed.map((check) => `${check.id}: ${check.detail}`).join("\n"));
});

test("service area, sitemap, contact redirect, and photography credits stay in scope", async () => {
  const [about, footer, faqPage, faqComponent, contact, sitemap, credits] = await Promise.all([
    readFile(new URL("../src/pages/about.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/faq.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/components/FAQ.astro", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/contact.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/sitemap.xml.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/photography-credits.astro", import.meta.url), "utf8"),
  ]);

  assert.match(about, /SERVICE_AREA_LINE/);
  assert.match(about, /PUBLIC_ENTITY_SUMMARY/);
  assert.match(about, /aboutPageStructuredData/);
  assert.match(footer, /SERVICE_AREA_LINE/);
  assert.match(footer, /PUBLIC_EMAIL/);
  assert.doesNotMatch(footer, /denzel@questluxo\.com/);
  assert.equal(SERVICE_AREA_LINE, "Serving clients in Atlanta and across Georgia, with nationwide remote service.");
  assert.doesNotMatch(footer, new RegExp(PUBLIC_STREET_ADDRESS.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(faqPage, /titleLevel="h1"/);
  assert.match(faqPage, /clientFaqStructuredData/);
  assert.match(faqComponent, /clientFaqItems/);
  assert.doesNotMatch(faqComponent, /How does direct sourcing work\?/);
  assert.match(contact, /redirect\(/);
  assert.match(contact, /301/);
  assert.doesNotMatch(sitemap, /photography-credits/);
  assert.doesNotMatch(sitemap, /"\/contact"/);
  assert.match(sitemap, /SITEMAP_LASTMOD/);
  assert.equal(SITEMAP_LASTMOD, "2026-12-18");
  assert.match(credits, /noindex,follow/);
});
