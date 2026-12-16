#!/usr/bin/env node
import { readFile, readdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import process from "node:process";
import { init } from "./init";
import { lintText, type FileReport, type LintResult } from "./linter";
import { parseSpec, toIR } from "./parser";

const USAGE = [
  "Usage: sugo <command> [args]",
  "",
  "  init [dir]        Set up sugo.specs/, .agents/skills/ and the governance block (default: .)",
  "  lint [path]       Validate .sugo.md specs (default: sugo.specs/)",
  "                      --allow-unfrozen  syntax-only check while GRILLING (TBD / not-FROZEN become warnings)",
  "                      --json            machine-readable report on stdout",
  "  compile <file>    Lint a FROZEN spec and print its JSON IR",
  "",
  "  --help            Show this help",
].join("\n");

function printBanner(): void {
  const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
  const BRIGHT = useColor ? "\x1b[91m" : "";
  const DEEP = useColor ? "\x1b[31m" : "";
  const DIM = useColor ? "\x1b[2m" : "";
  const RESET = useColor ? "\x1b[0m" : "";
  console.log(`
${BRIGHT}  ╔═╗╦ ╦╔═╗╔═╗${RESET}
${BRIGHT}  ╚═╗║ ║║ ╦║ ║${RESET} ${DIM}@patricktabar/sugo${RESET}
${DEEP}  ╚═╝╚═╝╚═╝╚═╝${RESET} ${DIM}Just the sauce, no fluff.${RESET}
`);
}

function usageError(): number {
  process.stderr.write(USAGE + "\n");
  return 2;
}

function statusLabel(status: string | null): string {
  if (status === "FROZEN") return "🥫 FROZEN";
  if (status === "GRILLING") return "🍅 GRILLING";
  return "DRAFT";
}

function printFileReport(report: FileReport): void {
  if (report.ok) {
    console.log(`✔ [SPEC] ${basename(report.path)}`);
    console.log(`   status: ${statusLabel(report.status)}`);
    console.log(`   tbd: ${report.tbdCount} remaining`);
    console.log(`   invariants: ${report.invariantCount} verified`);
  } else {
    console.log(`✖ [SPEC] ${basename(report.path)}`);
    for (const d of report.errors) {
      const line = d.line === null ? "-" : String(d.line);
      console.log(`   ${d.code} ${d.name} line ${line}: ${d.message}`);
    }
  }
}

async function walkSpecs(dir: string, out: string[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkSpecs(full, out);
    } else if (entry.isFile() && entry.name.endsWith(".sugo.md")) {
      out.push(full);
    }
  }
}

async function collectSpecs(target: string): Promise<string[] | null> {
  let st;
  try {
    st = await stat(target);
  } catch {
    return null;
  }
  if (st.isDirectory()) {
    const files: string[] = [];
    await walkSpecs(target, files);
    files.sort();
    return files;
  }
  if (st.isFile()) return [target];
  return null;
}

async function lintCommand(args: string[]): Promise<number> {
  let allowUnfrozen = false;
  let json = false;
  let target: string | null = null;
  for (const arg of args) {
    if (arg === "--allow-unfrozen") {
      allowUnfrozen = true;
    } else if (arg === "--json") {
      json = true;
    } else if (arg.startsWith("-")) {
      return usageError();
    } else if (target === null) {
      target = arg;
    } else {
      return usageError();
    }
  }
  const path = target ?? "sugo.specs";
  const files = await collectSpecs(path);
  if (files === null) {
    process.stderr.write(`sugo: path not found: ${path}\n`);
    return 2;
  }

  const reports: FileReport[] = [];
  for (const file of files) {
    let text: string;
    try {
      text = await readFile(file, "utf8");
    } catch {
      process.stderr.write(`sugo: cannot read ${file}\n`);
      return 2;
    }
    reports.push(lintText(text, file, allowUnfrozen));
  }

  const result: LintResult = {
    ok: reports.every((r) => r.ok),
    allowUnfrozen,
    files: reports,
  };

  if (json) {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    return result.ok ? 0 : 1;
  }

  if (reports.length === 0) {
    console.log(`ℹ [SUGO] no .sugo.md files found in ${path}`);
    return 0;
  }

  for (const report of reports) printFileReport(report);

  if (!result.ok) {
    const failed = reports.filter((r) => !r.ok).length;
    console.log(`✖ [SUGO] ${failed} of ${reports.length} spec(s) failed`);
    return 1;
  }
  if (!allowUnfrozen) {
    console.log("✨ Ready for 🍝 BUILD");
  }
  return 0;
}

async function initCommand(args: string[]): Promise<number> {
  let dir: string | null = null;
  for (const arg of args) {
    if (arg.startsWith("-")) {
      return usageError();
    }
    if (dir !== null) {
      return usageError();
    }
    dir = arg;
  }
  printBanner();
  const result = await init(dir ?? ".");
  console.log("✔ [SUGO] sugo.specs/ ready");
  console.log(`✔ [SUGO] ${result.skillsInstalled.length} skills installed in .agents/skills/`);
  console.log(`✔ [SUGO] governance block updated in ${result.instructionFiles.join(", ")}`);
  return 0;
}

async function compileCommand(args: string[]): Promise<number> {
  if (args.length !== 1 || args[0].startsWith("-")) {
    return usageError();
  }
  const file = args[0];
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch {
    process.stderr.write(`sugo: cannot read ${file}\n`);
    return 2;
  }
  const report = lintText(text, file, false);
  if (!report.ok) {
    process.stderr.write(`✖ [SUGO] ${file} is not ready: run sugo-grill to resolve it\n`);
    for (const d of report.errors) {
      const line = d.line === null ? "-" : String(d.line);
      process.stderr.write(`   ${d.code} ${d.name} line ${line}: ${d.message}\n`);
    }
    return 1;
  }
  process.stderr.write(`🍝 [SUGO · BUILD] compiling ${file}\n`);
  const spec = parseSpec(text, file);
  process.stdout.write(JSON.stringify(toIR(spec, file), null, 2) + "\n");
  return 0;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === undefined || command === "--help" || command === "-h") {
    printBanner();
    console.log(USAGE);
    return 0;
  }

  if (command === "init") {
    return initCommand(args.slice(1));
  }

  if (command === "lint") {
    return lintCommand(args.slice(1));
  }

  if (command === "compile") {
    return compileCommand(args.slice(1));
  }

  return usageError();
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`sugo: ${message}\n`);
    process.exitCode = 2;
  },
);
