# Guida Pratica al Flusso Quotidiano

## Fase 1: Dal Prompt alla Specifica (🍅 GRILLING)

Non devi scrivere file .sugo.md a mano partendo da zero. Apri la chat del tuo agente di coding e descrivi la feature in linguaggio naturale: *"Voglio aggiungere la chiusura commessa: il titolare la chiude solo se confermata dal cliente e con almeno una voce registrata. Il collaboratore non può chiuderla."*

L'agente (guidato dal gate in AGENT.md e dalla skill sugo-grill):

- Crea sugo.specs/chiusura-commessa.sugo.md con status: 🍅 GRILLING.
- Stampa l'intero contenuto del file direttamente nella risposta in chat.
- Evidenzia i casi non specificati con [TBD] nella sezione ## EDGE_CASES e ti pone **al massimo 3 domande secche**.

## Fase 2: Chiarimento e Sigillatura (🍅 GRILLING -> 🥫 FROZEN)

Rispondi alle domande in chat con frasi brevi e dirette. L'agente aggiorna sugo.specs/chiusura-commessa.sugo.md, rimuove i [TBD], imposta status: 🥫 FROZEN, lancia sugo lint e ti mostra il file congelato.

## Fase 3: Implementazione Guidata dal Contratto (🍝 BUILD / sugo-build)

Una volta che il file è 🥫 FROZEN, chiedi all'agente di implementare (o invoca /sugo-build):

- L'agente esegue sugo lint sugo.specs/chiusura-commessa.sugo.md e sugo compile sugo.specs/chiusura-commessa.sugo.md.
- Genera codice di produzione e unit test in src/ rispettando ogni RULE, INVARIANT ed EDGE_CASE, senza implementare nulla che sia elencato in OUT_OF_SCOPE.

## Fase 4: Modificare una Feature Esistente

Quando devi cambiare il comportamento di una feature già implementata:

- Chiedi in chat di aggiornare la spec (es. /sugo-grill aggiorna chiusura-commessa: ...).
- L'agente riporta status: 🍅 GRILLING, aggiorna il .sugo.md, chiarisce eventuali nuovi [TBD], la riporta a 🥫 FROZEN e infine aggiorna codice e test in src/.
