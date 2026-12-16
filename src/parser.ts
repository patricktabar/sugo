import { ERROR_NAMES } from "./linter";

export const IR_VERSION = "0.1.0";
export const REQUIRED_SECTIONS = ["CONTEXT", "ACTORS & STATES", "RULES", "INVARIANTS", "EDGE_CASES"] as const;
export const SPEC_STATUSES = ["DRAFT", "GRILLING", "FROZEN"] as const;

export interface Diagnostic {
  code: string;
  name: string;
  line: number | null;
  message: string;
}

export interface ParsedRule {
  raw: string;
  when: string | null;
  if: string | null;
  then: string | null;
  else: string | null;
  always: string | null;
}

export interface ParsedInvariant {
  type: "NEVER" | "ALWAYS" | null;
  statement: string;
}

export interface ParsedSpec {
  path: string;
  frontmatter: Record<string, string> | null;
  frontmatterError: boolean;
  sections: Record<string, string[]>;
  sectionItemLines: Record<string, number[]>;
  unknownHeadings: string[];
  goal: string | null;
  outOfScope: string | null;
  actors: string[] | null;
  states: string[];
  rules: ParsedRule[];
  invariants: ParsedInvariant[];
  edgeCases: ParsedRule[];
  diagnostics: Diagnostic[];
  tbdLines: number[];
}

interface Item {
  text: string;
  line: number;
}

interface FrontmatterResult {
  frontmatter: Record<string, string> | null;
  frontmatterError: boolean;
  bodyStart: number;
}

function diagnostic(code: string, line: number | null, message: string): Diagnostic {
  return { code, name: ERROR_NAMES[code] ?? code, line, message };
}

function parseFrontmatter(lines: string[]): FrontmatterResult {
  if (lines.length === 0 || lines[0].trim() !== "---") {
    return { frontmatter: null, frontmatterError: true, bodyStart: 0 };
  }
  let closing = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      closing = i;
      break;
    }
  }
  if (closing === -1) {
    return { frontmatter: null, frontmatterError: true, bodyStart: 0 };
  }
  const data: Record<string, string> = {};
  for (let i = 1; i < closing; i++) {
    const line = lines[i];
    const colon = line.indexOf(":");
    if (colon === -1) {
      return { frontmatter: null, frontmatterError: true, bodyStart: closing + 1 };
    }
    const key = line.slice(0, colon).trim();
    if (key === "") {
      return { frontmatter: null, frontmatterError: true, bodyStart: closing + 1 };
    }
    let value = line.slice(colon + 1);
    value = value.replace(/\s+#.*$/, "").trim();
    if (value.length >= 2) {
      const first = value[0];
      const last = value[value.length - 1];
      if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
        value = value.slice(1, -1);
      }
    }
    data[key] = value;
  }
  return { frontmatter: data, frontmatterError: false, bodyStart: closing + 1 };
}

export function parseRule(raw: string): ParsedRule {
  const result: ParsedRule = { raw, when: null, if: null, then: null, else: null, always: null };
  const re = /(^|\s)(WHEN|IF|THEN|ELSE|AND ALWAYS)(?=\s|$)/g;
  const matches: { keyword: string; matchStart: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    matches.push({
      keyword: m[2],
      matchStart: m.index,
      end: m.index + m[0].length,
    });
  }
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const segEnd = i + 1 < matches.length ? matches[i + 1].matchStart : raw.length;
    const value = raw.slice(cur.end, segEnd).trim();
    const key =
      cur.keyword === "AND ALWAYS"
        ? "always"
        : (cur.keyword.toLowerCase() as "when" | "if" | "then" | "else");
    const existing = result[key];
    if (existing === null) {
      result[key] = value;
    } else if (value !== "") {
      result[key] = existing === "" ? value : `${existing} ${value}`;
    }
  }
  return result;
}

