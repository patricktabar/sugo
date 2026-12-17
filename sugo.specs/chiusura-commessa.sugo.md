---
id: COMM-04
title: Chiusura Commessa
status: GRILLING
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
- WHEN Titolare chiude la commessa IF state is not InProgress THEN reject as invalid state. [TBD]
- WHEN Titolare chiude la commessa IF client is not confirmed THEN reject as missing client confirmation. [TBD]
- WHEN Titolare chiude la commessa IF entries is 0 THEN reject as missing entries.
- WHEN Titolare tenta di modificare una commessa Completed IF state is Completed THEN reject as immutable. [TBD]
