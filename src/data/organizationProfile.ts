/**
 * Public entity facts for Organization JSON-LD.
 * The street address is intentionally omitted from structured data.
 * Visible pages use the service-area sentence instead of a postal address.
 */

export const LEGAL_NAME = "QueLux Enterprises LLC";
export const FOUNDER_NAME = "Denzel Quinones";
export const ORGANIZATION_ALTERNATE_NAME = "Quest Luxo Luxury Advisory";
export const PUBLIC_EMAIL = "info@questluxo.com";
export const PUBLIC_CONTACT_PATH = "/begin-your-quest/";

/** schema.org Organization.description. The postal address stays out of this sentence. */
export const ORGANIZATION_DESCRIPTION =
  `Quest Luxo (${ORGANIZATION_ALTERNATE_NAME}) is a private luxury watch advisory and brokerage operated by ${LEGAL_NAME}, founded by ${FOUNDER_NAME} in Atlanta, Georgia.`;

/** Visible entity answer shared by /about and the "What is Quest Luxo?" FAQ. */
export const PUBLIC_ENTITY_SUMMARY =
  `Quest Luxo (${ORGANIZATION_ALTERNATE_NAME}) is a private luxury watch advisory and brokerage operated by ${LEGAL_NAME}. Founded by ${FOUNDER_NAME} in Atlanta, Georgia, Quest Luxo provides luxury watch advisory, sourcing, and brokerage for private clients and serves clients nationwide.`;

/** Visible service-area sentence. About and the site footer share this string. */
export const SERVICE_AREA_LINE =
  "Based in Georgia, serving clients nationwide, with a few exceptions.";

/**
 * Date of the latest visible content change reflected in every public URL
 * (the shared footer includes the service-area line and the public inquiry email).
 * Not a build timestamp.
 */
export const SITEMAP_LASTMOD = "2027-01-01";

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
