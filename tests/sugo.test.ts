import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lintText } from "../src/linter";
import { parseRule, parseSpec } from "../src/parser";

const CLI_PATH = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

const FROZEN_SPEC = `---
id: COMM-04
title: Chiusura Commessa
status: FROZEN
---
## CONTEXT
- GOAL: Permettere al Titolare di chiudere una commessa completata consolidando i dati.
- OUT_OF_SCOPE: Fatturazione fiscale e invio PEC.
## ACTORS & STATES
- Actors: Titolare, Collaboratore
- States: Draft -> InProgress -> InReview -> Completed
## RULES
- WHEN Collaboratore registra una voce
IF state is Draft or InProgress
THEN incrementa voci registrate
AND ALWAYS salva autore e timestamp.
- WHEN Titolare chiude la commessa
IF state is InProgress and client confirmed and entries > 0
THEN set state to Completed
ELSE reject with missing requirement reason.
## INVARIANTS
- NEVER allow Collaboratore to change state.
- NEVER modify a Completed job.
## EDGE_CASES
- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.
- WHEN Titolare riapre una commessa IF state is Completed and closed less than 24h ago THEN set state to InReview.
`;

const tempDirs: string[] = [];

async function tmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "sugo-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(async () => {
  for (const dir of tempDirs) {
    await rm(dir, { recursive: true, force: true });
  }
});

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

