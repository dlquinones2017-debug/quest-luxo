import type { WatchFaqItem } from "./markdown.ts";

export const WATCH_PAGE_PUBLISHED = "2026-12-18";

export interface WatchSchemaPage {
  readonly path: string;
  readonly kind: "guide" | "landing";
  readonly h1: string;
  readonly description: string;
  readonly breadcrumbs: readonly { readonly name: string; readonly path: string }[];
  readonly faqs: readonly WatchFaqItem[];
  readonly service?: {
    readonly name: string;
    readonly serviceType: string;
    readonly catalog?: boolean;
    readonly areaServed?: readonly string[];
  };
}

const brokerCatalog = [
  { name: "Private watch sourcing", path: "/watch-sourcing" },
  { name: "Sell your watch", path: "/sell-your-watch" },
  { name: "Trade-up and buyback", path: "/trade-up-and-buyback" },
  { name: "Watch consignment", path: "/watch-consignment" },
] as const;

function absolute(site: URL, path: string): string {
  return new URL(path, site).href;
}

export function watchPageStructuredData(
  page: WatchSchemaPage,
  siteUrl: string | URL
): Record<string, unknown>[] {
  const site = siteUrl instanceof URL ? siteUrl : new URL(siteUrl);
  const pageUrl = absolute(site, page.path);
  const organizationId = absolute(site, "/#organization");
  const websiteId = absolute(site, "/#website");
  const entries: Record<string, unknown>[] = [];

  if (page.kind === "guide") {
    entries.push({
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: page.h1,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      datePublished: WATCH_PAGE_PUBLISHED,
      dateModified: WATCH_PAGE_PUBLISHED,
      inLanguage: "en-US",
      author: {
        "@type": "Organization",
        name: "Quest Luxo Luxury Advisory",
      },
      reviewedBy: {
        "@type": "Person",
        name: "Denzel Quinones",
        jobTitle: "Founder",
      },
      publisher: { "@id": organizationId },
      isPartOf: { "@id": websiteId },
    });
  } else {
    entries.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": pageUrl,
      url: pageUrl,
      name: page.h1,
      description: page.description,
      inLanguage: "en-US",
      isPartOf: { "@id": websiteId },
      ...(page.service?.catalog ? { about: { "@id": organizationId } } : {}),
    });

    if (page.service) {
      entries.push({
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        name: page.service.name,
        serviceType: page.service.serviceType,
        url: pageUrl,
        provider: { "@id": organizationId },
        ...(page.service.areaServed
          ? { areaServed: [...page.service.areaServed] }
          : {}),
        ...(page.service.catalog
          ? {
              email: "info@questluxo.com",
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: "Watch brokerage services",
                itemListElement: brokerCatalog.map((item) => ({
                  "@type": "Service",
                  name: item.name,
                  url: absolute(site, item.path),
                })),
              },
            }
          : {}),
      });
    }
  }

  entries.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: page.breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absolute(site, crumb.path),
    })),
  });

  if (page.faqs.length > 0) {
    entries.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      url: pageUrl,
      mainEntity: page.faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  return entries;
}

export const GUIDE_HUB_DESCRIPTION =
  "Practical Quest Luxo guides for buying a pre-owned luxury watch: the exact reference, seller checks, box and papers, and bracelet and condition inspection.";

export function guideHubStructuredData(siteUrl: string | URL): Record<string, unknown>[] {
  const site = siteUrl instanceof URL ? siteUrl : new URL(siteUrl);
  const pageUrl = absolute(site, "/guides");
  const websiteId = absolute(site, "/#website");

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": pageUrl,
      url: pageUrl,
      name: "Watch Guides",
      description: GUIDE_HUB_DESCRIPTION,
      inLanguage: "en-US",
      isPartOf: { "@id": websiteId },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absolute(site, "/") },
        { "@type": "ListItem", position: 2, name: "Watch Guides", item: pageUrl },
      ],
    },
  ];
}
