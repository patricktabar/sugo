# .sugo.md Format, Diagnostics and IR Schema

## 1. File and Path Conventions

- **Consumer directory:** `sugo.specs/` at the repository root.
- **File naming:** `<kebab-case-feature>.sugo.md` (e.g. `sugo.specs/chiusura-commessa.sugo.md`).
- **Encoding:** UTF-8, LF line endings (`\n`).

## 2. Document Structure .sugo.md

### 2.1 YAML Frontmatter (Mandatory)

It must open the file delimited by standard markers:

- id: unique identifier of the specification (non-empty string, e.g. COMM-04, AUTH-01).
- title: short title of the feature (non-empty string).
- status: one of DRAFT, GRILLING, FROZEN.

### 2.2 Structural Sections (## SECTION)

The 5 mandatory sections in the recommended order:

- **## CONTEXT**
  - Mandatory: `- GOAL: <objective description>`
  - Mandatory: `- OUT_OF_SCOPE: <what is explicitly excluded>`
- **## ACTORS & STATES**
  - Mandatory: `- Actors: <Actor1>, <Actor2>, ...`
  - Optional (if stateless): `- States: <State1> -> <State2> -> ...`
- **## RULES**
  - Bullet list (`- ...`) of formal behavioral rules.
  - Each rule must start with `WHEN <event/action>`, may have an `IF <condition>`, requires `THEN <effect>`, and can optionally include `ELSE <alternative>` and `AND ALWAYS <guaranteed effect>`.
- **## INVARIANTS**
  - Bullet list (`- ...`) of binding, non-negotiable properties introduced by the formal prefixes `NEVER` or `ALWAYS`.
- **## EDGE_CASES**
  - Bullet list (`- ...`) of resolved edge cases (`WHEN ... IF ... THEN ...`) or open points marked with the `[TBD]` tag.

## Diagnostic Codes

| Code | Identifier | Error Description / Condition |
| --- | --- | --- |
| **E01** | MISSING_FRONTMATTER | Missing or syntactically malformed YAML frontmatter. |
| **E02** | INVALID_STATUS | Missing status value or value outside the DRAFT \| GRILLING \| FROZEN domain. |
| **E03** | MISSING_SECTION | Missing one or more mandatory minimum sections (CONTEXT, ACTORS & STATES, RULES, INVARIANTS, EDGE_CASES). |
| **E04** | MISSING_CONTEXT_FIELDS | Missing the formal GOAL: or OUT_OF_SCOPE: fields inside the CONTEXT section. |
| **E05** | MISSING_ACTORS | Missing the Actors: list declaration in the ACTORS & STATES section. |
| **E06** | UNRESOLVED_TBD | Presence of one or more residual [TBD] tokens in the file (causes exit code 1). |
| **E07** | NOT_FROZEN | The field value does not conform (status !== "FROZEN"). Blocking by default; ignored when invoked with --allow-unfrozen. |

- E08 MALFORMED_RULE — A RULES or EDGE_CASES rule does not start with WHEN or is missing THEN.
- E09 MALFORMED_INVARIANT — An INVARIANTS item does not start with NEVER or ALWAYS.

With the `--allow-unfrozen` flag, E06 and E07 are downgraded to warnings (exit code 0); all other codes remain errors.

## JSON IR Schema

When the file passes `sugo lint` in `FROZEN` status, `sugo compile` serializes and outputs the deterministic intermediate representation (JSON IR) to stdout:

```json
{
  "version": "0.1.0",
  "source": "sugo.specs/chiusura-commessa.sugo.md",
  "meta": {
    "id": "COMM-04",
    "title": "Chiusura Commessa",
    "status": "FROZEN"
  },
  "context": {
    "goal": "Permettere al Titolare di chiudere una commessa completata consolidando i dati.",
    "outOfScope": "Fatturazione fiscale e invio PEC."
  },
  "actors": ["Titolare", "Collaboratore"],
  "states": ["Draft", "InProgress", "InReview", "Completed"],
  "rules": [
    {
      "raw": "WHEN Collaboratore registra una voce IF state is Draft or InProgress THEN incrementa voci registrate AND ALWAYS salva autore e timestamp.",
      "when": "Collaboratore registra una voce",
      "if": "state is Draft or InProgress",
      "then": "incrementa voci registrate",
      "else": null,
      "always": "salva autore e timestamp."
    },
    {
      "raw": "WHEN Titolare chiude la commessa IF state is InProgress and client confirmed and entries > 0 THEN set state to Completed ELSE reject with missing requirement reason.",
      "when": "Titolare chiude la commessa",
      "if": "state is InProgress and client confirmed and entries > 0",
      "then": "set state to Completed",
      "else": "reject with missing requirement reason.",
      "always": null
    }
  ],
  "invariants": [
    {
      "type": "NEVER",
      "statement": "allow Collaboratore to change state."
    },
    {
      "type": "NEVER",
      "statement": "modify a Completed job."
    }
  ],
  "edgeCases": [
    {
      "raw": "WHEN Collaboratore registra una voce IF state is InReview THEN reject as locked.",
      "when": "Collaboratore registra una voce",
      "if": "state is InReview",
      "then": "reject as locked.",
      "else": null,
      "always": null
    },
    {
      "raw": "WHEN Titolare riapre una commessa IF state is Completed and closed less than 24h ago THEN set state to InReview.",
      "when": "Titolare riapre una commessa",
      "if": "state is Completed and closed less than 24h ago",
      "then": "set state to InReview.",
      "else": null,
      "always": null
    }
  ]
}
```
