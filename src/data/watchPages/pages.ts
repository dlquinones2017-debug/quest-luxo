import {
  extractWatchFaqs,
  parseWatchMarkdown,
  type WatchBlock,
  type WatchFaqItem,
} from "../../lib/watchPages/markdown.ts";
import { watchPageMarkdown, type WatchPageSlug } from "./markdownCopy.ts";

export interface WatchPageService {
  readonly name: string;
  readonly serviceType: string;
  readonly catalog?: boolean;
}

export interface WatchPage {
  readonly slug: string;
  readonly path: string;
  readonly kind: "guide" | "landing";
  readonly title: string;
  readonly description: string;
  readonly summary?: string;
  readonly h1: string;
  readonly breadcrumbs: readonly { readonly name: string; readonly path: string }[];
  readonly blocks: readonly WatchBlock[];
  readonly faqs: readonly WatchFaqItem[];
  readonly service?: WatchPageService;
}

interface WatchPageSpec {
  readonly slug: WatchPageSlug;
  readonly path: string;
  readonly kind: "guide" | "landing";
  readonly title: string;
  readonly description: string;
  readonly summary?: string;
  readonly breadcrumbLabel: string;
  readonly headingIds?: Readonly<Record<string, string>>;
  readonly service?: WatchPageService;
}

const specs: readonly WatchPageSpec[] = [
  {
    slug: "buy-pre-owned-watch-safely",
    path: "/guides/buy-pre-owned-watch-safely",
    kind: "guide",
    title: "How to Buy a Pre-Owned Luxury Watch Safely | Quest Luxo",
    description:
      "A practical checklist for buying a pre-owned luxury watch: verify the seller, check papers and condition, confirm payment details, and inspect on arrival.",
    summary:
      "Confirm the exact reference and configuration, verify the seller, review photos of the specific watch, and agree on inspection, shipping and payment terms before you buy.",
    breadcrumbLabel: "How to Buy a Pre-Owned Luxury Watch Safely",
  },
  {
    slug: "authenticate-pre-owned-watch",
    path: "/guides/authenticate-pre-owned-watch",
    kind: "guide",
    title: "How to Authenticate a Pre-Owned Luxury Watch | Quest Luxo",
    description:
      "How pre-owned luxury watches are authenticated and inspected: what you can check, when a watchmaker review helps, and what Quest Luxo evaluates.",
    summary:
      "Authentication checks the seller, reference, configuration, condition, completeness and documentation together. Photos and papers help, and a watchmaker inspects the specific watch when appropriate.",
    breadcrumbLabel: "How to Authenticate a Pre-Owned Luxury Watch",
  },
  {
    slug: "full-set-box-and-papers",
    path: "/guides/full-set-box-and-papers",
    kind: "guide",
    title: 'What Does "Full Set" Mean? Watch Box and Papers Guide',
    description:
      'What "full set" and "box and papers" mean for a luxury watch, what completeness includes, and why it can affect value when buying or selling.',
    summary:
      "A full set usually means the original box and warranty card or papers, often with extra links, tags, booklets and accessories. Completeness is weighed with condition and service history.",
    breadcrumbLabel: "Full Set, Box and Papers",
  },
  {
    slug: "bracelet-and-condition-checklist",
    path: "/guides/bracelet-and-condition-checklist",
    kind: "guide",
    title: "Watch Bracelet & Condition Checklist | Quest Luxo",
    description:
      "A practical checklist for inspecting a pre-owned luxury watch: bracelet and clasp wear, stretch, case, bezel, crystal, dial, hands and signs of polishing.",
    summary:
      "Look at bracelet stretch, clasp wear and replaced links, then the case, bezel, crystal, dial and hands, including signs of polishing. Leave opening the case to a watchmaker.",
    breadcrumbLabel: "Bracelet and Condition Checklist",
  },
  {
    slug: "watch-sourcing",
    path: "/watch-sourcing",
    kind: "landing",
    title: "Private Watch Sourcing Service | Quest Luxo",
    description:
      "Private watch sourcing from Quest Luxo: tell us the reference, budget and timing, and review the specific watch before the balance is due.",
    breadcrumbLabel: "Private Watch Sourcing",
    service: {
      name: "Private Watch Sourcing",
      serviceType: "Private luxury watch sourcing",
    },
  },
  {
    slug: "sell-your-watch",
    path: "/sell-your-watch",
    kind: "landing",
    title: "Sell Your Luxury Watch in Atlanta & Georgia | Quest Luxo",
    description:
      "Thinking of selling a luxury watch? Quest Luxo reviews your watch, papers and condition and explains your sale, trade-up or consignment options.",
    breadcrumbLabel: "Sell Your Watch",
    headingIds: {
      "How your watch is evaluated": "valuation",
      "Inspection, authentication and appraisal": "valuation-options",
    },
    service: {
      name: "Sell and Trade Coordination",
      serviceType: "Luxury watch sale and trade coordination",
    },
  },
  {
    slug: "trade-up-and-buyback",
    path: "/trade-up-and-buyback",
    kind: "landing",
    title: "Watch Trade-Up and Buyback | Quest Luxo",
    description:
      "Trade up to a different watch or ask about a buyback. Quest Luxo evaluates eligible watches at the time of the transaction. No fixed future value.",
    breadcrumbLabel: "Trade-Up and Buyback",
    service: {
      name: "Watch Trade-Up and Buyback",
      serviceType: "Luxury watch trade-up and buyback evaluation",
    },
  },
  {
    slug: "watch-consignment",
    path: "/watch-consignment",
    kind: "landing",
    title: "Watch Consignment in Atlanta & Georgia | Quest Luxo",
    description:
      "How watch consignment works at Quest Luxo: eligible watches are reviewed first, and listing, fees, custody and payment terms are documented in writing.",
    breadcrumbLabel: "Watch Consignment",
    service: {
      name: "Watch Consignment",
      serviceType: "Luxury watch consignment",
    },
  },
  {
    slug: "watch-broker-atlanta",
    path: "/watch-broker-atlanta",
    kind: "landing",
    title: "Luxury Watch Broker in Atlanta & Georgia | Quest Luxo",
    description:
      "Private watch sourcing and brokerage advisory based in Atlanta, Georgia, serving clients nationwide with a few exceptions. Not an authorized retailer.",
    breadcrumbLabel: "Watch Broker Atlanta",
    service: {
      name: "Luxury Watch Brokerage",
      serviceType: "Luxury watch brokerage",
      catalog: true,
    },
  },
];

