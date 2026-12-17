# Grilling by Example: from a Rough Prompt to a FROZEN Spec

This page shows what `sugo-grill` looks like in practice: you describe a feature in plain words, the agent turns it into a draft spec, marks what you left open with `[TBD]`, and asks at most 3 questions. You answer, the agent removes the `[TBD]` markers, and the spec becomes 🥫 FROZEN.

The wording of the agent's chat replies varies between agents; what does not vary is the structure mandated by the skill: the `🍅 [SUGO · GRILLING]` or `🥫 [SUGO · FROZEN]` prefix, the full `.sugo.md` printed in chat, and no more than 3 questions per turn. The `sugo lint` output is the real CLI output for the spec shown.

## Turn 1: your prompt

> I want users who forgot their password to be able to set a new one. They type their email, get a link, and set a new password on that page. The link must work only once.

## Turn 1: the agent's reply (🍅 GRILLING)

The agent writes `sugo.specs/password-reset.sugo.md` with `status: GRILLING`, checks it with `sugo lint sugo.specs/password-reset.sugo.md --allow-unfrozen` (the flag turns `[TBD]` and not-FROZEN into warnings while you are still grilling), and replies:

```
🍅 [SUGO · GRILLING]

Draft saved to sugo.specs/password-reset.sugo.md.

---
id: AUTH-01
title: Password Reset
status: GRILLING
---
## CONTEXT
- GOAL: Let a user who forgot their password set a new one through a single-use emailed link.
- OUT_OF_SCOPE: Email delivery provider configuration and passwordless login.

## ACTORS & STATES
- Actors: Anonymous visitor, Registered user
- States: Unused -> Used

## RULES
- WHEN Anonymous visitor requests a password reset IF email matches a Registered user THEN create a single-use token AND ALWAYS send the reset link to the account email.
- WHEN Anonymous visitor submits the reset form IF token is valid and unused THEN update the password AND ALWAYS mark the token as used.
- WHEN Anonymous visitor submits the reset form IF token is invalid or used THEN reject as invalid token.

## INVARIANTS
- ALWAYS store the token as a hash.
- NEVER accept a token more than once.

## EDGE_CASES
- WHEN Anonymous visitor requests a password reset IF email matches no Registered user THEN respond [TBD]
- WHEN Anonymous visitor submits the reset form IF token is expired THEN [TBD]
- WHEN a password is reset IF the user has active sessions THEN [TBD]
```

```
$ sugo lint sugo.specs/password-reset.sugo.md --allow-unfrozen
✔ [SPEC] password-reset.sugo.md
   status: 🍅 GRILLING
   tbd: 3 remaining
   invariants: 2 verified
```

Your prompt did not say what happens in three cases, so each one is listed in `## EDGE_CASES` with a `[TBD]`:

1. Someone requests a reset for an email that has no account. Should the response reveal that the email is unknown, or stay identical to a successful request?
2. How long is a reset link valid for?
3. After a password is reset, should the user's existing sessions stay logged in?

## Turn 2: your answers

> 1. Same response either way, and send nothing if the email is unknown.
> 2. 30 minutes.
> 3. Log them out everywhere.

## Turn 2: the agent's reply (🥫 FROZEN)

The agent rewrites the three `[TBD]` lines as resolved rules, sets `status: FROZEN`, runs `sugo lint` without flags, and replies:

```
🥫 [SUGO · FROZEN]

---
id: AUTH-01
title: Password Reset
status: FROZEN
---
## CONTEXT
- GOAL: Let a user who forgot their password set a new one through a single-use emailed link.
- OUT_OF_SCOPE: Email delivery provider configuration and passwordless login.

## ACTORS & STATES
- Actors: Anonymous visitor, Registered user
- States: Unused -> Used

## RULES
- WHEN Anonymous visitor requests a password reset IF email matches a Registered user THEN create a single-use token AND ALWAYS send the reset link to the account email.
- WHEN Anonymous visitor submits the reset form IF token is valid and unused THEN update the password AND ALWAYS mark the token as used.
- WHEN Anonymous visitor submits the reset form IF token is invalid or used THEN reject as invalid token.

## INVARIANTS
- ALWAYS store the token as a hash.
- NEVER accept a token more than once.

## EDGE_CASES
- WHEN Anonymous visitor requests a password reset IF email matches no Registered user THEN respond with the same success message as a matched email AND ALWAYS send no email.
- WHEN Anonymous visitor submits the reset form IF token is older than 30 minutes THEN reject as invalid token.
- WHEN a password is reset IF the user has active sessions THEN revoke every active session.
```

```
$ sugo lint sugo.specs/password-reset.sugo.md
✔ [SPEC] password-reset.sugo.md
   status: 🥫 FROZEN
   tbd: 0 remaining
   invariants: 2 verified
✨ Ready for 🍝 BUILD
```

## What to expect, in short

- Every answer you give becomes a rule in the spec, not a note in a chat: "30 minutes" turned into `IF token is older than 30 minutes THEN reject as invalid token.`
- If an answer opens a new ambiguity, the agent adds a new `[TBD]` and asks again; the status stays GRILLING until zero `[TBD]` remain.
- `sugo lint` fails (E06 `UNRESOLVED_TBD`, E07 `NOT_FROZEN`) on any spec that still has a `[TBD]`, so a half-grilled spec cannot reach the build step.

Next: [Practical daily workflow guide](workflow.md), Phase 3 describes how the FROZEN spec is compiled and implemented.
