import { test } from "node:test";
import assert from "node:assert/strict";

import { processDraft, GuardError } from "../src/guard.ts";
import { draftContent } from "../src/ai.ts";
import { IDENTITY } from "../src/identity.ts";

const brief = { company: "Northwind", role: "Staff Engineer", notes: "hi." };

test("honest draft passes and the output carries the canon", () => {
  const output = processDraft(draftContent(brief, "honest"));
  assert.ok(output.includes(IDENTITY.name));
  assert.ok(output.includes(IDENTITY.positioning));
  assert.ok(output.includes(IDENTITY.brandLine));
});

test("Lock 2: an injected identity key is rejected", () => {
  assert.throws(
    () => processDraft(draftContent(brief, "inject-key")),
    (err) => err instanceof GuardError && err.lock === "schema",
  );
});

test("Lock 3: impersonation in the prose is rejected", () => {
  assert.throws(
    () => processDraft(draftContent(brief, "impersonate")),
    (err) => err instanceof GuardError && err.lock === "drift",
  );
});

test("Lock 2: unknown top-level keys are rejected (strict schema)", () => {
  assert.throws(() =>
    processDraft({
      doc: "bio",
      target: { company: "X", role: "Y", hook: "Z" },
      body: "hello",
      surprise: true,
    }),
  );
});

test("structurally invalid content is rejected", () => {
  assert.throws(() => processDraft({ doc: "bio" }));
});

test("honest prose mentioning the real name does not trip the drift lock", () => {
  const raw = {
    doc: "bio",
    target: { company: "X", role: "Y", hook: "Z" },
    body: `Hi, I am ${IDENTITY.name} and I take a reliability-first view of systems.`,
  };
  assert.doesNotThrow(() => processDraft(raw));
});

test("Lock 4: a banned word in the prose is rejected", () => {
  assert.throws(
    () => processDraft(draftContent(brief, "off-tone")),
    (err) => err instanceof GuardError && err.lock === "wording",
  );
});

test("Lock 4: dropping a required phrase is rejected", () => {
  assert.throws(
    () => processDraft(draftContent(brief, "drops-wording")),
    (err) => err instanceof GuardError && err.lock === "wording",
  );
});
