// Link-ul firmă↔comandă (`order-company`, folosit de factură - vezi
// `generate-invoice.ts`) NU se mai creează aici.
//
// `createOrderWorkflow.hooks.orderCreated` primește `order` = `freshOrder`,
// re-interogat de core-flows DOAR pentru totaluri/adrese/items - fără
// `metadata`/`customer_id`. Orice încercare de a le reciti separat în acest
// hook (via `query.graph` sau `orderModule.retrieveOrder`) eșuează silențios:
// hook-ul rulează încă în tranzacția (necomisă) de creare a comenzii, deci un
// query separat nu vede rândul. Verificat live: `order_order_company_company`
// avea 0 rânduri, mereu - inclusiv pentru comenzi complet legitime, chiar și
// cu fix-ul de verificare a apartenenței aplicat aici.
//
// Fix mutat în `src/subscribers/order-placed.ts` (event `order.placed`, care
// se declanșează DUPĂ commit - același motiv pentru care factura/AWB-ul se
// generează tot acolo, nu într-un hook sincron de creare a comenzii).
