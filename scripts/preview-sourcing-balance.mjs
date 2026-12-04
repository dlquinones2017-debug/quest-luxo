import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const scenarioKeys = ["mode", "terms", "scenario", "currency", "quoteCents", "finalTotalCents", "receipts"];
const receiptKeys = ["scenario", "id", "purpose", "state", "amountCents"];
const syntheticId = /^DEMO-[A-Z0-9]{1,24}$/;
const maxInputBytes = 128 * 1024;

function requireFields(record, keys) {
  if (record === null || typeof record !== "object" || Array.isArray(record) ||
      Object.keys(record).length !== keys.length || !keys.every(key => Object.hasOwn(record, key))) {
    throw new Error("Unexpected or missing fields in the synthetic scenario.");
  }
}

function requireAmount(value) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error("Supply positive integer USD cents.");
  }
  return BigInt(value);
}

// Only simulated receipt evidence is accepted. A pending and a cleared observation
// of one receipt describe one payment. Changed amounts, purposes and reversals need review.
export function previewSourcingBalance(input) {
  requireFields(input, scenarioKeys);
  if (input.mode !== "SYNTHETIC_PREVIEW" || input.terms !== "STANDARD_SOURCING_DEPOSIT" ||
      input.currency !== "USD" || typeof input.scenario !== "string" || !syntheticId.test(input.scenario)) {
    throw new Error("Only synthetic USD previews under the standard sourcing terms are supported.");
  }
  const quote = requireAmount(input.quoteCents);
  const target = (quote + 5n) / 10n; // 10% rounded half-up to the nearest cent.
  if (target === 0n) throw new Error("The quoted price produces a zero-cent deposit.");
  const finalTotal = input.finalTotalCents === null ? null : requireAmount(input.finalTotalCents);
  if (!Array.isArray(input.receipts) || input.receipts.length > 500) {
    throw new Error("Supply at most 500 synthetic receipt observations.");
  }
  const receipts = new Map();
  for (const event of input.receipts) {
    requireFields(event, receiptKeys);
    if (event.scenario !== input.scenario || typeof event.id !== "string" || !syntheticId.test(event.id) ||
        !["DEPOSIT", "FINAL_BALANCE"].includes(event.purpose) || !["PENDING", "CLEARED"].includes(event.state)) {
      throw new Error("Receipt scope, identifier, purpose or state requires review.");
    }
    const amount = requireAmount(event.amountCents);
    const existing = receipts.get(event.id);
    if (existing && (existing.amount !== amount || existing.purpose !== event.purpose)) {
      throw new Error("Conflicting observations for the same receipt require review.");
    }
    receipts.set(event.id, { amount, purpose: event.purpose, cleared: existing?.cleared || event.state === "CLEARED" });
  }
  let deposit = 0n;
  let balancePayments = 0n;
  const normalized = [];
  for (const id of [...receipts.keys()].sort()) {
    const receipt = receipts.get(id);
    normalized.push([id, receipt.purpose, receipt.amount.toString(), receipt.cleared]);
    if (!receipt.cleared) continue;
    if (receipt.purpose === "DEPOSIT") deposit += receipt.amount;
    else balancePayments += receipt.amount;
  }
  if (deposit > target || (balancePayments > 0n && finalTotal === null) ||
      (finalTotal !== null && deposit + balancePayments > finalTotal)) {
    throw new Error("Receipt allocation exceeds the supported draft terms or lacks a final total.");
  }
  const digest = createHash("sha256").update(JSON.stringify([
    "v1", input.scenario, input.terms, input.currency, input.quoteCents, input.finalTotalCents, normalized,
  ])).digest("hex");
  return {
    kind: "SYNTHETIC_RECONCILIATION_ONLY",
    scenario: input.scenario,
    fingerprint: digest,
    currency: "USD",
    depositTargetCents: Number(target),
    clearedDepositCreditCents: Number(deposit),
    depositShortfallCents: Number(target - deposit),
    finalTotalCents: input.finalTotalCents,
    clearedBalancePaymentsCents: Number(balancePayments),
    remainingBalanceCents: finalTotal === null ? null : Number(finalTotal - deposit - balancePayments),
  };
}

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== "preview") {
    throw new Error("Usage: node scripts/preview-sourcing-balance.mjs preview < synthetic-scenario.json");
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > maxInputBytes) throw new Error("Synthetic scenario exceeds the input limit.");
    chunks.push(chunk);
  }
  let input;
  try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new Error("Supply a single JSON scenario."); }
  console.log(JSON.stringify(previewSourcingBalance(input), null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
