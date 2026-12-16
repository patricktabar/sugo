# Guida alle Keyword .sugo.md

Un file .sugo.md usa Controlled Natural Language (CNL): frasi leggibili nella tua lingua (italiano o inglese) ancorate a poche keyword strutturali in inglese **MAIUSCOLO**.

| Keyword | Dove si usa | Scopo |
| --- | --- | --- |
| GOAL | ## CONTEXT | L'obiettivo unico e misurabile della feature. |
| OUT_OF_SCOPE | ## CONTEXT | Cosa l'agente NON deve progettare né implementare. |
| WHEN | ## RULES / ## EDGE_CASES | L'evento o l'azione che avvia la regola. |
| IF | ## RULES / ## EDGE_CASES | Le precondizioni che devono essere vere. |
| THEN | ## RULES / ## EDGE_CASES | L'effetto atteso quando IF è soddisfatto. |
| ELSE | ## RULES / ## EDGE_CASES | Il comportamento alternativo o errore di rifiuto. |
| AND ALWAYS | ## RULES / ## EDGE_CASES | Effetto collaterale garantito ogni volta che la regola scatta (es. audit log, timestamp). |
| AND, OR, NOT | ## RULES / ## EDGE_CASES | Connettivi logici dentro una condizione o un effetto; non alterano la struttura della regola. |
| NEVER | ## INVARIANTS | Divieto assoluto valido in ogni stato del sistema. |
| ALWAYS | ## RULES / ## INVARIANTS | Effetto collaterale o proprietà garantita sempre (es. audit log, timestamp). |
| [TBD] | ## EDGE_CASES | Segnaposto bloccante per un dubbio ancora aperto; impedisce il passaggio a FROZEN. |
