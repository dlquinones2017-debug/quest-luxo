import type { WatchPhotograph } from "./watchPhotography";
import { clearedSprintPhotographySeeds } from "../../data/photography-cleared-sprint.ts";

/**
 * Public credits only. Drive file IDs, clearance notes, and internal paths
 * stay in the photography data files and are not copied into this view.
 */
export interface PublicPhotographyCredit {
  anchorId: string;
  brand: string;
  collection: string;
  reference: string;
  model?: string;
  provider: string;
  licenceType: string;
  licenceUrl?: string;
  sourceUrl?: string;
}

const PRIVATE_MARKER = /drive\.google\.com|preserved raw|docs\/|command center/i;
const INTERNAL_PROCESS =
  /founder-supplied|native zip|digital asset library|asset review|execution review|founder clearance|separate credits|sha-?256|clearance record/i;
const PRIVATE_HOSTS = new Set([
  "drive.google.com",
  "docs.google.com",
  "drive.usercontent.google.com",
]);

interface PublicSeed {
  assetId?: string;
  src: string;
  sourceUrl: string;
  model: string;
}

const visible = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  if (!trimmed || PRIVATE_MARKER.test(trimmed)) return undefined;
  return trimmed;
};

const publicHttps = (value: string | undefined): string | undefined => {
  const trimmed = visible(value);
  if (!trimmed) return undefined;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" || url.username || url.password) return undefined;
  const host = url.hostname.toLowerCase();
  if (PRIVATE_HOSTS.has(host) || host.endsWith(".googleusercontent.com")) return undefined;
  if (PRIVATE_MARKER.test(url.href)) return undefined;
  return url.href;
};

const publicProvider = (value: string, brand: string): string => {
  const fallback = `${brand} product photography`;
  const trimmed = visible(value);
  if (!trimmed) return fallback;
  const kept = trimmed
    .split(/(?<=\.)\s+/)
    .filter((sentence) => !INTERNAL_PROCESS.test(sentence))
    .join(" ")
    .trim()
    .replace(/[;.]\s*$/, "");
  if (!kept || INTERNAL_PROCESS.test(kept) || PRIVATE_MARKER.test(kept)) return fallback;
  return kept;
};

const slug = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const creditAnchor = (photo: WatchPhotograph, index: number): string => {
  const parts = [photo.brand, photo.collection, photo.reference].map(slug).filter(Boolean);
  return `credit-${parts.join("-") || "watch"}-${index + 1}`;
};

const seeds = clearedSprintPhotographySeeds as readonly PublicSeed[];
const seedByAssetId = new Map(
  seeds.flatMap((seed) => (seed.assetId ? [[seed.assetId, seed] as const] : []))
);
const seedsBySrc = new Map<string, PublicSeed[]>();
for (const seed of seeds) {
  const group = seedsBySrc.get(seed.src) ?? [];
  group.push(seed);
  seedsBySrc.set(seed.src, group);
}

const seedFor = (photo: WatchPhotograph): PublicSeed | undefined => {
  const byAsset = seedByAssetId.get(photo.assetId);
  if (byAsset) return byAsset;
  const matches = seedsBySrc.get(photo.src) ?? [];
  return matches.length === 1 ? matches[0] : undefined;
};

export function publicPhotographyCredits(
  photos: readonly WatchPhotograph[]
): PublicPhotographyCredit[] {
  const credits: PublicPhotographyCredit[] = [];

  photos.forEach((photo, index) => {
    const brand = visible(photo.brand);
    const collection = visible(photo.collection);
    const reference = visible(photo.reference);
    if (!brand || !collection || !reference) return;

    const seed = seedFor(photo);
    const model = visible(seed?.model);
    const provider = publicProvider(photo.photographer, brand);
    const licenceLabel = visible(photo.licenseLabel);
    const sourceUrl = publicHttps(seed?.sourceUrl) ?? publicHttps(photo.sourceUrl);
    const licenceUrl = publicHttps(photo.licenseUrl);

    credits.push({
      anchorId: creditAnchor(photo, index),
      brand,
      collection,
      reference,
      ...(model &&
      model.localeCompare(reference, undefined, { sensitivity: "accent" }) !== 0 &&
      model.localeCompare(collection, undefined, { sensitivity: "accent" }) !== 0
        ? { model }
        : {}),
      provider: visible(provider) ?? `${brand} product photography`,
      licenceType:
        licenceLabel && !/founder-cleared/i.test(licenceLabel)
          ? licenceLabel
          : "Displayed with permission",
      ...(licenceUrl && licenceUrl !== sourceUrl ? { licenceUrl } : {}),
      ...(sourceUrl ? { sourceUrl } : {}),
    });
  });

  return credits;
}
