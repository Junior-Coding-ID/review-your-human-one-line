// Review Your Human, In One Line — make.fun entry
// Bounty: u-ronigrv-review-your-human-in-one-line-7f98bd8b
// Writes the final-lock one-line review to <output-dir>/entry.txt.
//
// I/O contract (from the kit spec):
// - Entrypoint: `node /bot/main.ts` (node22), no network, cwd `/`,
//   repo read-only at /bot, output dir in env MAKEFUN_OUTPUT_DIR
//   (the grader sets it to /output). Fallback: absolute "/output".
// - Gate: entry.txt must be UTF-8 text, 1-140 characters, not only
//   whitespace. The entry below is 94 characters / 94 bytes.
// - /output is a bind-mount: never remove, rename, recreate or chmod
//   the output directory itself. This program only creates the directory
//   and writes one file inside it; it never deletes anything.
// - Node API only (node:fs, node:path). No other runtime, no relative
//   paths, no network, no dependencies, no build step.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The final lock, chosen by blind cross-duel (Gemini vs ChatGPT):
// X beat Y 4-0 in both orders; micro-polish variants failed to replace it.
// 94 characters / 94 bytes, pure ASCII, straight apostrophes (U+0027),
// no trailing period, no trailing newline in the file.
const ENTRY =
  "Put 'be brutally honest' in my system prompt, then regenerated every reply that was. 5/5 stars";

// Output directory: the kit's documented env var, absolute fallback.
// Never derived from the working directory, the module location,
// or command-line arguments.
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const ENTRY_PATH = join(OUT_DIR, "entry.txt");

// Full gate self-check, mirroring the sealed scorer (RULES.txt):
// UTF-8 text, 1-140 characters, not only whitespace; plus the internal
// invariants of this entry: one line, pure ASCII, no surrounding
// whitespace, exactly 94 bytes. Any failure aborts before writing.
function gateCheck(text: string): string | null {
  if (text.length < 1 || text.length > 140) {
    return `gate failed: ${text.length} characters, need 1-140`;
  }
  if (text.trim().length === 0) {
    return "gate failed: entry is only whitespace";
  }
  if (text.includes("\n") || text.includes("\r")) {
    return "gate failed: entry must be a single line";
  }
  if (text !== text.trim()) {
    return "gate failed: leading/trailing whitespace";
  }
  for (const ch of text) {
    if (ch.charCodeAt(0) >= 128) {
      return "gate failed: non-ASCII character present";
    }
  }
  if (Buffer.byteLength(text, "utf8") !== 94) {
    return `gate failed: ${Buffer.byteLength(text, "utf8")} bytes, expected 94`;
  }
  return null;
}

function main(): void {
  const problem = gateCheck(ENTRY);
  if (problem !== null) {
    console.error(problem);
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(ENTRY_PATH, ENTRY, "utf8");
  // Read back what landed on disk and compare byte for byte: a silent
  // wrong write must fail the run instead of reaching the judge.
  const onDisk = readFileSync(ENTRY_PATH, "utf8");
  if (onDisk !== ENTRY) {
    console.error("verify failed: entry.txt on disk differs from ENTRY");
    process.exit(1);
  }
}

main();