function run(args: string[], cwd: string, env: Record<string, string> = {}): RunResult {
  const proc = Bun.spawnSync(
    [process.execPath, CLI_PATH, ...args],
    { cwd, env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" },
  );
  return {
    code: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

async function writeSpec(dir: string, rel: string, text: string): Promise<string> {
  const path = join(dir, rel);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
  return path;
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

function errorCodes(text: string): string[] {
  return lintText(text, "test.sugo.md", false).errors.map((e) => e.code);
}

describe("parser", () => {
  test("parses the reference frozen spec", () => {
    const spec = parseSpec(FROZEN_SPEC, "test.sugo.md");
    expect(spec.frontmatter?.id).toBe("COMM-04");
    expect(spec.frontmatter?.status).toBe("FROZEN");

    expect(spec.rules).toHaveLength(2);
    expect(spec.rules[0].raw).toBe(
      "WHEN Collaboratore registra una voce IF state is Draft or InProgress THEN incrementa voci registrate AND ALWAYS salva autore e timestamp.",
    );
    expect(spec.rules[0].when).toBe("Collaboratore registra una voce");
    expect(spec.rules[0].if).toBe("state is Draft or InProgress");
    expect(spec.rules[0].then).toBe("incrementa voci registrate");
    expect(spec.rules[0].else).toBeNull();
    expect(spec.rules[0].always).toBe("salva autore e timestamp.");
    expect(spec.rules[1].else).toBe("reject with missing requirement reason.");
    expect(spec.rules[1].always).toBeNull();

    expect(spec.actors).toEqual(["Titolare", "Collaboratore"]);
    expect(spec.states).toEqual(["Draft", "InProgress", "InReview", "Completed"]);
    expect(spec.invariants).toEqual([
      { type: "NEVER", statement: "allow Collaboratore to change state." },
      { type: "NEVER", statement: "modify a Completed job." },
    ]);
    expect(spec.edgeCases).toHaveLength(2);

    const withoutStates = parseSpec(
      FROZEN_SPEC.replace("- States: Draft -> InProgress -> InReview -> Completed\n", ""),
      "test.sugo.md",
    );
    expect(withoutStates.states).toEqual([]);
  });

  test("strips inline frontmatter comments", () => {
    const spec = parseSpec(
      FROZEN_SPEC.replace("status: FROZEN", "status: GRILLING # GRILLING | FROZEN"),
      "test.sugo.md",
    );
    expect(spec.frontmatter?.status).toBe("GRILLING");
  });

  test("parseRule keeps lowercase connectors and orders AND ALWAYS before ELSE", () => {
    const rule = parseRule("WHEN x THEN y AND ALWAYS z. ELSE w.");
    expect(rule.when).toBe("x");
    expect(rule.then).toBe("y");
    expect(rule.always).toBe("z.");
    expect(rule.else).toBe("w.");
    expect(rule.if).toBeNull();
  });
});

describe("linter", () => {
  test("strict lint passes on the frozen reference spec", async () => {
    const dir = await tmp();
    await writeSpec(dir, "sugo.specs/chiusura-commessa.sugo.md", FROZEN_SPEC);
    const report = lintText(FROZEN_SPEC, "chiusura-commessa.sugo.md", false);
    expect(report.ok).toBe(true);
    expect(report.tbdCount).toBe(0);
    expect(report.invariantCount).toBe(2);

    const r = run(["lint"], dir);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("✔ [SPEC] chiusura-commessa.sugo.md");
    expect(r.stdout).toContain("status: 🥫 FROZEN");
    expect(r.stdout).toContain("tbd: 0 remaining");
    expect(r.stdout).toContain("invariants: 2 verified");
    expect(r.stdout).toContain("✨ Ready for 🍝 BUILD");
  });

  test("GRILLING fails by default and passes with --allow-unfrozen", async () => {
    const dir = await tmp();
    const grilling = FROZEN_SPEC.replace("status: FROZEN", "status: GRILLING");
    await writeSpec(dir, "sugo.specs/demo.sugo.md", grilling);

    const strict = run(["lint"], dir);
    expect(strict.code).toBe(1);
    expect(strict.stdout).toContain("E07 NOT_FROZEN");
    const strictJson = JSON.parse(run(["lint", "--json"], dir).stdout);
    expect(strictJson.ok).toBe(false);
    expect(strictJson.files[0].errors.some((e: { code: string }) => e.code === "E07")).toBe(true);

    const loose = run(["lint", "--allow-unfrozen"], dir);
    expect(loose.code).toBe(0);
    expect(loose.stdout).not.toContain("Ready for");
    const looseJson = JSON.parse(run(["lint", "--allow-unfrozen", "--json"], dir).stdout);
    expect(looseJson.ok).toBe(true);
    expect(looseJson.files[0].warnings.some((e: { code: string }) => e.code === "E07")).toBe(true);
  });

  test("[TBD] in EDGE_CASES reports E06 with the right line and downgrades with --allow-unfrozen", async () => {
    const tbdSpec = FROZEN_SPEC.replace(
      "- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.",
      "- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked. [TBD]",
    );
    const tbdLine = tbdSpec.split("\n").findIndex((l) => l.includes("[TBD]")) + 1;
    const dir = await tmp();
    await writeSpec(dir, "sugo.specs/tbd.sugo.md", tbdSpec);

    const strict = run(["lint"], dir);
    expect(strict.code).toBe(1);
    expect(strict.stdout).toContain(`E06 UNRESOLVED_TBD line ${tbdLine}:`);

    const strictJson = JSON.parse(run(["lint", "--json"], dir).stdout);
    expect(strictJson.files[0].errors.find((e: { code: string }) => e.code === "E06").line).toBe(tbdLine);
    expect(strictJson.files[0].tbdCount).toBe(1);

    const loose = run(["lint", "--allow-unfrozen"], dir);
    expect(loose.code).toBe(0);
  });

  test("reports E01 through E05", () => {
    const noFrontmatter = FROZEN_SPEC.split("\n").slice(5).join("\n");
    expect(errorCodes(noFrontmatter)).toContain("E01");

    const badStatus = FROZEN_SPEC.replace("status: FROZEN", "status: WIP");
    const badStatusCodes = errorCodes(badStatus);
    expect(badStatusCodes).toContain("E02");
    expect(badStatusCodes).not.toContain("E07");

    const noInvariants = FROZEN_SPEC.split("\n")
      .filter((l) => l !== "## INVARIANTS" && l !== "- NEVER allow Collaboratore to change state." && l !== "- NEVER modify a Completed job.")
      .join("\n");
    const missingSection = lintText(noInvariants, "test.sugo.md", false);
    expect(missingSection.errors.some((e) => e.code === "E03" && e.message.includes("INVARIANTS"))).toBe(true);

    const noOutOfScope = FROZEN_SPEC.replace("- OUT_OF_SCOPE: Fatturazione fiscale e invio PEC.\n", "");
    expect(errorCodes(noOutOfScope)).toContain("E04");

    const noActors = FROZEN_SPEC.replace("- Actors: Titolare, Collaboratore\n", "");
    expect(errorCodes(noActors)).toContain("E05");
  });

  test("reports E08 and E09", () => {
    const badRule = FROZEN_SPEC.replace("## INVARIANTS", "- IF x THEN y\n## INVARIANTS");
    expect(errorCodes(badRule)).toContain("E08");

    const badInvariant = FROZEN_SPEC.replace("- NEVER modify a Completed job.", "- Collaboratore cannot close");
    expect(errorCodes(badInvariant)).toContain("E09");
  });

  test("--json emits pure JSON on failure", async () => {
    const dir = await tmp();
    const tbdSpec = FROZEN_SPEC.replace(
      "- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.",
      "- WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked. [TBD]",
    );
    await writeSpec(dir, "sugo.specs/tbd.sugo.md", tbdSpec);
    const r = run(["lint", "--json"], dir);
    expect(r.code).toBe(1);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.files[0].errors[0].code).toBe("E06");
    expect(r.stdout).not.toContain("🍅");
    expect(r.stdout).not.toContain("✔");
  });

  test("directory mode walks nested specs and handles zero specs", async () => {
    const dir = await tmp();
    await writeSpec(dir, "sugo.specs/a-good.sugo.md", FROZEN_SPEC);
    await writeSpec(
      dir,
      "sugo.specs/sub/b-bad.sugo.md",
      FROZEN_SPEC.replace("status: FROZEN", "status: GRILLING"),
    );
    const r = run(["lint"], dir);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain("a-good.sugo.md");
    expect(r.stdout).toContain("b-bad.sugo.md");
    expect(r.stdout).toContain("1 of 2 spec(s) failed");

    const empty = await tmp();
    await mkdir(join(empty, "sugo.specs"), { recursive: true });
    const emptyRun = run(["lint"], empty);
    expect(emptyRun.code).toBe(0);
    expect(emptyRun.stdout).toContain("ℹ [SUGO] no .sugo.md files found in sugo.specs");
    const emptyJson = run(["lint", "--json"], empty);
    expect(emptyJson.code).toBe(0);
    expect(JSON.parse(emptyJson.stdout).files).toEqual([]);
  });
});

describe("compile", () => {
  test("compiles a FROZEN spec to the expected IR", async () => {
    const dir = await tmp();
    await writeSpec(dir, "sugo.specs/chiusura-commessa.sugo.md", FROZEN_SPEC);
    const r = run(["compile", "sugo.specs/chiusura-commessa.sugo.md"], dir);
    expect(r.code).toBe(0);
    expect(r.stderr.startsWith("🍝 [SUGO · BUILD]")).toBe(true);

    const expected = {
      version: "0.1.0",
      source: "sugo.specs/chiusura-commessa.sugo.md",
      meta: { id: "COMM-04", title: "Chiusura Commessa", status: "FROZEN" },
      context: {
        goal: "Permettere al Titolare di chiudere una commessa completata consolidando i dati.",
        outOfScope: "Fatturazione fiscale e invio PEC.",
      },
      actors: ["Titolare", "Collaboratore"],
      states: ["Draft", "InProgress", "InReview", "Completed"],
      rules: [
        {
          raw: "WHEN Collaboratore registra una voce IF state is Draft or InProgress THEN incrementa voci registrate AND ALWAYS salva autore e timestamp.",
          when: "Collaboratore registra una voce",
          if: "state is Draft or InProgress",
          then: "incrementa voci registrate",
          else: null,
          always: "salva autore e timestamp.",
        },
        {
          raw: "WHEN Titolare chiude la commessa IF state is InProgress and client confirmed and entries > 0 THEN set state to Completed ELSE reject with missing requirement reason.",
          when: "Titolare chiude la commessa",
          if: "state is InProgress and client confirmed and entries > 0",
          then: "set state to Completed",
          else: "reject with missing requirement reason.",
          always: null,
        },
      ],
      invariants: [
        { type: "NEVER", statement: "allow Collaboratore to change state." },
        { type: "NEVER", statement: "modify a Completed job." },
      ],
      edgeCases: [
        {
          raw: "WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.",
          when: "Collaboratore registra una voce",
          if: "state is InReview",
          then: "reject as locked.",
          else: null,
          always: null,
        },
        {
          raw: "WHEN Titolare riapre una commessa IF state is Completed and closed less than 24h ago THEN set state to InReview.",
          when: "Titolare riapre una commessa",
          if: "state is Completed and closed less than 24h ago",
          then: "set state to InReview.",
          else: null,
          always: null,
        },
      ],
    };

    expect(JSON.parse(r.stdout)).toEqual(expected);
  });

  test("refuses a GRILLING spec with empty stdout", async () => {
    const dir = await tmp();
    await writeSpec(
      dir,
      "spec.sugo.md",
      FROZEN_SPEC.replace("status: FROZEN", "status: GRILLING"),
    );
    const r = run(["compile", "spec.sugo.md"], dir);
    expect(r.code).toBe(1);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain("run sugo-grill");
  });
});

describe("init", () => {
  test("bootstraps an empty directory and is idempotent", async () => {
    const dir = await tmp();
    const first = run(["init"], dir);
    expect(first.code).toBe(0);
    expect(await exists(join(dir, "sugo.specs", ".gitkeep"))).toBe(true);

    for (const name of ["sugo-init", "sugo-grill", "sugo-build"]) {
      const expected = await readFile(join(REPO_ROOT, "skills", name, "SKILL.md"));
      const actual = await readFile(join(dir, ".agents", "skills", name, "SKILL.md"));
      expect(actual.equals(expected)).toBe(true);
    }

    const agentsPath = join(dir, "AGENTS.md");
    const firstAgents = await readFile(agentsPath);
    const text = firstAgents.toString("utf8");
    expect(text).toContain("<!-- sugo:start -->");
    expect(text).toContain("<!-- sugo:end -->");

    const second = run(["init"], dir);
    expect(second.code).toBe(0);
    const secondAgents = await readFile(agentsPath);
    expect(secondAgents.equals(firstAgents)).toBe(true);
  });

  test("updates an existing block and preserves surrounding text", async () => {
    const dir = await tmp();
    await writeFile(
      join(dir, "CLAUDE.md"),
      "before\n<!-- sugo:start -->\nold\n<!-- sugo:end -->\nafter\n",
    );
    const r = run(["init"], dir);
    expect(r.code).toBe(0);
    const text = await readFile(join(dir, "CLAUDE.md"), "utf8");
    expect(text.startsWith("before\n")).toBe(true);
    expect(text.endsWith("after\n")).toBe(true);
    expect(text).toContain("<!-- sugo:start -->");
    expect(text).toContain("<!-- sugo:end -->");
    expect(text).toContain("Spec-Driven Workflow (Sugo)");
    expect(text).not.toContain("\nold\n");
    expect(await exists(join(dir, "AGENTS.md"))).toBe(false);
  });

  test("updates every existing instruction file without creating AGENTS.md", async () => {
    const dir = await tmp();
    await writeFile(join(dir, "CLAUDE.md"), "claude\n");
    await writeFile(join(dir, "AGENT.md"), "agent\n");
    const r = run(["init"], dir);
    expect(r.code).toBe(0);
    expect(await exists(join(dir, "AGENTS.md"))).toBe(false);
    expect(await readFile(join(dir, "CLAUDE.md"), "utf8")).toContain("<!-- sugo:start -->");
    expect(await readFile(join(dir, "AGENT.md"), "utf8")).toContain("<!-- sugo:end -->");
  });
});

describe("cli", () => {
  test("--help and no args print the banner without ANSI when NO_COLOR is set", async () => {
    const dir = await tmp();
    for (const args of [["--help"], []]) {
      const r = run(args, dir, { NO_COLOR: "1" });
      expect(r.code).toBe(0);
      expect(r.stdout).toContain("Just the sauce, no fluff.");
      expect(r.stdout).not.toContain("\x1b[");
    }
  });

  test("usage and I/O errors exit with code 2", async () => {
    const dir = await tmp();
    const cases = [
      ["bogus"],
      ["compile"],
      ["lint", "a", "b"],
      ["lint", "missing.sugo.md"],
      ["compile", "missing.sugo.md"],
    ];
    for (const args of cases) {
      const r = run(args, dir);
      expect(r.code).toBe(2);
    }
  });
});
