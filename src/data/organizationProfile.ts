/**
 * Public entity facts for Organization JSON-LD.
 * The street address is the line published on the Capital Advisory privacy page
 * and footers: "8735 Dunwoody Place #13735" / "Atlanta, GA 30350 USA".
 * It is structured here for schema.org and is not added to watch-site footers.
 */

export const LEGAL_NAME = "QueLux Enterprises LLC";
export const FOUNDER_NAME = "Denzel Quinones";
export const ORGANIZATION_ALTERNATE_NAME = "Quest Luxo Luxury Advisory";
export const PUBLIC_EMAIL = "info@questluxo.com";
export const PUBLIC_CONTACT_PATH = "/begin-your-quest/";

/** schema.org Organization.description. Street address stays out of this sentence. */
export const ORGANIZATION_DESCRIPTION =
  `Quest Luxo (${ORGANIZATION_ALTERNATE_NAME}) is a private luxury watch advisory and brokerage operated by ${LEGAL_NAME}, founded by ${FOUNDER_NAME} in Atlanta, Georgia.`;

/** Visible entity answer shared by /about and the "What is Quest Luxo?" FAQ. */
export const PUBLIC_ENTITY_SUMMARY =
  `Quest Luxo (${ORGANIZATION_ALTERNATE_NAME}) is a private luxury watch advisory and brokerage operated by ${LEGAL_NAME}. Founded by ${FOUNDER_NAME} in Atlanta, Georgia, Quest Luxo provides luxury watch advisory, sourcing, and brokerage for private clients and serves clients nationwide.`;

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
 * (the shared footer includes the service-area line and the public inquiry email).
 * Not a build timestamp.
 */
export const SITEMAP_LASTMOD = "2026-12-18";

/** Organization profiles only. The founder's personal link belongs in the footer. */
export const ORGANIZATION_SAME_AS = [
  "https://www.facebook.com/questluxoluxury/",
  "https://www.instagram.com/quest_luxo/",
  "https://www.linkedin.com/showcase/quest-luxo-luxury-advisory/",
  "https://x.com/QuestLuxo",
  "https://www.threads.com/@quest_luxo",
  "https://www.linkedin.com/company/quest-luxo-enterprises/",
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
    alternateName: ORGANIZATION_ALTERNATE_NAME,
    description: ORGANIZATION_DESCRIPTION,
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

/** AboutPage JSON-LD. mainEntity and about point at the shared Organization @id. */
export function aboutPageStructuredData(siteUrl: string | URL) {
  const { organization } = institutionalStructuredData(siteUrl);
  const aboutUrl = new URL("/about", siteUrl).href;
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${aboutUrl}#about`,
    url: aboutUrl,
    name: "About Quest Luxo",
    mainEntity: { "@id": organization["@id"] },
    about: { "@id": organization["@id"] },
  };
}
