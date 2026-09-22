---
description: Reorganizeaza un todo.md intr-un index + fisiere de task separate
argument-hint: [continutul to-do-ului sau lipeste dupa comanda]
---

Vei primi conținutul unui to-do (text liber, listă, markdown) ca argument.
Sarcina ta este să reorganizezi acel to-do într-o structură pe mai multe fișiere.

## Input de procesat

$ARGUMENTS

Dacă secțiunea de mai sus e goală, cere utilizatorului să lipească
conținutul to-do-ului înainte de a continua.

## Pași de execuție

1. Creează un folder `tasks/` (dacă nu există deja).

2. Pentru fiecare task sau categorie majoră identificată în input,
   generează un fișier separat:
   `tasks/task-<nume-scurt-descriptiv-kebab-case>.md`

   Fiecare fișier de task trebuie să conțină:
   - `# Titlu task`
   - `**Status:** Not started | In progress | Done`
   - `## Descriere` — context și detalii preluate din to-do-ul original
   - `## Pași`
     - checkbox-uri `- [ ]` / `- [x]` pentru fiecare subtask
   - `## Note` (opțional — blocaje, dependențe, observații)

3. Rescrie fișierul `todo.md` din rădăcina proiectului ca INDEX:
   - Grupează task-urile pe secțiuni logice (## Backend, ## Design, ## Bugs, etc.)
     dacă are sens din conținutul original; altfel o singură listă.
   - Fiecare linie = un link relativ către fișierul individual:
     `- [ ] [Nume task](tasks/task-nume-task.md)`
   - Bifează cu `[x]` orice task care era deja marcat ca finalizat
     în conținutul original.
   - NU pune detalii complete în todo.md — doar titlu, link, status bifat.

4. Reguli de sincronizare (valabile și pentru rulări viitoare ale acestei comenzi):
   - Status-ul din fișierul individual de task e sursa de adevăr.
   - Dacă un task e `Done` în fișierul lui din `tasks/`, checkbox-ul
     corespunzător din `todo.md` trebuie să fie `[x]`.
   - Dacă rulezi comanda pe un `tasks/` deja existent, actualizează
     fișierele existente în loc să le duplici (verifică după nume/slug).

5. Nu pierde nicio informație din to-do-ul original — doar reorganizeaz-o.

6. La final, afișează un rezumat scurt: câte fișiere de task ai creat/actualizat
   și câte task-uri sunt marcate Done vs. în lucru.