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
  readonly areaServed?: readonly string[];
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
  readonly breadcrumbParent?: { readonly name: string; readonly path: string };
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
  {
    slug: "sell-rolex",
    path: "/sell-rolex",
    kind: "landing",
    title: "Sell My Rolex in Atlanta, Georgia and Nationwide | Quest Luxo",
    description:
      "Want to sell your Rolex in Atlanta or anywhere in the US? See what to send, how your Rolex is reviewed, and your options to sell, trade or consign.",
    breadcrumbLabel: "Sell Your Rolex",
    breadcrumbParent: { name: "Sell Your Watch", path: "/sell-your-watch" },
    service: {
      name: "Sell or Trade Your Rolex",
      serviceType: "Luxury watch sale and trade coordination",
      areaServed: ["Atlanta", "Georgia", "United States"],
    },
  },
  {
    slug: "sell-patek-philippe",
    path: "/sell-patek-philippe",
    kind: "landing",
    title: "Sell My Patek Philippe in Atlanta, Georgia | Quest Luxo",
    description:
      "Learn what documents to gather before selling a Patek Philippe in Atlanta or remotely in the US, and how to sell, trade or consign your watch.",
    breadcrumbLabel: "Sell Your Patek Philippe",
    breadcrumbParent: { name: "Sell Your Watch", path: "/sell-your-watch" },
    service: {
      name: "Sell or Trade Your Patek Philippe",
      serviceType: "Luxury watch sale and trade coordination",
      areaServed: ["Atlanta", "Georgia", "United States"],
    },
  },
  {
    slug: "sell-audemars-piguet",
    path: "/sell-audemars-piguet",
    kind: "landing",
    title: "Sell My Audemars Piguet in Atlanta, Georgia | Quest Luxo",
    description:
      "Thinking of selling your Audemars Piguet? See what to gather for a Royal Oak, Offshore or Code 11.59 and compare sale, trade and consignment options.",
    breadcrumbLabel: "Sell Your Audemars Piguet",
    breadcrumbParent: { name: "Sell Your Watch", path: "/sell-your-watch" },
    service: {
      name: "Sell or Trade Your Audemars Piguet",
      serviceType: "Luxury watch sale and trade coordination",
      areaServed: ["Atlanta", "Georgia", "United States"],
    },
  },
  {
    slug: "how-much-is-my-watch-worth",
    path: "/guides/how-much-is-my-watch-worth",
    kind: "guide",
    title: "How Much Is My Luxury Watch Worth? A Guide | Quest Luxo",
    description:
      "Learn how to find out what your luxury watch is worth, which details affect value, and how resale value differs from a formal written appraisal.",
    summary:
      "What a luxury watch is worth depends on the exact reference, its condition, what comes with it, its service history and current demand.",
    breadcrumbLabel: "How Much Is My Watch Worth",
  },
  {
    slug: "consign-vs-sell-watch",
    path: "/guides/consign-vs-sell-watch",
    kind: "guide",
    title: "Should I Consign My Watch or Sell It Outright? | Quest Luxo",
    description:
      "Should you consign your luxury watch or sell it outright? Compare control, costs, risk and timing across direct sales, consignment and trade-ups.",
    summary:
      "Selling a luxury watch outright means agreeing on a price with a buyer and completing one transaction. Consigning means keeping ownership while someone markets the watch, and getting paid after it sells, less agreed costs.",
    breadcrumbLabel: "Consign vs Sell a Watch Outright",
  },
  {
    slug: "grey-market-vs-authorized-dealer",
    path: "/guides/grey-market-vs-authorized-dealer",
    kind: "guide",
    title: "Grey Market vs Authorized Dealer Watches | Quest Luxo",
    description:
      "What's the difference between a grey market watch and one from an authorized dealer? Compare warranties, availability, pricing and what to check.",
    summary:
      "An authorized dealer sells new watches with the manufacturer's authorization. A grey market watch is a genuine watch sold by a seller outside that authorized network, and \"grey market\" doesn't mean counterfeit.",
    breadcrumbLabel: "Grey Market vs Authorized Dealer",
  },
  {
    slug: "sell-inherited-watch",
    path: "/guides/sell-inherited-watch",
    kind: "guide",
    title: "How to Sell an Inherited Watch: Where to Start | Quest Luxo",
    description:
      "Inherited a luxury watch? Learn what to do first, how to identify it, and your options to keep it, sell it, consign it or trade it.",
    summary:
      "If you inherited a watch, leave it as it is for now. Find any box, papers and service records, take clear photos, and confirm who has the authority to sell it.",
    breadcrumbLabel: "Selling an Inherited Watch",
    headingIds: {
      "Find out what it's worth": "find-out-what-its-worth",
    },
  },
  {
    slug: "how-to-ship-luxury-watch",
    path: "/guides/how-to-ship-luxury-watch",
    kind: "guide",
    title: "How to Ship a Luxury Watch Safely | Quest Luxo Guide",
    description:
      "Learn how to pack and ship a luxury watch safely, what to document before you send it, and what to check when a watch arrives.",
    summary:
      "To ship a luxury watch safely, record its condition, pack it so nothing moves, use a plain outer box, and hand it to staff at a FedEx location with the agreed insured service.",
    breadcrumbLabel: "How to Ship a Luxury Watch Safely",
    headingIds: {
      "When you're receiving a watch from Quest Luxo":
        "when-youre-receiving-a-watch-from-quest-luxo",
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
  if (spec.breadcrumbParent) {
    return [{ name: "Home", path: "/" }, spec.breadcrumbParent, current];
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
