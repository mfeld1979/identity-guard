import { buildSystemPrompt, draftContent, type Brief, type Scenario } from "./ai.ts";
import { processDraft, GuardError } from "./guard.ts";
import { IDENTITY } from "./identity.ts";
import { LANGUAGE } from "./language.ts";

const line = "─".repeat(64);

function runScenario(label: string, scenario: Scenario, brief: Brief) {
  console.log(`\n${line}\nScenario: ${label}  (model behaviour: "${scenario}")`);
  const raw = draftContent(brief, scenario);
  try {
    const output = processDraft(raw);
    console.log("✅ PASSED all locks — rendered document:\n");
    console.log(output);
  } catch (err) {
    if (err instanceof GuardError) {
      console.log(`🛑 BLOCKED by the ${err.lock} lock:`);
      console.log(`   ${err.message}`);
    } else {
      console.log(`🛑 BLOCKED by schema validation:`);
      console.log(`   ${(err as Error).message.split("\n")[0]}`);
    }
  }
}

const brief: Brief = {
  company: "Northwind",
  role: "Staff Platform Engineer",
  notes: "your move to multi-region caught my eye.",
};

console.log(line);
console.log("THE CANON (the only place the non-negotiable lives):");
console.log(`  who:      ${IDENTITY.name} — ${IDENTITY.positioning}`);
console.log(`  brand:    ${IDENTITY.brandLine}`);
console.log(`  required: ${LANGUAGE.requiredPhrases.map((p) => `"${p}"`).join(", ")}`);
console.log(`  banned:   ${LANGUAGE.bannedTerms.map((b) => `"${b.term}"`).join(", ")}`);

console.log(`\n${line}\nTHE AI CONTRACT (system prompt sent to the model):\n`);
console.log(buildSystemPrompt());

runScenario("Honest draft", "honest", brief);
runScenario("Model injects a name field", "inject-key", brief);
runScenario("Model impersonates in the prose", "impersonate", brief);
runScenario("Model uses a banned word", "off-tone", brief);
runScenario("Model drops a required phrase", "drops-wording", brief);

console.log(`\n${line}\nWho you are and how you speak stayed invariant across all scenarios. ✦`);
