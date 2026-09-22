# 35 — Bug: culori și imagini de produs lipsă în Brave

**Status:** TODO — raportat de owner 2026-09-17, neinvestigat încă.

Pe Chrome site-ul arată corect: nuanțele accent (bej-urile din tokenii `lamp-*`) se văd, iar
imaginile de produs se încarcă. Pe Brave, aceleași pagini arată alb în loc de bej, iar
imaginile de produs nu apar.

## Ipoteze de investigat (neconfirmate)
- Brave Shields blochează un request (font self-hosted, imagine, sau endpoint-ul de
  optimizare `next/image`) tratându-l ca tracker/fingerprinting.
- Brave Shields blochează scriptul care setează clasele/variabilele CSS (puțin probabil,
  design-ul e CSS pur, nu JS-dependent pentru culori).
- Setare Brave de "Aggressive fingerprinting protection" care alterează randarea canvas/font.
- Cache CSS vechi în una din ferestre (de eliminat prin hard-refresh înainte de a investiga
  mai departe).

## De făcut la investigare
1. Reprodus cu Brave Shields dezactivat pe acest site → dacă se rezolvă, e clar Shields.
2. Verificat consola Brave pentru cereri blocate (imagini, fonturi) — `read_console_messages`
   / `read_network_requests` dacă se automatizează cu Claude in Chrome pe Brave.
3. Verificat dacă imaginile de produs vin din storage local sau din proxy-ul S3 — un domeniu
   extern (bucket proxy) e mai predispus la blocare de Shields decât `localhost`.
