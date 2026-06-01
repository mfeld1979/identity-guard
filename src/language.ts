/**
 * The language canon — non-negotiable wording.
 *
 * Same philosophy as the identity canon, one layer out: it's not only *who*
 * you are that must not drift, but *how* you speak. Some phrasings are
 * deliberate and invariant; some words you never use.
 *
 * Two enforceable, deterministic kinds of rule (see LOCK 4 in `guard.ts`):
 *
 *   requiredPhrases — must appear VERBATIM in every rendered document. If the
 *                     model paraphrases them away, the build is rejected.
 *   bannedTerms     — must NEVER appear in the generated prose. `use` is the
 *                     preferred alternative, surfaced in the error message.
 *
 * What this canon does NOT try to do: enforce holistic "voice" or tone. That is
 * a generation-time concern (prompt + examples) plus, optionally, an LLM judge.
 * See the limitations section in the README.
 *
 * The values below belong to the fictional demo persona — replace with yours.
 */
export const LANGUAGE = Object.freeze({
  requiredPhrases: Object.freeze(["reliability-first"]),
  bannedTerms: Object.freeze([
    { term: "rockstar", use: "engineer" },
    { term: "ninja", use: "specialist" },
    { term: "synergy", use: "—" },
  ]),
});

export type LanguageCanon = typeof LANGUAGE;
