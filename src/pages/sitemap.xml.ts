import type { APIRoute } from "astro";
import { brands } from "../data/brands";
import { collectionRegistry } from "../data/collectionRegistry";
import { getLiveComparisonGuides } from "../lib/comparisons/comparisonGuideRegistry";
import {
  brandPath,
  collectionPath,
  referencePath,
} from "../lib/routes/collectionRoutes";
import { SITEMAP_LASTMOD } from "../data/organizationProfile";

export const prerender = true;

const staticPaths = [
  "/",
  "/about",
  "/begin-your-quest/",
  "/collections",
  "/enterprises",
  "/faq",
  "/guides",
  "/guides/authenticate-pre-owned-watch",
  "/guides/bracelet-and-condition-checklist",
  "/guides/buy-pre-owned-watch-safely",
  "/guides/full-set-box-and-papers",
  "/guides/consign-vs-sell-watch",
  "/guides/grey-market-vs-authorized-dealer",
  "/guides/how-much-is-my-watch-worth",
  "/guides/how-to-ship-luxury-watch",
  "/guides/sell-inherited-watch",
  "/intelligence",
  "/privacy",
  "/sell-audemars-piguet",
  "/sell-patek-philippe",
  "/sell-rolex",
  "/sell-your-watch",
  "/sms-updates/",
  "/terms",
  "/trade-up-and-buyback",
  "/transaction-standards",
  "/watch-broker-atlanta",
  "/watch-consignment",
  "/watch-sourcing",
];

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL("https://quest-luxo-production.onrender.com");
  const paths = new Set(staticPaths);

  for (const brand of brands) paths.add(brandPath(brand.slug));
  for (const collection of collectionRegistry) {
    paths.add(collectionPath(collection.brandSlug, collection.slug));
    for (const asset of collection.assets) {
      paths.add(
        referencePath(
          collection.brandSlug,
          collection.slug,
          asset.reference
        )
      );
    }
  }
  // Do not publish dormant comparison guides until deliberately activated.
  for (const guide of getLiveComparisonGuides()) paths.add(guide.canonicalPath);

  const urls = [...paths]
    .sort()
    .map(
      (path) =>
        `  <url><loc>${escapeXml(new URL(path, origin).href)}</loc><lastmod>${SITEMAP_LASTMOD}</lastmod></url>`
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `${urls}\n</urlset>\n`,
    {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Type": "application/xml; charset=utf-8",
      },
    }
  );
};
