# .sugo.md Keyword Guide

A `.sugo.md` file uses Controlled Natural Language (CNL): sentences readable in your language (Italian or English) anchored to a few structural keywords in **UPPERCASE** English.

| Keyword | Where it is used | Purpose |
| --- | --- | --- |
| GOAL | ## CONTEXT | The single, measurable objective of the feature. |
| OUT_OF_SCOPE | ## CONTEXT | What the agent MUST NOT design or implement. |
| WHEN | ## RULES / ## EDGE_CASES | The event or action that triggers the rule. |
| IF | ## RULES / ## EDGE_CASES | The preconditions that must be true. |
| THEN | ## RULES / ## EDGE_CASES | The expected effect when IF is satisfied. |
| ELSE | ## RULES / ## EDGE_CASES | The alternative behavior or rejection error. |
| AND ALWAYS | ## RULES / ## EDGE_CASES | Guaranteed side effect every time the rule fires (e.g. audit log, timestamp). |
| AND, OR, NOT | ## RULES / ## EDGE_CASES | Logical connectives inside a condition or effect; they do not alter the rule structure. |
| NEVER | ## INVARIANTS | Absolute prohibition valid in every system state. |
| ALWAYS | ## RULES / ## INVARIANTS | Side effect or property always guaranteed (e.g. audit log, timestamp). |
| [TBD] | ## EDGE_CASES | Blocking placeholder for an open question; prevents moving to FROZEN. |
