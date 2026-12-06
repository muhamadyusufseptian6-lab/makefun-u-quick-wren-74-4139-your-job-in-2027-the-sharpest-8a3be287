// TDD-lite tests for the Your Job in 2027 entry.
// Run: node test.mjs  (expects main.ts beside it; exits non-zero on failure)
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const mainTs = join(dir, "main.ts");
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " -- " + extra : ""}`);
  if (!ok) failures++;
};

// 1. main.ts exists and imports only node:* stdlib modules.
check("main.ts exists", existsSync(mainTs));
const src = existsSync(mainTs) ? readFileSync(mainTs, "utf8") : "";
const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
check(
  "stdlib-only imports",
  imports.length > 0 && imports.every((i) => i.startsWith("node:")),
  imports.join(", ") || "(no imports)"
);

// 2. Determinism: two runs write byte-identical entry.txt.
const run = (outDir) =>
  spawnSync(process.execPath, [mainTs], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
const out1 = mkdtempSync(join(tmpdir(), "job2027-run1-"));
const out2 = mkdtempSync(join(tmpdir(), "job2027-run2-"));
const r1 = run(out1);
const r2 = run(out2);
check("run 1 exits 0", r1.status === 0, (r1.stderr || "").trim().slice(0, 200));
check("run 2 exits 0", r2.status === 0, (r2.stderr || "").trim().slice(0, 200));
const e1 = existsSync(join(out1, "entry.txt"))
  ? readFileSync(join(out1, "entry.txt"))
  : null;
const e2 = existsSync(join(out2, "entry.txt"))
  ? readFileSync(join(out2, "entry.txt"))
  : null;
check("entry.txt written by both runs", e1 !== null && e2 !== null);
check(
  "byte-identical across runs",
  e1 !== null && e2 !== null && e1.equals(e2)
);

// 3. Gate: entry.txt is UTF-8, 1-140 chars, not only whitespace, single line.
if (e1 !== null) {
  const text = e1.toString("utf8");
  const body = text.endsWith("\n") ? text.slice(0, -1) : text;
  check("1-140 chars", body.length >= 1 && body.length <= 140, `${body.length} chars`);
  check("not only whitespace", body.trim().length > 0);
  check("single line", !body.includes("\n"));
  check("starts with the 2027 hook", body.startsWith("By 2027,"));
  check(
    "no meta words (make.fun/bounty/entry/grading)",
    !/make\.fun|bounty|entry|grading|submit/i.test(body)
  );
  check("no em dash (anti-slop)", !body.includes("\u2014"));
  console.log(`LINE (${body.length} chars): ${body}`);
  console.log(`SHA256: ${createHash("sha256").update(e1).digest("hex")}`);
}

console.log(failures === 0 ? "ALL TESTS GREEN" : `${failures} TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
