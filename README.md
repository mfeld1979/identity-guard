# Identity Guard

> Let an LLM fill the content — make it **structurally impossible** for it to change who you are or how you speak.

A small, dependency-light pattern (TypeScript + [Zod](https://zod.dev)) for AI content
pipelines. The model drafts prose and fields freely, but the **non-negotiables are
invariant** — your identity (name, positioning, brand line) *and* your wording
(phrases that must appear verbatim, words you never use). They can only change by a
deliberate human edit to a canon file. Everything else is defense in depth.

```
Content is editable.   Template is the shell.   The non-negotiable is invariant.
```

This is the generalized, anonymized core of a real personal content pipeline
(cover letters, bios, posts). When you push source data into target formats, the
variable parts drift — but some things are non-negotiable by conviction, not only
your name, but the way you speak and specific wordings. Those never drift.

> **A note on authorship.** I'm not a software developer — I work in strategic
> communication and AI transformation. This repository is a *concept*: I designed
> the pattern and wrote it up; the code was implemented with AI assistance. The
> contribution here is the idea, not the craftsmanship. See
> [Why this exists](#why-this-exists). Developers who'd refine it — pull requests welcome.

---

## The problem

You want an LLM to generate content in your voice. But a model will happily
"improve" your name, restate your positioning, invent a new tagline, paraphrase a
phrase you insist on, or reach for a word you'd never use — and a single such slip
in an outgoing document is exactly the kind of error you can't afford. Prompt-only
guardrails ("please don't change my name") fail eventually.

## Two canons: who you are, how you speak

The "canon" is the registry of the non-negotiable. It has two parts:

- **Identity** ([`src/identity.ts`](src/identity.ts)) — name, positioning, brand line.
  Injected from the canon at render time, never generated.
- **Language** ([`src/language.ts`](src/language.ts)) — `requiredPhrases` that must
  appear verbatim, and `bannedTerms` the prose may never contain.

Both are enforced **deterministically**. What is *not* in scope here is holistic
"voice" or tone — that is shaped in the prompt and, if you need to check it, by an
LLM judge (see [Limitations](#limitations-honest-notes)).

## The idea: five locks, defense in depth

No single mechanism is trusted. The non-negotiable survives even if any one layer
is bypassed.

```
┌────────────────────────────────────────────────────────────────┐
│ LOCK 0 — AI contract (prevention)                                │
│   System prompt: identity is read-only context, never output.    │
│   Real models also get a schema-constrained response.            │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼  raw model output (untrusted)
┌────────────────────────────────────────────────────────────────┐
│ LOCK 1 — Structural                                              │
│   The editable content type has NO identity fields. There is     │
│   nothing in the writable layer to overwrite.                    │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ LOCK 2 — Schema                                                  │
│   Strict Zod schema + forbidden-key scan reject any smuggled     │
│   identity field (`name`, `positioning`, `brandLine`, …).        │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ LOCK 3 — Drift                                                   │
│   Prose must not impersonate (heuristic), and the rendered       │
│   output must contain the exact identity strings (deterministic).│
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ LOCK 4 — Wording                                                 │
│   No banned terms in the prose; required phrases must appear      │
│   verbatim in the output (the language canon, deterministic).    │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
                  rendered document — the non-negotiable
                  injected from the canon, correct by construction
```

| Lock | File | Trips when… |
|---|---|---|
| 0 · AI contract | [`src/ai.ts`](src/ai.ts) | (prevention — shapes the request) |
| 1 · Structural | [`src/identity.ts`](src/identity.ts), [`src/schema.ts`](src/schema.ts) | impossible by design (compile-time) |
| 2 · Schema | [`src/guard.ts`](src/guard.ts), [`src/schema.ts`](src/schema.ts) | model emits an identity field or unknown key |
| 3 · Drift | [`src/guard.ts`](src/guard.ts) | prose claims a foreign identity, or an identity string is missing from the output |
| 4 · Wording | [`src/guard.ts`](src/guard.ts), [`src/language.ts`](src/language.ts) | prose uses a banned term, or a required phrase is missing |

## Quickstart

Requires **Node.js ≥ 22.6** (it runs the TypeScript directly — no build step).

```bash
npm install
npm run demo     # watch the locks accept an honest draft and block four attacks
npm test         # the locks, proven
```

The demo runs five scenarios against the same brief:

- **Honest draft** → passes all locks, renders the document.
- **Model injects a `name` field** → blocked by the schema lock.
- **Model impersonates in the prose** → blocked by the drift lock.
- **Model uses a banned word** → blocked by the wording lock.
- **Model drops a required phrase** → blocked by the wording lock.

## How it works

```ts
import { processDraft } from "./src/guard.ts";

// `raw` is whatever the model returned — untrusted.
const document = processDraft(raw);
// Throws GuardError (or ZodError) if any lock trips.
// Otherwise returns the rendered document with identity injected from the canon.
```

Identity lives in exactly one place — [`src/identity.ts`](src/identity.ts) — and is
read only by the renderer. The editable [`ContentSchema`](src/schema.ts) has no
identity fields at all, so there is nothing to overwrite. Wording rules live in
[`src/language.ts`](src/language.ts) and are checked the same way.

> **A note on guarantees.** A required phrase rendered into a *fixed slot* (like
> the brand line) is invariant *by construction* — the model can't reach it. A
> required phrase that must live *inside the generated prose* can't be guaranteed
> by construction, but any drift is caught and rejected (verify-and-retry). Both
> are enforceable; the difference is honest to keep in mind.

## Wiring a real model

The demo mocks the LLM so it runs offline. To use a real one, replace the body of
`draftContent()` with an API call that:

1. uses [`buildSystemPrompt()`](src/ai.ts) as the system message, and
2. constrains the response to the content shape (OpenAI strict JSON mode,
   Anthropic tool use, etc.).

Then feed the result into `processDraft()` exactly as the demo does. The guard
does not care whether the output came from a real model or a fixture.

## Limitations (honest notes)

- **Lock 3's impersonation check is a heuristic.** It catches the common
  "My name is …" pattern; it is not a full intent classifier. In production,
  pair it with an LLM judge or named-entity recognition. The *deterministic*
  guarantee is the canon-integrity check on the rendered output.
- **Wording rules are literal.** Banned terms and required phrases are matched as
  words/strings — strong for fixed vocabulary, but they don't understand intent.
  A banned term spelled creatively, or a paraphrase that avoids the exact required
  phrase while changing the meaning, won't be caught by string matching alone.
- **Holistic tone is out of scope.** "Does this *sound* like me?" — register,
  rhythm, stance as a whole — is not a string and can't be enforced
  deterministically. Shape it in the prompt (with examples), and if you must check
  it, add an LLM judge that scores a draft against a voice spec and rejects below a
  threshold. That is probabilistic, not a guarantee — by design, this repo keeps
  the deterministic core separate from that softer layer.
- This guards **identity and wording**, not factual accuracy. Numbers, claims and
  quotes need their own source-of-truth layer.
- Single-author model. Multi-tenant use would key the canon per user.

## Why this exists

I'm not a software developer. For over 20 years I worked in radio and strategic
communication; today I advise on brand and AI transformation. My work lives at one
intersection I keep returning to: **Mensch · Marke · Maschine** — people, brands,
and machines. *„Ich verbinde Menschen, Marken und Maschinen."*

This small project is that idea made concrete. When you let a machine draft on your
behalf, the one thing it must never touch is *who you are*. The guard keeps the
**human** part invariant — your name, your positioning, your voice — while the
**machine** does the drafting. To me that isn't a technical preference; it's a
cultural decision about what should stay human, and where we let the machines in.

So read this repo as a strategist's note, made runnable. I designed the pattern;
AI helped me build it. If it's useful, take it, change it, improve it.

More on how I think: [margenfeld.com](https://margenfeld.com).

## License

[MIT](LICENSE) © 2026 Stefan Margenfeld