function breadcrumbs(spec: WatchPageSpec): WatchPage["breadcrumbs"] {
  const current = { name: spec.breadcrumbLabel, path: spec.path };
  if (spec.kind === "guide") {
    return [
      { name: "Home", path: "/" },
      { name: "Watch Guides", path: "/guides" },
      current,
    ];
  }
  return [{ name: "Home", path: "/" }, current];
}

function loadWatchPage(spec: WatchPageSpec): WatchPage {
  const markdown = watchPageMarkdown[spec.slug];
  const blocks = parseWatchMarkdown(markdown, spec.headingIds);
  const h1 = blocks.find((block) => block.type === "heading" && block.level === 1);
  if (!h1 || h1.type !== "heading") {
    throw new Error(`Watch page ${spec.slug} is missing an H1`);
  }

  return {
    slug: spec.slug,
    path: spec.path,
    kind: spec.kind,
    title: spec.title,
    description: spec.description,
    summary: spec.summary,
    h1: h1.text,
    breadcrumbs: breadcrumbs(spec),
    blocks,
    faqs: extractWatchFaqs(blocks),
    service: spec.service,
  };
}

export const watchPages: readonly WatchPage[] = specs.map(loadWatchPage);

export const watchGuidePages = watchPages.filter((page) => page.kind === "guide");

export function getWatchPage(slug: string): WatchPage {
  const page = watchPages.find((candidate) => candidate.slug === slug);
  if (!page) throw new Error(`Unknown watch page: ${slug}`);
  return page;
}