export function parseSpec(text: string, path: string): ParsedSpec {
  const lines = text.replace(/\r\n/g, "\n").split("\n");

  const tbdLines: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("[TBD]")) tbdLines.push(i + 1);
  }

  const fm = parseFrontmatter(lines);
  const diagnostics: Diagnostic[] = [];
  if (fm.frontmatterError) {
    diagnostics.push(diagnostic("E01", 1, "frontmatter is missing or malformed"));
  }

  const sectionItems: Record<string, Item[]> = {};
  const headingLines: Record<string, number> = {};
  const unknownHeadings: string[] = [];
  let current: string | null = null;
  let currentItem: Item | null = null;

  for (let i = fm.bodyStart; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const trimmedEnd = raw.replace(/\s+$/, "");
    const heading = /^## (.+)$/.exec(trimmedEnd);
    if (heading) {
      const name = heading[1];
      if ((REQUIRED_SECTIONS as readonly string[]).includes(name)) {
        current = name;
        if (!sectionItems[name]) sectionItems[name] = [];
        if (headingLines[name] === undefined) headingLines[name] = lineNo;
      } else {
        current = null;
        unknownHeadings.push(name);
      }
      currentItem = null;
      continue;
    }
    if (raw.startsWith("## ")) {
      current = null;
      currentItem = null;
      continue;
    }
    if (current === null) continue;
    const itemMatch = /^-\s+(.*)$/.exec(raw);
    if (itemMatch) {
      currentItem = { text: itemMatch[1].trim(), line: lineNo };
      sectionItems[current].push(currentItem);
      continue;
    }
    if (raw.trim() === "") continue;
    if (currentItem) {
      const extra = raw.trim();
      currentItem.text = currentItem.text === "" ? extra : `${currentItem.text} ${extra}`;
    }
  }

  const sections: Record<string, string[]> = {};
  const sectionItemLines: Record<string, number[]> = {};
  for (const name of Object.keys(sectionItems)) {
    sections[name] = sectionItems[name].map((it) => it.text);
    sectionItemLines[name] = sectionItems[name].map((it) => it.line);
  }

  const contextItems = sectionItems["CONTEXT"] ?? [];
  const goalItem = contextItems.find((it) => /^GOAL:/.test(it.text));
  const goal = goalItem ? goalItem.text.replace(/^GOAL:\s*/, "") : null;
  const outItem = contextItems.find((it) => /^OUT_OF_SCOPE:/.test(it.text));
  const outOfScope = outItem ? outItem.text.replace(/^OUT_OF_SCOPE:\s*/, "") : null;
  const contextLine = headingLines["CONTEXT"] ?? null;
  if (goal === null) {
    diagnostics.push(diagnostic("E04", contextLine, "missing GOAL: in CONTEXT"));
  }
  if (outOfScope === null) {
    diagnostics.push(diagnostic("E04", contextLine, "missing OUT_OF_SCOPE: in CONTEXT"));
  }

  const actorItems = sectionItems["ACTORS & STATES"] ?? [];
  const actorsItem = actorItems.find((it) => /^Actors:/.test(it.text));
  let actors: string[] | null = null;
  if (actorsItem) {
    actors = actorsItem.text
      .replace(/^Actors:\s*/, "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  const actorsLine = headingLines["ACTORS & STATES"] ?? null;
  if (actors === null) {
    diagnostics.push(diagnostic("E05", actorsLine, "missing Actors: declaration in ACTORS & STATES"));
  } else if (actors.length === 0) {
    diagnostics.push(diagnostic("E05", actorsLine, "Actors: list is empty"));
  }

  const statesItem = actorItems.find((it) => /^States:/.test(it.text));
  const states = statesItem
    ? statesItem.text
        .replace(/^States:\s*/, "")
        .split("->")
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    : [];

  const rules: ParsedRule[] = [];
  for (const it of sectionItems["RULES"] ?? []) {
    const rule = parseRule(it.text);
    rules.push(rule);
    if (rule.when === null || rule.then === null) {
      diagnostics.push(diagnostic("E08", it.line, "malformed rule: missing WHEN or THEN"));
    }
  }

  const edgeCases: ParsedRule[] = [];
  for (const it of sectionItems["EDGE_CASES"] ?? []) {
    const rule = parseRule(it.text);
    edgeCases.push(rule);
    if (rule.when === null || rule.then === null) {
      diagnostics.push(diagnostic("E08", it.line, "malformed rule: missing WHEN or THEN"));
    }
  }

  const invariants: ParsedInvariant[] = [];
  for (const it of sectionItems["INVARIANTS"] ?? []) {
    const m = /^(NEVER|ALWAYS)\s+(.*)$/.exec(it.text);
    if (m) {
      invariants.push({ type: m[1] as "NEVER" | "ALWAYS", statement: m[2] });
    } else {
      invariants.push({ type: null, statement: it.text });
      diagnostics.push(diagnostic("E09", it.line, "malformed invariant: must start with NEVER or ALWAYS"));
    }
  }

  return {
    path,
    frontmatter: fm.frontmatter,
    frontmatterError: fm.frontmatterError,
    sections,
    sectionItemLines,
    unknownHeadings,
    goal,
    outOfScope,
    actors,
    states,
    rules,
    invariants,
    edgeCases,
    diagnostics,
    tbdLines,
  };
}

export function toIR(spec: ParsedSpec, source: string): object {
  const fm = spec.frontmatter;
  return {
    version: IR_VERSION,
    source: source.replace(/\\/g, "/"),
    meta: {
      id: fm?.id ?? null,
      title: fm?.title ?? null,
      status: fm?.status ?? null,
    },
    context: {
      goal: spec.goal,
      outOfScope: spec.outOfScope,
    },
    actors: spec.actors,
    states: spec.states,
    rules: spec.rules,
    invariants: spec.invariants,
    edgeCases: spec.edgeCases,
  };
}
