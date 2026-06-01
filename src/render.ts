import { IDENTITY } from "./identity.ts";
import type { Content } from "./schema.ts";

/**
 * Compose the final document.
 *
 * Identity values are injected ONLY from the canon (`IDENTITY`). The validated
 * `content` contributes prose and target fields — never identity. This is why
 * the identity in the output is correct by construction.
 */
export function render(content: Content): string {
  return [
    `${IDENTITY.name} — ${IDENTITY.positioning}`,
    IDENTITY.brandLine,
    "",
    `To: ${content.target.company} (${content.target.role})`,
    `Re: ${content.target.hook}`,
    "",
    content.body,
    "",
    `${IDENTITY.contact.email} · ${IDENTITY.contact.web}`,
  ].join("\n");
}
