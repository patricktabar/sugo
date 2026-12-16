import {
  parseSpec,
  REQUIRED_SECTIONS,
  SPEC_STATUSES,
  type Diagnostic,
} from "./parser";

export const ERROR_NAMES: Record<string, string> = {
  E01: "MISSING_FRONTMATTER",
  E02: "INVALID_STATUS",
  E03: "MISSING_SECTION",
  E04: "MISSING_CONTEXT_FIELDS",
  E05: "MISSING_ACTORS",
  E06: "UNRESOLVED_TBD",
  E07: "NOT_FROZEN",
  E08: "MALFORMED_RULE",
  E09: "MALFORMED_INVARIANT",
};

export interface FileReport {
  path: string;
  id: string | null;
  title: string | null;
  status: string | null;
  tbdCount: number;
  invariantCount: number;
  ok: boolean;
  errors: Diagnostic[];
  warnings: Diagnostic[];
}

export interface LintResult {
  ok: boolean;
  allowUnfrozen: boolean;
  files: FileReport[];
}

export function lintText(text: string, path: string, allowUnfrozen: boolean): FileReport {
  const spec = parseSpec(text, path);
  const errors: Diagnostic[] = [];
  const warnings: Diagnostic[] = [];

  const make = (code: string, line: number | null, message: string): Diagnostic => ({
    code,
    name: ERROR_NAMES[code],
    line,
    message,
  });

  const status = spec.frontmatter?.status ?? null;
  const statusValid = status !== null && (SPEC_STATUSES as readonly string[]).includes(status);

  // E01 first, then E02/E03, then the remaining parser diagnostics.
  for (const d of spec.diagnostics) {
    if (d.code === "E01") errors.push(d);
  }

  if (!statusValid) {
    const message =
      status === null
        ? "status is missing"
        : `status is "${status}", expected DRAFT | GRILLING | FROZEN`;
    errors.push(make("E02", null, message));
  }

  for (const section of REQUIRED_SECTIONS) {
    if (!(section in spec.sections)) {
      errors.push(make("E03", null, `missing section "${section}"`));
    }
  }

  for (const d of spec.diagnostics) {
    if (d.code !== "E01") errors.push(d);
  }

  const tbdDiagnostics = spec.tbdLines.map((line) =>
    make("E06", line, `unresolved [TBD] marker at line ${line}`),
  );

  const notFrozen: Diagnostic[] = [];
  if (statusValid && status !== "FROZEN") {
    notFrozen.push(make("E07", null, `status is ${status}, expected FROZEN`));
  }

  if (allowUnfrozen) {
    warnings.push(...tbdDiagnostics, ...notFrozen);
  } else {
    errors.push(...tbdDiagnostics, ...notFrozen);
  }

  return {
    path,
    id: spec.frontmatter?.id ?? null,
    title: spec.frontmatter?.title ?? null,
    status,
    tbdCount: spec.tbdLines.length,
    invariantCount: spec.invariants.length,
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

export function isFrozenStrict(report: FileReport): boolean {
  return report.status === "FROZEN" && report.tbdCount === 0 && report.errors.length === 0;
}
