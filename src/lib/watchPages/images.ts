/**
 * Manufacturer product photographs already cleared for the site:
 * front-facing, plain background, no text overlay, no case-serial close-up.
 * Each file is a website-approved record in src/data/watch-photography.ts
 * or src/data/photography-expansion.ts.
 */
export const approvedWatchImages = [
  {
    src: "/images/watches/rolex/rolex-cosmograph-daytona-126500ln-white-dial-web.webp",
    alt: "Authentic Rolex Cosmograph Daytona ref. 126500LN with white dial and Oyster bracelet",
  },
  {
    src: "/images/watches/rolex/rolex-submariner-date-126610ln-web.webp",
    alt: "Authentic Rolex Submariner Date ref. 126610LN with black dial and Oyster bracelet",
  },
  {
    src: "/images/watches/rolex/124060.webp",
    alt: "Verified Rolex Submariner ref. 124060 with black dial and Oyster bracelet",
  },
  {
    src: "/images/watches/audemars-piguet/ap-royal-oak-15510st-oo-1320st-06-original.png",
    alt: "Authentic Audemars Piguet Royal Oak Selfwinding ref. 15510ST.OO.1320ST.06 with Bleu Nuit dial and steel bracelet",
  },
  {
    src: "/images/watches/patek-philippe/patek-nautilus-5811-1g-001-web.webp",
    alt: "Authentic Patek Philippe Nautilus ref. 5811/1G-001 with sunburst blue dial and white-gold bracelet",
  },
  {
    src: "/images/watches/omega/omega-aqua-terra-220-10-41-21-03-001-web.webp",
    alt: "Authentic Omega Seamaster Aqua Terra 150M ref. 220.10.41.21.03.001 with blue teak-pattern dial and steel bracelet",
  },
  {
    src: "/images/watches/vacheron-constantin/vacheron-overseas-4520v-210a-b128-web.webp",
    alt: "Authentic Vacheron Constantin Overseas Self-Winding ref. 4520V/210A-B128 with blue dial and steel bracelet",
  },
  {
    src: "/images/watches/cartier/wssa0018.webp",
    alt: "Verified Cartier Santos de Cartier Large ref. WSSA0018 with silvered opaline dial",
  },
  {
    src: "/images/watches/breitling/ab0138211b1a1.webp",
    alt: "Verified Breitling Navitimer B01 Chronograph 43 ref. AB0138211B1A1 with black dial",
  },
  {
    src: "/images/watches/panerai/panerai-luminor-pam01312-web.webp",
    alt: "Authentic Panerai Luminor Marina PAM01312 with black dial and black leather strap",
  },
] as const;

export const approvedWatchImageSrcs: ReadonlySet<string> = new Set(
  approvedWatchImages.map((image) => image.src)
);
