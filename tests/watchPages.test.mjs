import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { access } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createLuxuryWorkforceEvent } from "../src/lib/command/luxuryWorkforceEvent.ts";
import { clientFaqItems } from "../src/data/clientFaq.ts";
import { watchPageMarkdown } from "../src/data/watchPages/markdownCopy.ts";
import { watchGuidePages, watchPages } from "../src/data/watchPages/pages.ts";
import { createLeadCapturePayload } from "../src/lib/leads/leadCapture.ts";
import { createLeadNotificationText } from "../src/lib/leads/leadNotification.ts";
import { approvedWatchImageSrcs } from "../src/lib/watchPages/images.ts";
import { inlineText, watchBlocksText } from "../src/lib/watchPages/markdown.ts";
import { watchPageStructuredData } from "../src/lib/watchPages/schema.ts";
import { createPayloadInput } from "../src/pages/api/leads/submit.ts";

const DEPOSIT = "credited in full toward the final invoice if the transaction closes";
const SERVICE_AREA = "Based in Georgia, serving clients nationwide, with a few exceptions.";
const faqCounts = {
  "buy-pre-owned-watch-safely": 8,
  "authenticate-pre-owned-watch": 8,
  "full-set-box-and-papers": 7,
  "bracelet-and-condition-checklist": 7,
  "watch-sourcing": 8,
  "sell-your-watch": 10,
  "trade-up-and-buyback": 9,
  "watch-consignment": 9,
  "watch-broker-atlanta": 8,
};
const typedCtas = {
  "buy-pre-owned-watch-safely": "/begin-your-quest/?type=source",
  "watch-sourcing": "/begin-your-quest/?type=source",
  "sell-your-watch": "/begin-your-quest/?type=sell",
  "trade-up-and-buyback": "/begin-your-quest/?type=trade",
  "watch-consignment": "/begin-your-quest/?type=consign",
};

function ctaHrefs(blocks) {
  const hrefs = [];
  for (const block of blocks) {
    if (block.type !== "paragraph" || block.inlines.length !== 1) continue;
    const only = block.inlines[0];
    const link = only.type === "bold" ? only.children[0] : only;
    if (link?.type === "link" && inlineText(link.children).trim() === "Begin Your Quest") {
      hrefs.push(link.href);
    }
  }
  return hrefs;
}

