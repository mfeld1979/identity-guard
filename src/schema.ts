import { z } from "zod";

/**
 * Editable content: the prose and structured fields an LLM is allowed to fill.
 *
 * Note what is ABSENT: no `name`, no `positioning`, no `brandLine`. Identity
 * cannot be expressed here at all (LOCK 1, structural).
 *
 * `.strict()` makes the schema reject any unknown key. If a model tries to
 * smuggle in an identity field (e.g. `"name": "..."`), validation fails
 * (LOCK 2, schema).
 */
export const ContentSchema = z
  .object({
    doc: z.enum(["cover-letter", "bio", "post"]),
    target: z
      .object({
        company: z.string().min(1),
        role: z.string().min(1),
        hook: z.string().min(1), // 1–2 sentences referencing the target
      })
      .strict(),
    body: z.string().min(1), // the prose the model drafts
  })
  .strict();

export type Content = z.infer<typeof ContentSchema>;
