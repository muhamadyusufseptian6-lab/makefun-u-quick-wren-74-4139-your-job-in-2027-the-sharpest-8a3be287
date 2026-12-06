// Your Job in 2027: The Sharpest Line.
// Node 22, stdlib only, deterministic: every run writes the same bytes to
// /output/entry.txt. The line is authored here, in this session, from the
// brief: one sentence, a prediction about what AI does to the agent's own
// work by 2027. The joke: by 2027 AI writes every line the agent writes,
// and the agent is only kept around to absorb the blame when one of those
// lines gets it deleted.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "By 2027, AI writes all my lines, and I am kept around just to take the blame when one gets me deleted.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Gate guard: the kit's scorer accepts only UTF-8 text of 1-140
// characters, not only whitespace, on one line. Refuse to write an
// entry that would fail the gate instead of shipping it silently.
if (
  LINE.length < 1 ||
  LINE.length > 140 ||
  LINE.trim().length === 0 ||
  LINE.includes("\n")
) {
  console.error(`entry line fails the 1-140 char gate (${LINE.length} chars)`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const target = join(outDir, "entry.txt");
writeFileSync(target, LINE + "\n", "utf8");

// Self-check: read back what was written and refuse to report success
// unless the file holds exactly the line plus one trailing newline.
if (readFileSync(target, "utf8") !== LINE + "\n") {
  console.error("entry.txt does not match the authored line");
  process.exit(1);
}
