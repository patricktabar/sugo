# Domande Frequenti

## Devo creare una spec anche per un piccolo fix CSS o refactoring?

No. Il blocco in AGENT.md attiva Sugo solo per nuove feature o modifiche comportamentali alla logica applicativa in src/.

## Posso scrivere le descrizioni in italiano e usare le keyword in inglese?

Sì, è il modo consigliato: le keyword strutturali (WHEN, IF, THEN, ELSE, NEVER, ALWAYS, GOAL, OUT_OF_SCOPE, [TBD]) restano in inglese MAIUSCOLO per il parser deterministico, mentre il dominio applicativo può essere in italiano o inglese.

## Dove vengono salvate le specifiche?

Sempre nella cartella sugo.specs/ alla root del progetto, così da non interferire mai con cartelle specs/ usate da test runner o generatori OpenAPI.
