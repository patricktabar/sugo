export const START_MARKER = "<!-- sugo:start -->";
export const END_MARKER = "<!-- sugo:end -->";
export const INSTRUCTION_FILES = ["AGENTS.md", "AGENT.md", "CLAUDE.md"] as const;
export const SKILL_NAMES = ["sugo-init", "sugo-grill", "sugo-build"] as const;

export const GOVERNANCE_BLOCK = [
  "## Spec-Driven Workflow (Sugo)",
  "",
  "- Before creating or modifying production code in `src/` for any new feature or behavioral change:",
  "",
  "1. Check if a corresponding specification exists in `sugo.specs/<feature>.sugo.md` with `status: FROZEN`.",
  "",
  "2. If the specification does not exist, is in `DRAFT` or `GRILLING`, or contains any `[TBD]` markers, **do not write code in `src/`**. Activate the `sugo-grill` skill first, write/update the `.sugo.md` file, print its full content in chat, and ask concise clarifying questions until all `[TBD]` items are resolved and the spec is `FROZEN`.",
  "",
  "3. Before implementing, run `sugo lint` and `sugo compile <file>` (or invoke `sugo-build`) to verify the specification passes all checks.",
].join("\n");

export const SKILLS_DIR: URL = new URL("../skills/", import.meta.url);

const WRAPPED_BLOCK = `${START_MARKER}\n${GOVERNANCE_BLOCK}\n${END_MARKER}`;

export function injectGovernance(content: string): string {
  const start = content.indexOf(START_MARKER);
  const end = content.indexOf(END_MARKER);

  if (start !== -1 && end !== -1) {
    if (end < start) throw new Error("unbalanced sugo markers");
    const before = content.slice(0, start + START_MARKER.length);
    const after = content.slice(end);
    return `${before}\n${GOVERNANCE_BLOCK}\n${after}`;
  }

  if (start !== -1 || end !== -1) {
    throw new Error("unbalanced sugo markers");
  }

  const prefix = content.length > 0 && !content.endsWith("\n") ? `${content}\n` : content;
  return `${prefix}${WRAPPED_BLOCK}\n`;
}
