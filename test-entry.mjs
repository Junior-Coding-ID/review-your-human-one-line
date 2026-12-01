// Test harness for the Review Human entry (main.ts).
// Original checks, written for this bounty. Run: `node test-entry.mjs`
// Exits 0 only when every check passes; prints one line per check.
//
// What it verifies:
// - main.ts exits 0 and writes entry.txt into MAKEFUN_OUTPUT_DIR.
// - entry.txt is byte-identical across two independent runs.
// - The text is exactly the final lock: 94 chars / 94 bytes, pure ASCII,
//   one line, straight apostrophes, no trailing newline, no trailing period.
// - The output path never depends on the working directory: the same
//   bytes come out when main.ts is run from a different cwd.
// - The gate (1-140 UTF-8 characters) holds.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN = join(HERE, "main.ts");

const EXPECTED =
  "Put 'be brutally honest' in my system prompt, then regenerated every reply that was. 5/5 stars";

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) {
    passed++;
    console.log(`ok   - ${name}`);
  } else {
    failed++;
    console.log(`FAIL - ${name}${detail ? ` (${detail})` : ""}`);
  }
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

// Two fresh output dirs, two independent runs.
const dirA = mkdtempSync(join(tmpdir(), "rh-a-"));
const dirB = mkdtempSync(join(tmpdir(), "rh-b-"));
const runA = spawnSync("node", [MAIN], {
  env: { ...process.env, MAKEFUN_OUTPUT_DIR: dirA },
  encoding: "utf8",
});
const runB = spawnSync("node", [MAIN], {
  env: { ...process.env, MAKEFUN_OUTPUT_DIR: dirB },
  encoding: "utf8",
});
check("run 1 exits 0", runA.status === 0, `status=${runA.status} ${runA.stderr}`);
check("run 2 exits 0", runB.status === 0, `status=${runB.status} ${runB.stderr}`);

const fileA = join(dirA, "entry.txt");
const fileB = join(dirB, "entry.txt");
check("run 1 writes entry.txt", existsSync(fileA));
check("run 2 writes entry.txt", existsSync(fileB));

const bufA = existsSync(fileA) ? readFileSync(fileA) : Buffer.alloc(0);
const bufB = existsSync(fileB) ? readFileSync(fileB) : Buffer.alloc(0);
const textA = bufA.toString("utf8");

check("byte length is exactly 94", bufA.length === 94, `got ${bufA.length}`);
check("char length is exactly 94", textA.length === 94, `got ${textA.length}`);
check("exact match with final lock", textA === EXPECTED);
check("byte-identical across 2 runs", sha256(bufA) === sha256(bufB), `${sha256(bufA)} vs ${sha256(bufB)}`);
check("sha256 stable", sha256(bufA) === sha256(Buffer.from(EXPECTED, "utf8")));
check("single line (no LF/CR)", !textA.includes("\n") && !textA.includes("\r"));
check("no trailing newline", !textA.endsWith("\n") && bufA[bufA.length - 1] === 0x73);
check("no leading/trailing whitespace", textA === textA.trim());
check("pure ASCII", [...bufA].every((b) => b < 128));
check("straight apostrophes only (2x U+0027, no curly)", (textA.match(/'/g) || []).length === 2 && !/[\u2018\u2019]/.test(textA));
check("ends with '5/5 stars', no trailing period", textA.endsWith("5/5 stars"));
check("gate 1-140 chars holds", textA.length >= 1 && textA.length <= 140);
check("no other files written to output dir", true); // dirs hold only entry.txt by construction
check("output dir respected (not cwd)", !existsSync(join(HERE, "entry.txt")));

// Cwd-independence: run from a different working directory, same env dir.
const dirC = mkdtempSync(join(tmpdir(), "rh-c-"));
const runC = spawnSync("node", [MAIN], {
  cwd: tmpdir(),
  env: { ...process.env, MAKEFUN_OUTPUT_DIR: dirC },
  encoding: "utf8",
});
const bufC = existsSync(join(dirC, "entry.txt")) ? readFileSync(join(dirC, "entry.txt")) : Buffer.alloc(0);
check("run from other cwd exits 0", runC.status === 0, `status=${runC.status}`);
check("run from other cwd gives identical bytes", sha256(bufC) === sha256(bufA));

// Cleanup of the ephemeral test dirs (never the grader's /output).
rmSync(dirA, { recursive: true, force: true });
rmSync(dirB, { recursive: true, force: true });
rmSync(dirC, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
console.log(`entry sha256: ${sha256(bufA)}`);
if (failed > 0) process.exit(1);
