/**
 * The invariant canon — the "Superego".
 *
 * This is the ONLY place identity lives. Name, positioning and brand line are
 * non-negotiable at runtime; they can only ever change by a deliberate human
 * edit to this file (a conscious commit to the canon).
 *
 * LOCK 1 (structural): the editable content type (see `schema.ts`) has no fields
 * for any of these values. There is simply nothing in the writable layer to
 * overwrite. The render step always reads identity from here, never from content.
 *
 * The persona below is fictional — replace it with your own.
 */
export const IDENTITY = Object.freeze({
  name: "Alex Doe",
  positioning: "Cloud Infrastructure · Developer Tooling",
  brandLine: "Make the hard parts boring.",
  contact: Object.freeze({
    email: "alex@example.com",
    web: "example.com",
  }),
});

export type Identity = typeof IDENTITY;
