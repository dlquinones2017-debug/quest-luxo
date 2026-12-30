import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import test from "node:test";
import { createLeadCapturePayload } from "../src/lib/leads/leadCapture.ts";
import { createLeadNotificationHtml, createLeadNotificationText } from "../src/lib/leads/leadNotification.ts";
import { createPayloadInput } from "../src/pages/api/leads/submit.ts";
import {
  buildStructuredSourceRequest,
  composeSourceLeadInput,
  normalizeSourceRequestAnswers,
  shouldUseSourceStepper,
} from "../src/lib/leads/sourceRequest.ts";
import { selectSourceRequestExamples } from "../src/lib/leads/sourceRequestExampleSelect.ts";

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (!specifier.startsWith(".")) throw error;
      for (const suffix of [".ts", "/index.ts"]) {
        try {
          return next(specifier + suffix, context);
        } catch {
          /* try the next suffix */
        }
      }
      throw error;
    }
  },
});

const stepperBody = {
  name: "Alex Client",
  email: "alex@example.com",
  requestType: "source",
  sourceLook: "gmt",
  sourceBrands: "Rolex,Tudor",
  sourceBudget: "10-20k",
  sourceNeededBy: "2027-03-14",
  sourceOccasion: "wedding",
  structuredRequest: "Client-supplied summary must be ignored",
};

test("guided source answers become a readable structured request on the lead", () => {
  const composed = composeSourceLeadInput(stepperBody, createPayloadInput(stepperBody));
  const payload = createLeadCapturePayload(composed);

  assert.equal(payload.requestType, "source");
  assert.equal(
    payload.structuredRequest,
    "Your request: a GMT or travel watch, Rolex or Tudor, $10–20k, needed by Mar 14 for a wedding"
  );
  assert.equal(payload.desiredWatch, "a GMT or travel watch · Rolex or Tudor");
  assert.equal(payload.budget, "$10–20k");
  assert.match(payload.timeline ?? "", /Needed by Mar 14/);
  assert.equal(payload.name, "Alex Client");
  assert.equal(payload.email, "alex@example.com");
  assert.doesNotMatch(payload.structuredRequest ?? "", /Client-supplied/);
  assert.match(createLeadNotificationText(payload), /Structured Request: Your request: a GMT or travel watch/);
  assert.match(createLeadNotificationHtml(payload), /Structured Request/);
});

test("simple sell, trade, consign and no-JS source posts keep existing fields", () => {
  const sell = createLeadCapturePayload(
    composeSourceLeadInput(
      {
        name: "Alex Client",
        email: "alex@example.com",
        requestType: "sell",
        desiredWatch: "Omega Speedmaster",
        budget: "$10k–20k",
        timeline: "Within 30 days",
        message: "Full set.",
        sourceLook: "gmt",
      },
      createPayloadInput({
        name: "Alex Client",
        email: "alex@example.com",
        requestType: "sell",
        desiredWatch: "Omega Speedmaster",
        budget: "$10k–20k",
        timeline: "Within 30 days",
        message: "Full set.",
      })
    )
  );

  assert.equal(sell.requestType, "sell");
  assert.equal(sell.desiredWatch, "Omega Speedmaster");
  assert.equal(sell.budget, "$10k–20k");
  assert.equal(sell.timeline, "Within 30 days");
  assert.equal(sell.message, "Full set.");
  assert.equal("structuredRequest" in sell, false);

  const fallback = createLeadCapturePayload(
    composeSourceLeadInput(
      {
        name: "Alex Client",
        email: "alex@example.com",
        requestType: "source",
        desiredWatch: "Tudor Black Bay",
        budget: "Under $10,000",
        timeline: "1–3 months",
        message: "Prefer a bracelet.",
      },
      createPayloadInput({
        name: "Alex Client",
        email: "alex@example.com",
        requestType: "source",
        desiredWatch: "Tudor Black Bay",
        budget: "Under $10,000",
        timeline: "1–3 months",
        message: "Prefer a bracelet.",
      })
    )
  );
  assert.equal(fallback.desiredWatch, "Tudor Black Bay");
  assert.equal("structuredRequest" in fallback, false);
});

test("buying CTAs default to the source stepper and typed sell stays simple", () => {
  assert.equal(shouldUseSourceStepper({ type: "source" }), true);
  assert.equal(shouldUseSourceStepper({ intent: "request-this-watch" }), true);
  assert.equal(shouldUseSourceStepper({ intent: "request" }), true);
  assert.equal(shouldUseSourceStepper({ type: "sell", intent: "request-this-watch" }), false);
  assert.equal(shouldUseSourceStepper({ type: "trade" }), false);
  assert.equal(shouldUseSourceStepper({ type: "consign" }), false);
  assert.equal(shouldUseSourceStepper({}), false);
});

test("Begin Your Quest keeps the current form for no-JS and preselect markup", async () => {
  const page = await readFile(new URL("../src/pages/begin-your-quest.astro", import.meta.url), "utf8");
  for (const field of ["name", "email", "phone", "desiredWatch", "budget", "timeline", "message", "requestType"]) {
    assert.match(page, new RegExp(`name="${field}"`));
  }
  assert.match(page, /data-source-stepper hidden/);
  assert.match(page, /selected=\{selectedType === "source"\}/);
  assert.match(page, /selected=\{selectedType === "sell"\}/);
  assert.match(page, /selected=\{selectedType === "trade"\}/);
  assert.match(page, /selected=\{selectedType === "consign"\}/);
  assert.match(page, /Examples to react to, not a quote/);
  assert.doesNotMatch(page, /lead scoring|auto-reply/i);
});

test("example selection uses collection matches and never invents prices", async () => {
  const { sourceRequestExampleIndex } = await import("../src/lib/leads/sourceRequestExamples.ts");
  assert.ok(sourceRequestExampleIndex.length > 0);
  for (const example of sourceRequestExampleIndex) {
    assert.match(example.src, /^\/images\/watches\//);
    assert.equal("price" in example, false);
    assert.equal("availability" in example, false);
    assert.doesNotMatch(JSON.stringify(example), /\$\d/);
  }
  const gmt = selectSourceRequestExamples(sourceRequestExampleIndex, { look: "gmt", brands: ["Rolex"] });
  assert.ok(gmt.length > 0 && gmt.length <= 3);
  assert.ok(gmt.every((example) => example.brand === "Rolex" && example.styles.includes("gmt")));
  assert.equal(new Set(gmt.map((example) => example.collection)).size, gmt.length);
});

test("known-model answers stay readable in the summary card text", () => {
  const summary = buildStructuredSourceRequest(
    normalizeSourceRequestAnswers({
      sourceLook: "known-model",
      sourceKnownModel: "Rolex GMT-Master II 126710BLNR",
      sourceBrands: ["Rolex"],
      sourceBudget: "20-40k",
      sourceBudgetFlexible: true,
      sourceOccasion: "personal",
    })
  );
  assert.equal(
    summary,
    "Your request: Rolex GMT-Master II 126710BLNR, Rolex, $20–40k, flexible, for personal wear"
  );
});
