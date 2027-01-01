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

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

const webpSize = (bytes) => {
  if (bytes.subarray(0, 4).toString() !== "RIFF" || bytes.subarray(8, 12).toString() !== "WEBP") {
    return null;
  }
  if (bytes.subarray(12, 16).toString() === "VP8X") {
    return {
      width: 1 + bytes.readUIntLE(24, 3),
      height: 1 + bytes.readUIntLE(27, 3),
    };
  }
  if (bytes.subarray(12, 16).toString() === "VP8L") {
    const b1 = bytes[21];
    const b2 = bytes[22];
    const b3 = bytes[23];
    const b4 = bytes[24];
    return {
      width: 1 + (((b2 & 0x3f) << 8) | b1),
      height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
    };
  }
  const marker = bytes.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
  if (marker === -1) return null;
  return {
    width: bytes.readUInt16LE(marker + 3) & 0x3fff,
    height: bytes.readUInt16LE(marker + 5) & 0x3fff,
  };
};

test("featured watches are cleared manufacturer photos with collection links", async () => {
  const { featuredWatches, featuredWatchQualifies } = await import("../src/data/featuredWatches.ts");
  const { watchPhotographs } = await import("../src/data/watch-photography.ts");

  assert.ok(featuredWatches.length >= 3 && featuredWatches.length <= 6);
  assert.deepEqual(
    featuredWatches.map((watch) => watch.href),
    [
      "/collections/rolex/submariner/124060",
      "/collections/patek-philippe/nautilus/5811-1g",
      "/collections/cartier/santos-de-cartier/wssa0018",
      "/collections/omega/aqua-terra/220-10-41-21-03-001",
      "/collections/vacheron-constantin/overseas/4520v",
      "/collections/breitling/navitimer/ab0138211b1a1",
    ],
  );

  for (const watch of featuredWatches) {
    const photo = watchPhotographs.find((candidate) => candidate.assetId === watch.assetId);
    assert.equal(featuredWatchQualifies(photo), true, watch.assetId);
    assert.equal(watch.alt, photo.alt);
    assert.doesNotMatch(`${watch.src} ${watch.alt} ${photo.photographer} ${photo.sourceUrl}`, /watchfinder|1916|sheiban|oomiya/i);
    const bytes = await readFile(new URL(`../public${watch.src}`, import.meta.url));
    const size = webpSize(bytes);
    assert.ok(size && size.width >= 1000 && size.height >= 1000, `${watch.src} is ${size?.width}x${size?.height}`);
  }
});

test("the homepage replaces the dial and names the founder without invented proof", async () => {
  const [hero, index, about, founder, footer] = await Promise.all([
    read("src/components/Hero.astro"),
    read("src/pages/index.astro"),
    read("src/pages/about.astro"),
    read("src/components/FounderNote.astro"),
    read("src/components/Footer.astro"),
  ]);

  assert.match(hero, /FeaturedWatches/);
  assert.doesNotMatch(hero, /timepiece-art|class="dial"|Intelligence in every detail/);
  assert.match(index, /FounderNote/);
  assert.match(about, /FounderNote/);
  assert.match(founder, /Denzel Quinones/);
  assert.match(founder, /Founder/);
  assert.match(founder, /How a request works/);
  assert.match(founder, /Tell us the watch\./);
  assert.match(founder, /We check the watch, the seller, and the paperwork before you see it\./);
  assert.match(founder, /You approve that exact watch, and the terms, before you commit\./);
  assert.match(founder, /Quest Luxo is operated by QueLux Enterprises LLC\./);
  assert.match(founder, /I started Quest Luxo to make buying and selling a fine watch feel simple\. Every watch gets checked before you see it, and nothing moves until you approve it\./);
  assert.match(founder, /const headshotSrc: string \| null = null/);
  assert.match(founder, /headshotSrc &&/);
  assert.doesNotMatch(founder, /headshot-slot/);
  assert.equal(founder.includes(["TO", "DO"].join("")), false);
  assert.doesNotMatch(`${founder}\n${index}\n${about}`, /testimonial|review stars|years of experience|clients served/i);
  assert.match(footer, /Quest Luxo is operated by QueLux Enterprises LLC\./);
  assert.match(about, /QueLux Enterprises LLC/);
  assert.doesNotMatch(`${founder}\n${footer}\n${about}`, /Quelux Enterprises LLC/);
});

test("the organization logo and the default share image are different files", async () => {
  const [layout, profile] = await Promise.all([
    read("src/layouts/BaseLayout.astro"),
    read("src/data/organizationProfile.ts"),
  ]);
  assert.match(profile, /logo = new URL\("\/images\/quest-luxo-logo\.webp"/);
  assert.match(layout, /socialImagePath = "\/images\/ql-og-social-1200x630-master-dark-on-ink\.png"/);
  assert.doesNotMatch(layout, /socialImagePath = "\/images\/quest-luxo-logo\.webp"/);
  assert.doesNotMatch(layout, /logo: socialImageUrl/);

  const bytes = await readFile(new URL("../public/images/ql-og-social-1200x630-master-dark-on-ink.png", import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});
