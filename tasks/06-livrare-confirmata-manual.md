# 06 — Livrare confirmată manual în admin

Status: DONE (parțial — doar emailul; badge verde/mov scos din scope prin decizie explicită). Vezi documentatie.md §17.

## Cerință
În admin panel, când confirm manual că o comandă a fost livrată:
- se trimite email către client
- se afișează una din două stări:
  - **„livrat de curier"** + pătrat verde — dacă vine confirmarea din API (curier)
  - **„marcat manual livrat"** + pătrat mov — dacă e confirmată de un admin

## De clarificat înainte de plan
- Există deja integrare cu API-ul unui curier care trimite confirmare de livrare?
  Dacă nu, starea verde e viitoare — implementăm acum doar cea mov + hook-ul.
- Emailul: template nou, prin ce provider (notification module actual)?
- Unde se afișează pătratul (lista de comenzi, pagina comenzii, ambele)?
- Se stochează sursa confirmării în metadata fulfillment/order?

## Zone probabile de atins
- `backend/src/workflows/order/*` sau subscriber pe eveniment fulfillment
- `backend/src/admin/widgets/*` pentru badge-ul de stare (skill building-admin-dashboard)
- template email în notification module
- posibil câmp `metadata.delivery_confirmed_by` pe fulfillment
