/**
 * Public entity facts for Organization JSON-LD.
 * The street address is the line published on the Capital Advisory privacy page
 * and footers: "8735 Dunwoody Place #13735" / "Atlanta, GA 30350 USA".
 * It is structured here for schema.org and is not added to watch-site footers.
 */

export const LEGAL_NAME = "Quelux Enterprises LLC";
export const FOUNDER_NAME = "Denzel Quinones";
export const PUBLIC_EMAIL = "info@questluxo.com";
export const PUBLIC_CONTACT_PATH = "/begin-your-quest/";

export const PUBLIC_STREET_ADDRESS = "8735 Dunwoody Place #13735";
export const PUBLIC_ADDRESS_LOCALITY = "Atlanta";
export const PUBLIC_ADDRESS_REGION = "GA";
export const PUBLIC_POSTAL_CODE = "30350";
export const PUBLIC_ADDRESS_COUNTRY = "USA";

/** Visible service-area sentence. About and the site footer share this string. */
export const SERVICE_AREA_LINE =
  "Serving clients in Atlanta and across Georgia, with nationwide remote service.";

/**
 * Date of the latest visible content change reflected in every public URL
 * (the service-area line is in the shared footer). Not a build timestamp.
 */
export const SITEMAP_LASTMOD = "2026-12-15";

/**
 * Company pages identified from Quest Luxo's own LinkedIn posts
 * (quest-luxo-luxury-advisory and quest-luxo-capital-advisory) plus the
 * public X account. The marketing sites do not currently hyperlink these.
 */
export const ORGANIZATION_SAME_AS = [
  "https://www.linkedin.com/company/quest-luxo-luxury-advisory",
  "https://www.linkedin.com/company/quest-luxo-capital-advisory",
  "https://x.com/QuestLuxo",
] as const;

export function institutionalStructuredData(siteUrl: string | URL) {
  const home = new URL("/", siteUrl).href;
  const organizationId = new URL("/#organization", siteUrl).href;
  const contactUrl = new URL(PUBLIC_CONTACT_PATH, siteUrl).href;
  const logo = new URL("/images/quest-luxo-logo.webp", siteUrl).href;

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId,
    name: "Quest Luxo",
    legalName: LEGAL_NAME,
    url: home,
    logo,
    email: PUBLIC_EMAIL,
    founder: {
      "@type": "Person",
      name: FOUNDER_NAME,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: PUBLIC_STREET_ADDRESS,
      addressLocality: PUBLIC_ADDRESS_LOCALITY,
      addressRegion: PUBLIC_ADDRESS_REGION,
      postalCode: PUBLIC_POSTAL_CODE,
      addressCountry: PUBLIC_ADDRESS_COUNTRY,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: PUBLIC_EMAIL,
      url: contactUrl,
    },
    sameAs: [...ORGANIZATION_SAME_AS],
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": new URL("/#website", siteUrl).href,
    name: "Quest Luxo",
    url: home,
    publisher: { "@id": organizationId },
  };

  return { organization, website };
}
