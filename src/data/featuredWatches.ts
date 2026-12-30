import { existsSync } from "node:fs";
import { join } from "node:path";
import { collectionRegistry } from "./collectionRegistry";
import { watchPhotographs } from "./watch-photography";
import type { WatchPhotograph } from "../lib/media/watchPhotography";
import { referencePath } from "../lib/routes/collectionRoutes";

// Homepage proof uses only manufacturer photographs already in the repo:
// website-approved, white background, rights cleared, and a manufacturer source URL.
// Dealer and listing photos (Watchfinder, The 1916 Company, Sheiban, JW Oomiya, and
// similar retailers) stay out, even when the catalogue marks them website-approved.
// The Audemars Piguet Royal Oak 15510ST file is manufacturer photography on white,
// but the only cleared original is 329×514, so it is not used beside the 1200px shots.

const MANUFACTURER_HOSTS: Readonly<Record<string, readonly string[]>> = {
  Rolex: ["www.rolex.com", "rolex.com"],
  "Patek Philippe": ["www.patek.com", "patek.com"],
  Cartier: ["www.cartier.com", "int.cartier.com", "cartier.com"],
  Omega: ["www.omegawatches.com", "www.omegawatches.jp", "omegawatches.com", "omegawatches.jp"],
  "Vacheron Constantin": ["www.vacheron-constantin.com", "vacheron-constantin.com"],
  Breitling: ["www.breitling.com", "breitling.com"],
};

const DEALER_SOURCE = /watchfinder|1916|sheiban|oomiya|zadok|gray and sons|watchguy|swisswatches|juwelier|uhrinstinkt|watches of switzerland|watch pages|hosted by|retailer photography/i;

const selection = [
  { assetId: "rolex-submariner-124060-web-verified", name: "Submariner" },
  { assetId: "patek-nautilus-5811-1g-001-founder-cleared", name: "Nautilus" },
  { assetId: "cartier-santos-wssa0018-web-verified", name: "Santos de Cartier" },
  { assetId: "omega-aqua-terra-220-10-41-21-03-001-founder-cleared", name: "Aqua Terra" },
  { assetId: "vacheron-overseas-4520v-210a-b128-founder-cleared", name: "Overseas" },
  { assetId: "breitling-navitimer-ab0138211b1a1-web-verified", name: "Navitimer" },
] as const;

export interface FeaturedWatch {
  assetId: string;
  brand: string;
  name: string;
  reference: string;
  src: string;
  alt: string;
  href: string;
}

export function featuredWatchQualifies(photo: WatchPhotograph): boolean {
  if (!photo.websiteApproved || photo.background !== "white" || !photo.hero) return false;
  if (!photo.authenticPhotography || !photo.exactConfigurationVerified) return false;
  if (photo.commercialUse !== "allowed" && photo.commercialUse !== "allowed-with-conditions") return false;
  if (!photo.usageConditionsSatisfied || photo.rightsExpiresAt !== null) return false;
  if (!/^\/images\/watches\/[a-z0-9/_-]+\.webp$/.test(photo.src)) return false;
  const provenance = `${photo.photographer}\n${photo.sourceUrl}\n${photo.licenseRecord}\n${photo.attribution}`;
  if (DEALER_SOURCE.test(provenance)) return false;
  let host = "";
  try {
    host = new URL(photo.sourceUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!(MANUFACTURER_HOSTS[photo.brand] ?? []).includes(host)) return false;
  const brandLead = photo.brand.split(" ")[0]?.toLowerCase() ?? "";
  return brandLead.length > 0 && photo.photographer.toLowerCase().includes(brandLead);
}

function collectionFor(photo: WatchPhotograph) {
  const matches = collectionRegistry.filter(
    (collection) =>
      collection.brand === photo.brand &&
      collection.assets.some((asset) => asset.reference === photo.reference),
  );
  return matches.find((collection) => collection.name === photo.collection) ?? matches[0];
}

export function buildFeaturedWatches(
  photos: readonly WatchPhotograph[] = watchPhotographs,
): readonly FeaturedWatch[] {
  return selection.map((item) => {
    const photo = photos.find((candidate) => candidate.assetId === item.assetId);
    if (!photo) throw new Error(`Featured watch photo missing: ${item.assetId}`);
    if (!featuredWatchQualifies(photo)) {
      throw new Error(`Featured watch failed the manufacturer photo check: ${item.assetId}`);
    }
    const imagePath = join(process.cwd(), "public", photo.src.replace(/^\//, ""));
    if (!existsSync(imagePath)) {
      throw new Error(`Featured watch image file missing: ${photo.src}`);
    }
    const collection = collectionFor(photo);
    if (!collection) throw new Error(`Featured watch has no collection page: ${photo.reference}`);
    return {
      assetId: photo.assetId,
      brand: photo.brand,
      name: item.name,
      reference: photo.reference,
      src: photo.src,
      alt: photo.alt,
      href: referencePath(collection.brandSlug, collection.slug, photo.reference),
    };
  });
}

export const featuredWatches = buildFeaturedWatches();
