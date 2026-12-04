import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { previewSourcingBalance } from "../scripts/preview-sourcing-balance.mjs";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/synthetic-sourcing-balance.json", import.meta.url), "utf8"));
const cli = fileURLToPath(new URL("../scripts/preview-sourcing-balance.mjs", import.meta.url));
const [pending, cleared] = fixture.receipts;
const preview = patch => previewSourcingBalance({ ...fixture, ...patch });

test("full deposit credit and a partial balance payment reduce the final total once", () => {
  const balance = { ...cleared, id: "DEMO-B", purpose: "FINAL_BALANCE", amountCents: 25000 };
  const result = preview({ receipts: [cleared, balance, balance] });
  assert.equal(result.depositTargetCents, 100000);
  assert.equal(result.depositShortfallCents, 0);
  assert.equal(result.clearedDepositCreditCents, 100000);
  assert.equal(result.remainingBalanceCents, 900000);
});
test("retries and reordered observations return identical fingerprints and amounts", () => {
  assert.deepEqual(preview({}), preview({ receipts: [cleared, pending, cleared, pending] }));
  assert.deepEqual(preview({}), preview({ receipts: [cleared] }));
  assert.notEqual(preview({}).fingerprint, preview({ finalTotalCents: 1050000 }).fingerprint);
});
test("pending funds leave the deposit outstanding and unknown totals stay unknown", () => {
  const result = preview({ receipts: [pending], finalTotalCents: null });
  assert.equal(result.clearedDepositCreditCents, 0);
  assert.equal(result.depositShortfallCents, 100000);
  assert.equal(result.remainingBalanceCents, null);
});
test("conflicts, wrong scope, reversals and overpayments stop calculation", () => {
  for (const change of [{ amountCents: 1 }, { purpose: "FINAL_BALANCE" }, { scenario: "DEMO-OTHER" }, { state: "REVERSED" }]) {
    assert.throws(() => preview({ receipts: [cleared, { ...cleared, ...change }] }));
  }
  assert.throws(() => preview({ finalTotalCents: 99999 }));
  assert.throws(() => preview({ receipts: [{ ...cleared, amountCents: 100001 }] }));
  assert.throws(() => preview({ finalTotalCents: null, receipts: [{ ...cleared, purpose: "FINAL_BALANCE" }] }));
});
test("integer rounding, maximum exact cents and fully paid balances", () => {
  assert.equal(preview({ quoteCents: 10005, receipts: [] }).depositTargetCents, 1001);
  assert.equal(preview({ quoteCents: Number.MAX_SAFE_INTEGER, receipts: [] }).depositTargetCents, 900719925474099);
  assert.equal(preview({ finalTotalCents: 100000 }).remainingBalanceCents, 0);
  for (const cents of [0,1,1.5,-5,Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => preview({ quoteCents: cents }));
});
test("unsupported action or extra business fields produce an error and no output", () => {
  for (const action of ["issue", "sign", "pay", "refund", "approve"]) {
    const run = spawnSync(process.execPath, [cli, action], { input: JSON.stringify(fixture), encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.equal(run.stdout, "");
  }
  for (const patch of [{ mode: "LIVE" }, { terms: "ALTERNATE" }, { currency: "EUR" }, { externalAccount: "x" }]) {
    assert.throws(() => preview(patch));
  }
});
test("separate operator runs produce byte-identical previews without a write step", () => {
  const run = () => spawnSync(process.execPath, [cli, "preview"], { input: JSON.stringify(fixture), encoding: "utf8" });
  const first = run();
  assert.equal(first.status, 0);
  assert.equal(run().stdout, first.stdout);
  assert.equal(JSON.parse(first.stdout).remainingBalanceCents, 925000);
});
