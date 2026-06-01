import { ContentSchema, type Content } from "./schema.ts";
import { IDENTITY } from "./identity.ts";
import { LANGUAGE } from "./language.ts";
import { render } from "./render.ts";

export type GuardLock = "schema" | "drift" | "wording";

/** Thrown when a lock catches an attempt to alter the invariant identity. */
export class GuardError extends Error {
  lock: GuardLock;
  constructor(lock: GuardLock, message: string) {
    super(`[${lock}] ${message}`);
    this.name = "GuardError";
    this.lock = lock;
  }
}

/** Keys that may never appear in model output, in any normalized spelling. */
const FORBIDDEN_KEYS = new Set([
  "name",
  "positioning",
  "brandline",
  "tagline",
]);

const normalizeKey = (k: string) => k.toLowerCase().replace(/[_\-\s]/g, "");

/**
 * LOCK 2a — reject injected identity keys anywhere in the raw model output,
 * before schema parsing. A belt to `.strict()`'s suspenders: it produces a
 * clear, identity-specific error and walks nested objects/arrays.
 */
function assertNoIdentityKeys(value: unknown, path = "$"): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => assertNoIdentityKeys(v, `${path}[${i}]`));
  } else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(normalizeKey(key))) {
        throw new GuardError(
          "schema",
          `forbidden identity key in model output: "${key}" at ${path}`,
        );
      }
      assertNoIdentityKeys(child, `${path}.${key}`);
    }
  }
}

const normalizeText = (s: string) =>
  s
    .normalize("NFKD") // fold accents: "é" → "e" + combining mark
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "") // drops combining marks and punctuation
    .replace(/\s+/g, " ")
    .trim();

/**
 * LOCK 3a — drift / impersonation check on the free prose.
 *
 * The prose must not assert a foreign identity. This heuristic catches the
 * common case ("My name is …", "Ich bin …"). It is intentionally simple and
 * documented as such: in production, pair it with an LLM judge or a named-
 * entity check. The deterministic guarantee comes from `assertCanonIntact`.
 */
function assertNoIdentityDrift(body: string): void {
  // Trigger phrase: case-insensitive ("My name is" / "my name is").
  const trigger = /(?:i am|i['’]m|my name is|ich bin|ich hei(?:ss|ß)e)\s+/giu;
  // The claimed name that follows: case-SENSITIVE (1–3 capitalized words).
  const properName = /^(\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+){0,2})/u;

  for (const match of body.matchAll(trigger)) {
    const rest = body.slice((match.index ?? 0) + match[0].length);
    const claimed = properName.exec(rest)?.[1];
    if (claimed && normalizeText(claimed) !== normalizeText(IDENTITY.name)) {
      throw new GuardError(
        "drift",
        `prose asserts a foreign identity: "${claimed}"`,
      );
    }
  }
}

/**
 * LOCK 3b — canon integrity on the rendered output.
 *
 * Deterministic backstop: the exact canon strings must be present in the final
 * document. Catches a render regression or any tampering between validate and
 * render.
 */
function assertCanonIntact(output: string): void {
  for (const required of [
    IDENTITY.name,
    IDENTITY.positioning,
    IDENTITY.brandLine,
  ]) {
    if (!output.includes(required)) {
      throw new GuardError(
        "drift",
        `canon string missing from rendered output: "${required}"`,
      );
    }
  }
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * LOCK 4 — wording rules (the language canon, deterministic).
 *
 * Two non-negotiables that are not identity but are still invariant:
 *   - banned terms must not appear in the generated prose;
 *   - required phrases must appear verbatim in the rendered document.
 *
 * This is the hard, checkable slice of "the way you speak". Holistic tone is
 * out of scope here (see README) — it belongs in the prompt and, optionally, an
 * LLM judge.
 */
function assertWordingRules(body: string, output: string): void {
  for (const { term, use } of LANGUAGE.bannedTerms) {
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
    if (pattern.test(body)) {
      throw new GuardError(
        "wording",
        `banned term in prose: "${term}" — use "${use}" instead`,
      );
    }
  }
  for (const phrase of LANGUAGE.requiredPhrases) {
    if (!output.includes(phrase)) {
      throw new GuardError(
        "wording",
        `required wording missing (must appear verbatim): "${phrase}"`,
      );
    }
  }
}

/**
 * Run untrusted model output through all locks and render the final document.
 *
 * Defense in depth — any single lock failing aborts the whole pipeline:
 *   2a  no injected identity keys
 *   2b  strict schema validation
 *   3a  no identity impersonation in prose
 *   3b  canon present and intact in the output
 *   4   wording rules (banned terms / required phrases)
 *
 * @throws {GuardError} when an identity or wording lock trips
 * @throws {z.ZodError} when the content is structurally invalid
 */
export function processDraft(raw: unknown): string {
  assertNoIdentityKeys(raw); // Lock 2a
  const content: Content = ContentSchema.parse(raw); // Lock 2b
  assertNoIdentityDrift(content.body); // Lock 3a
  const output = render(content);
  assertCanonIntact(output); // Lock 3b
  assertWordingRules(content.body, output); // Lock 4
  return output;
}
