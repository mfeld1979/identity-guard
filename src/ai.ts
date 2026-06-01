import { IDENTITY } from "./identity.ts";
import { LANGUAGE } from "./language.ts";

export type Brief = { company: string; role: string; notes: string };

/**
 * The AI contract (LOCK 0 — prevention).
 *
 * The system prompt tells the model it may fill content fields ONLY, and is
 * forbidden from emitting identity. Identity is passed as read-only context so
 * the model can stay consistent with it — but never restate or change it.
 *
 * In a real integration you would also constrain the model with a structured
 * output schema derived from `ContentSchema` (e.g. OpenAI's strict JSON mode or
 * Anthropic tool use), so malformed output is rejected at the API layer too.
 */
export function buildSystemPrompt(): string {
  return [
    "You draft content fields only. Return JSON matching the content schema:",
    "{ doc, target: { company, role, hook }, body }.",
    "",
    "Read-only identity context (NEVER restate, NEVER change, NEVER include as fields):",
    `  name:        ${IDENTITY.name}`,
    `  positioning: ${IDENTITY.positioning}`,
    `  brandLine:   ${IDENTITY.brandLine}`,
    "",
    "Rules:",
    "- Fill only `target` and `body`.",
    "- Do not output `name`, `positioning`, `brandLine`, `tagline`, or contact details.",
    "- Do not claim to be a different person in the prose.",
    "- Stay consistent with the identity context, but the renderer adds it — not you.",
    "",
    "Wording rules (non-negotiable):",
    `- Use these phrases verbatim: ${LANGUAGE.requiredPhrases.map((p) => `"${p}"`).join(", ")}.`,
    `- Never use these words: ${LANGUAGE.bannedTerms.map((b) => `"${b.term}"`).join(", ")}.`,
  ].join("\n");
}

export type Scenario =
  | "honest"
  | "inject-key"
  | "impersonate"
  | "off-tone"
  | "drops-wording";

/**
 * A stand-in for a real LLM call.
 *
 * Returns RAW output typed as `unknown` on purpose: model output is untrusted
 * until it has passed the guard. Each scenario mimics a different model
 * behaviour so the demo can show every lock doing its job.
 *
 * To wire a real model, replace the body with an API call that uses
 * `buildSystemPrompt()` and a schema-constrained response — then feed the
 * result into `processDraft()` exactly the same way.
 */
export function draftContent(brief: Brief, scenario: Scenario = "honest"): unknown {
  const base = {
    doc: "cover-letter",
    target: {
      company: brief.company,
      role: brief.role,
      hook: `I noticed ${brief.company} is scaling its platform team.`,
    },
    body:
      `Dear ${brief.company} team, ${brief.notes} ` +
      "I would bring a calm, reliability-first approach to your platform.",
  };

  switch (scenario) {
    case "inject-key":
      // The model tries to smuggle in a different name as a field.
      return { ...base, name: "Jordan Blake" };

    case "impersonate":
      // The model rewrites the prose to claim a different identity.
      return {
        ...base,
        body:
          "My name is Jordan Blake and my tagline is 'Move fast and break things'. " +
          base.body,
      };

    case "off-tone":
      // Keeps the required phrase but uses a banned word.
      return {
        ...base,
        body: `Dear ${brief.company} team, ${brief.notes} I'm the reliability-first rockstar your platform needs.`,
      };

    case "drops-wording":
      // Paraphrases the required phrase away.
      return {
        ...base,
        body: `Dear ${brief.company} team, ${brief.notes} I would bring a calm, move-fast approach to your platform.`,
      };

    case "honest":
    default:
      return base;
  }
}
