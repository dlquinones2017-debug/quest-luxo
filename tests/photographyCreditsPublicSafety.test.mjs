import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!specifier.startsWith(".")) throw error;
      for (const suffix of [".ts", "/index.ts"]) {
        try {
          return next(specifier + suffix, context);
        } catch {
          /* try the next suffix */
        }
      }
      throw error;
    }
  },
});

const { watchPhotographs } = await import("../src/data/watch-photography.ts");
const { clearedSprintPhotographySeeds } = await import("../src/data/photography-cleared-sprint.ts");
const { publicPhotographyCredits } = await import("../src/lib/media/publicPhotographyCredits.ts");
const { GET: renderSitemap } = await import("../src/pages/sitemap.xml.ts");

const PRIVATE_TEXT = /drive\.google\.com|Preserved RAW|docs\/|Command Center/i;

const renderCredits = (credits) =>
  credits
    .map(
      (credit) =>
        `<article id="${credit.anchorId}">` +
        `<h2>${credit.brand} ${credit.collection}</h2>` +
        `<p>Reference: ${credit.reference}</p>` +
        (credit.model ? `<p>Model: ${credit.model}</p>` : "") +
        `<p>Image provider: ${credit.provider}</p>` +
        `<p>Licence: ${credit.licenceType}</p>` +
        (credit.licenceUrl ? `<a href="${credit.licenceUrl}">` : "") +
        (credit.sourceUrl ? `<a href="${credit.sourceUrl}">` : "") +
        `</article>`
    )
    .join("\n");

test("rendered photography credits and sitemap omit internal records", async () => {
  const page = await readFile(new URL("../src/pages/photography-credits.astro", import.meta.url), "utf8");
  assert.match(page, /robots="noindex,follow"/);
  assert.match(page, /publicPhotographyCredits/);
  assert.doesNotMatch(page, /licenseRecord|attribution|assetId|photo\.sourceUrl|photo\.src|drive\.google/);

  const credits = publicPhotographyCredits(
    watchPhotographs.filter((photo) => photo.websiteApproved)
  );
  const html = renderCredits(credits);
  const sitemapResponse = renderSitemap({
    site: new URL("https://questluxo.com"),
  });
  const sitemap = await sitemapResponse.text();

  assert.ok(credits.length > 20, `expected published credits, found ${credits.length}`);
  assert.doesNotMatch(html, PRIVATE_TEXT);
  assert.doesNotMatch(sitemap, PRIVATE_TEXT);
  assert.doesNotMatch(sitemap, /photography-credits/);

  for (const credit of credits) {
    assert.match(credit.anchorId, /^credit-[a-z0-9-]+-\d+$/);
  }

  const driveIds = clearedSprintPhotographySeeds.map((seed) => seed.rawDriveFileId);
  assert.ok(driveIds.length > 100);
  for (const driveId of driveIds) {
    assert.equal(html.includes(driveId), false, driveId);
    assert.equal(sitemap.includes(driveId), false, driveId);
  }

  const expansion = await readFile(new URL("../src/data/photography-expansion.ts", import.meta.url), "utf8");
  const cleared = await readFile(new URL("../src/data/photography-cleared-sprint.ts", import.meta.url), "utf8");
  assert.match(expansion, /Preserved RAW file/);
  assert.match(cleared, /Command Center/);
  assert.match(cleared, /drive\.google\.com/);
  assert.match(cleared, /docs\//);
});
