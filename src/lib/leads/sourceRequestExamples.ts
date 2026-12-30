import { brands } from "../../data/brands.ts";
import { collectionRegistry } from "../../data/collectionRegistry.ts";
import { watchPhotographs } from "../../data/watch-photography.ts";
import type { WatchPhotograph } from "../media/watchPhotography.ts";
import type { SourceLook } from "./sourceRequest.ts";
import type { SourceRequestExample } from "./sourceRequestExampleSelect.ts";

export type { SourceRequestExample };
export { selectSourceRequestExamples } from "./sourceRequestExampleSelect.ts";

const DEALER_SOURCE =
  /watchfinder|1916|sheiban|oomiya|zadok|gray and sons|watchguy|swisswatches|juwelier|uhrinstinkt|watches of switzerland|watch pages|hosted by|retailer photography/i;

const STYLE_COLLECTIONS: Readonly<Record<Exclude<SourceLook, "known-model">, readonly string[]>> = {
  dress: [
    "Datejust",
    "Day-Date",
    "Perpetual 1908",
    "Reverso",
    "Lange 1",
    "Classique",
    "Calatrava",
    "Tank",
    "Ballon Bleu",
    "Portofino",
    "De Ville Prestige",
    "Patrimony",
    "Traditionnelle",
    "Master Control",
    "Chronomètre Bleu",
    "American 1921",
    "Prince",
    "Constellation",
    "Marine",
  ],
  sport: [
    "Oyster Perpetual",
    "Explorer",
    "Santos de Cartier",
    "Aqua Terra",
    "Overseas",
    "Nautilus",
    "Royal Oak",
    "Laureato",
    "Black Bay",
    "Aquanaut",
    "Ingenieur",
    "DEFY Skyline",
    "Roadster",
    "Pasha",
    "Railmaster",
    "Milgauss",
    "Air-King",
    "BR 03",
    "BR 01",
    "Royal",
    "Classic Fusion",
  ],
  diver: [
    "Submariner",
    "Sea-Dweller",
    "Yacht-Master",
    "Fifty Fathoms",
    "Black Bay",
    "Pelagos",
    "Seamaster Diver 300M",
    "Seamaster Planet Ocean",
    "Seamaster 300",
    "Diver",
    "Superocean",
    "Superocean Heritage",
    "Aquatimer",
    "Submersible",
    "Offshore Diver",
    "Luminor",
    "Avenger",
    "Yachting",
  ],
  chronograph: [
    "Daytona",
    "Speedmaster",
    "Navitimer",
    "Chronomaster Sport",
    "Royal Oak Chronograph",
    "Black Bay Chrono",
    "RM 11",
    "Big Bang Unico",
    "Carrera",
    "Monaco",
    "Colt",
    "Speedmaster Dark Side of the Moon",
    "Avenger",
  ],
  gmt: [
    "GMT-Master II",
    "Sky-Dweller",
    "Explorer II",
    "Aqua Terra Worldtimer",
    "Luminor GMT",
    "Radiomir GMT",
    "Seamaster Planet Ocean GMT",
  ],
  statement: [
    "Day-Date",
    "Royal Oak",
    "Nautilus",
    "Big Bang",
    "Freak",
    "Vanguard",
    "Cubitus",
    "RM 11",
    "RM 27",
    "RM 67",
    "Crazy Hours",
    "Royal Oak Jumbo",
    "Grand Complications",
    "Blast",
  ],
};

export function sourceExamplePhotoQualifies(photo: WatchPhotograph): boolean {
  if (!photo.websiteApproved || photo.background !== "white" || !photo.hero) return false;
  if (!photo.authenticPhotography || !photo.exactConfigurationVerified) return false;
  if (photo.commercialUse !== "allowed" && photo.commercialUse !== "allowed-with-conditions") {
    return false;
  }
  if (!photo.usageConditionsSatisfied || photo.rightsExpiresAt !== null) return false;
  if (!/^\/images\/watches\/[a-zA-Z0-9/_-]+\.(webp|png|jpe?g)$/.test(photo.src)) return false;
  const provenance = `${photo.photographer}\n${photo.sourceUrl}\n${photo.licenseRecord}\n${photo.attribution}`;
  if (DEALER_SOURCE.test(provenance)) return false;
  return photo.photographer.toLowerCase().includes("product photography") ||
    /manufacturer|rolex|patek|cartier|omega|breitling|tudor|vacheron/i.test(photo.photographer);
}

const stylesFor = (collection: string, material?: string): SourceLook[] => {
  const styles = (Object.entries(STYLE_COLLECTIONS) as [Exclude<SourceLook, "known-model">, readonly string[]][])
    .filter(([, names]) => names.includes(collection))
    .map(([style]) => style);

  if (material && /gold|platinum|royal oak|nautilus/i.test(material) && !styles.includes("statement")) {
    styles.push("statement");
  }

  return styles;
};

export function buildSourceRequestExampleIndex(
  photos: readonly WatchPhotograph[] = watchPhotographs
): readonly SourceRequestExample[] {
  const knownBrands = new Set(brands.map((brand) => brand.name));
  const examples: SourceRequestExample[] = [];
  const seen = new Set<string>();

  for (const photo of photos) {
    if (!sourceExamplePhotoQualifies(photo) || !knownBrands.has(photo.brand)) continue;
    const collection = collectionRegistry.find(
      (entry) => entry.brand === photo.brand && entry.name === photo.collection
    );
    const asset = collection?.assets.find((candidate) => candidate.reference === photo.reference);
    if (!collection || !asset?.imageVerified || asset.image !== photo.src) continue;

    const key = `${photo.brand}|${photo.reference}|${photo.src}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const styles = stylesFor(photo.collection, asset.material ?? photo.configuration.material);
    if (styles.length === 0) continue;

    examples.push(
      Object.freeze({
        brand: photo.brand,
        collection: photo.collection,
        model: asset.model,
        reference: asset.displayReference ?? photo.reference,
        src: photo.src,
        alt: photo.alt,
        styles: Object.freeze(styles),
      })
    );
  }

  return Object.freeze(examples);
}

export const sourceRequestExampleIndex = buildSourceRequestExampleIndex();
export const sourceRequestBrandNames = Object.freeze(brands.map((brand) => brand.name));
