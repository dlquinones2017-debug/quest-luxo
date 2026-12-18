import { clientFaqItems, clientFaqStructuredData } from "../../data/clientFaq";
import {
  FOUNDER_NAME,
  LEGAL_NAME,
  ORGANIZATION_ALTERNATE_NAME,
  ORGANIZATION_DESCRIPTION,
  ORGANIZATION_SAME_AS,
  PUBLIC_ADDRESS_COUNTRY,
  PUBLIC_ADDRESS_LOCALITY,
  PUBLIC_ADDRESS_REGION,
  PUBLIC_CONTACT_PATH,
  PUBLIC_EMAIL,
  PUBLIC_POSTAL_CODE,
  PUBLIC_STREET_ADDRESS,
  aboutPageStructuredData,
  institutionalStructuredData,
} from "../../data/organizationProfile";

export interface StructuredDataCheck {
  readonly id: string;
  readonly ok: boolean;
  readonly detail: string;
}

const absoluteUrl = (value: unknown) =>
  typeof value === "string" && /^https:\/\/[^\s]+$/.test(value);

/**
 * Local schema.org / Google rich-results checks for the FAQ and Organization
 * objects this site emits. FAQ rich results are limited by Google, but the
 * markup still has to follow FAQPage and Question/Answer rules.
 */
export function validateStructuredData(siteUrl = "https://questluxo.com"): StructuredDataCheck[] {
  const checks: StructuredDataCheck[] = [];
  const record = (id: string, ok: boolean, detail: string) => {
    checks.push({ id, ok, detail });
  };

  const faq = clientFaqStructuredData(new URL("/faq", siteUrl).href);
  const homeFaq = clientFaqStructuredData(new URL("/", siteUrl).href);
  const { organization, website } = institutionalStructuredData(siteUrl);
  const aboutPage = aboutPageStructuredData(siteUrl);
  const contactUrl = new URL(PUBLIC_CONTACT_PATH, siteUrl).href;

  record(
    "faq-type",
    faq["@context"] === "https://schema.org" && faq["@type"] === "FAQPage",
    "FAQPage uses https://schema.org",
  );
  record(
    "faq-visible-source",
    faq.mainEntity.length === clientFaqItems.length &&
      faq.mainEntity.every((entry, index) =>
        entry["@type"] === "Question" &&
        entry.name === clientFaqItems[index]?.question &&
        entry.acceptedAnswer["@type"] === "Answer" &&
        entry.acceptedAnswer.text === clientFaqItems[index]?.answer
      ),
    `${faq.mainEntity.length} questions match the rendered FAQ, with Answer.text`,
  );
  record(
    "faq-nonempty-unique",
    clientFaqItems.length >= 2 &&
      new Set(clientFaqItems.map((item) => item.question)).size === clientFaqItems.length &&
      clientFaqItems.every((item) => item.question.trim() && item.answer.trim() && !/<[a-z!/]/i.test(item.question + item.answer)),
    "Questions are unique, non-empty, and plain text",
  );
  record(
    "faq-page-urls",
    absoluteUrl(faq.url) && absoluteUrl(homeFaq.url) && faq.url !== homeFaq.url &&
      JSON.stringify(faq.mainEntity) === JSON.stringify(homeFaq.mainEntity),
    "Home and /faq share one answer list and have distinct FAQPage URLs",
  );
  record(
    "organization-identity",
    organization["@context"] === "https://schema.org" &&
      organization["@type"] === "Organization" &&
      organization.legalName === LEGAL_NAME &&
      organization.alternateName === ORGANIZATION_ALTERNATE_NAME &&
      organization.description === ORGANIZATION_DESCRIPTION &&
      organization.founder["@type"] === "Person" &&
      organization.founder.name === FOUNDER_NAME &&
      organization.name === "Quest Luxo",
    `legalName ${organization.legalName}; alternateName ${organization.alternateName}; founder ${organization.founder.name}`,
  );
  record(
    "organization-address",
    organization.address["@type"] === "PostalAddress" &&
      organization.address.streetAddress === PUBLIC_STREET_ADDRESS &&
      organization.address.addressLocality === PUBLIC_ADDRESS_LOCALITY &&
      organization.address.addressRegion === PUBLIC_ADDRESS_REGION &&
      organization.address.postalCode === PUBLIC_POSTAL_CODE &&
      organization.address.addressCountry === PUBLIC_ADDRESS_COUNTRY &&
      !("streetAddress" in organization && organization.streetAddress),
    `${organization.address.streetAddress}, ${organization.address.addressLocality}, ${organization.address.addressRegion} ${organization.address.postalCode} ${organization.address.addressCountry}`,
  );
  record(
    "organization-contact",
    organization.email === PUBLIC_EMAIL &&
      organization.contactPoint["@type"] === "ContactPoint" &&
      organization.contactPoint.email === PUBLIC_EMAIL &&
      organization.contactPoint.contactType === "customer service" &&
      absoluteUrl(organization.contactPoint.url) &&
      organization.contactPoint.url === contactUrl &&
      contactUrl.endsWith("/begin-your-quest/") &&
      !("telephone" in organization) &&
      !("telephone" in organization.contactPoint),
    `email ${organization.email}; contact URL ${organization.contactPoint.url}; no telephone`,
  );
  record(
    "organization-sameas",
    organization.sameAs.length === ORGANIZATION_SAME_AS.length &&
      ORGANIZATION_SAME_AS.every((url) => organization.sameAs.includes(url)) &&
      organization.sameAs.every(absoluteUrl),
    organization.sameAs.join(", "),
  );
  record(
    "about-page",
    aboutPage["@context"] === "https://schema.org" &&
      aboutPage["@type"] === "AboutPage" &&
      aboutPage.name === "About Quest Luxo" &&
      absoluteUrl(aboutPage.url) &&
      aboutPage.url.endsWith("/about") &&
      aboutPage["@id"] === `${aboutPage.url}#about` &&
      aboutPage.mainEntity["@id"] === organization["@id"] &&
      aboutPage.about["@id"] === organization["@id"] &&
      absoluteUrl(organization["@id"]),
    `AboutPage ${aboutPage.url} references ${aboutPage.mainEntity["@id"]}`,
  );
  record(
    "website-publisher",
    website["@type"] === "WebSite" &&
      website.publisher["@id"] === organization["@id"] &&
      absoluteUrl(organization["@id"]),
    `WebSite publisher ${website.publisher["@id"]}`,
  );

  return checks;
}

export function structuredDataReport(siteUrl = "https://questluxo.com"): string {
  const checks = validateStructuredData(siteUrl);
  const lines = checks.map((check) => `${check.ok ? "PASS" : "FAIL"} ${check.id}: ${check.detail}`);
  const failed = checks.filter((check) => !check.ok).length;
  lines.push(failed === 0 ? `RESULT pass (${checks.length} checks)` : `RESULT fail (${failed} of ${checks.length})`);
  return lines.join("\n");
}