test("watch pages keep approved copy, FedEx wording, images and FAQ schema", async () => {
  assert.equal(watchPages.length, 9);
  assert.equal(watchGuidePages.length, 4);
  const paths = new Set(watchPages.map((page) => page.path));
  assert.equal(paths.size, 9);

  for (const page of watchPages) {
    const visible = watchBlocksText(page.blocks);
    assert.equal(visible.includes("[IMAGE SLOT]"), false, page.slug);
    assert.equal(visible.includes(SERVICE_AREA), true, page.slug);
    assert.equal(page.faqs.length, faqCounts[page.slug], page.slug);
    assert.equal(new Set(page.faqs.map((item) => item.question)).size, page.faqs.length);
    for (const item of page.faqs) {
      assert.equal(item.question.length > 0, true);
      assert.equal(item.answer.length > 0, true);
      assert.doesNotMatch(item.question + item.answer, /\[|\]\(|<[a-z/]/i);
    }
    const carriers = visible.match(/\b(?:FedEx|UPS|USPS|DHL)\b/g) ?? [];
    assert.equal(carriers.every((carrier) => carrier === "FedEx"), true, `${page.slug} ${carriers}`);

    for (const block of page.blocks) {
      if (block.type !== "image") continue;
      assert.equal(approvedWatchImageSrcs.has(block.src), true, block.src);
      assert.equal(block.alt.includes("[IMAGE SLOT]"), false);
      await access(new URL(`../public${block.src}`, import.meta.url));
    }

    const hrefs = ctaHrefs(page.blocks);
    const ctaCount = [...watchPageMarkdown[page.slug].matchAll(/\[Begin Your Quest\]\(/g)].length;
    assert.equal(hrefs.length, ctaCount, page.slug);
    const expectedCta = typedCtas[page.slug] ?? "/begin-your-quest/";
    assert.deepEqual(hrefs, Array(hrefs.length).fill(expectedCta), page.slug);

    const schema = watchPageStructuredData(page, "https://questluxo.com");
    const faq = schema.find((entry) => entry["@type"] === "FAQPage");
    assert.ok(faq, page.slug);
    assert.equal(faq["@id"], `https://questluxo.com${page.path}#faq`);
    assert.deepEqual(
      faq.mainEntity.map((entity) => [entity.name, entity.acceptedAnswer.text]),
      page.faqs.map((item) => [item.question, item.answer])
    );
    assert.equal(JSON.stringify(schema).includes("AggregateRating"), false);
    assert.equal(JSON.stringify(schema).includes("\"@type\":\"Review\""), false);
    assert.equal(JSON.stringify(schema).includes("\"@type\":\"Product\""), false);
    const breadcrumb = schema.find((entry) => entry["@type"] === "BreadcrumbList");
    assert.equal(breadcrumb.itemListElement[0].name, "Home");
    assert.equal(breadcrumb.itemListElement.at(-1).name, page.breadcrumbs.at(-1).name);
  }

  const depositPages = ["buy-pre-owned-watch-safely", "watch-sourcing", "trade-up-and-buyback", "watch-broker-atlanta"];
  for (const slug of depositPages) {
    const page = watchPages.find((candidate) => candidate.slug === slug);
    assert.equal(watchBlocksText(page.blocks).includes(DEPOSIT), true, slug);
  }

  const buy = watchPages.find((page) => page.slug === "buy-pre-owned-watch-safely");
  const depositAnswer = buy.faqs.find((item) => item.question.startsWith("Is a deposit required"));
  assert.equal(
    depositAnswer.answer,
    "The standard sourcing deposit is 10% of the quoted watch price and is credited in full toward the final invoice if the transaction closes. The remaining 90% is due within 24 hours of invoice. See our FAQ for the full deposit terms."
  );

  const sell = watchPages.find((page) => page.slug === "sell-your-watch");
  const valuation = sell.blocks.find((block) => block.type === "heading" && block.text === "How your watch is evaluated");
  const inspection = sell.blocks.find((block) => block.type === "heading" && block.text === "Inspection, authentication and appraisal");
  assert.equal(valuation.id, "valuation");
  assert.equal(inspection.id, "valuation-options");

  const guide = watchPageStructuredData(buy, "https://questluxo.com").find((entry) => entry["@type"] === "Article");
  assert.equal(guide.headline, buy.h1);
  assert.equal(guide.author.name, "Quest Luxo Luxury Advisory");
  assert.equal(guide.reviewedBy.name, "Denzel Quinones");
  assert.equal(guide.publisher["@id"], "https://questluxo.com/#organization");
  assert.equal(guide.isPartOf["@id"], "https://questluxo.com/#website");

  const broker = watchPages.find((page) => page.slug === "watch-broker-atlanta");
  const service = watchPageStructuredData(broker, "https://questluxo.com").find((entry) => entry["@type"] === "Service");
  assert.equal(service.email, "info@questluxo.com");
  assert.equal(service.hasOfferCatalog.itemListElement.length, 4);
  assert.equal(JSON.stringify(service).includes("price"), false);
});

test("sitemap lists the guides hub, four guides and five landing pages", async () => {
  const sitemap = await readFile(new URL("../src/pages/sitemap.xml.ts", import.meta.url), "utf8");
  for (const path of ["/guides", ...watchPages.map((page) => page.path)]) {
    assert.equal(sitemap.includes(`"${path}"`), true, path);
  }
});

test("shared FAQ names FedEx and no other carrier", () => {
  const shipping = clientFaqItems.find((item) => item.question === "How does shipping work?");
  assert.match(shipping.answer, /FedEx/);
  assert.doesNotMatch(shipping.answer, /\b(?:UPS|USPS|DHL)\b/);
});

test("request type is optional, normalized, and included in lead handling", () => {
  const legacy = createLeadCapturePayload({ name: "A", email: "a@example.com" });
  assert.equal("requestType" in legacy, false);
  const payload = createLeadCapturePayload(
    createPayloadInput({
      name: "A",
      email: "a@example.com",
      requestType: "Trade",
      intent: "sell",
      extra: "ignored",
    })
  );
  assert.equal(payload.requestType, "trade");
  assert.equal(payload.intent, "sell-your-watch");
  assert.equal(
    "requestType" in createLeadCapturePayload(createPayloadInput({ requestType: "nope" })),
    false
  );
  assert.match(createLeadNotificationText(payload), /Request Type: Trade Up/);
  assert.doesNotMatch(
    createLeadNotificationText(legacy),
    /Request Type:/
  );
  const event = createLuxuryWorkforceEvent(
    {
      id: "lead_658a2092-e45c-4f6d-990d-c6c619aa9e11",
      savedAt: "2026-12-18T00:00:00.000Z",
      payload,
    },
    randomBytes(32)
  );
  assert.equal(event.payload.requestType, "trade");
  assert.equal(
    createLuxuryWorkforceEvent(
      {
        id: "lead_658a2092-e45c-4f6d-990d-c6c619aa9e11",
        savedAt: "2026-12-18T00:00:00.000Z",
        payload: legacy,
      },
      randomBytes(32)
    ).payload.requestType,
    undefined
  );
});
