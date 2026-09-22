import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

/**
 * Autorizare B2B — fail-closed (securitate §5.3 / bug B2).
 *
 * Versiunea anterioară avea două găuri:
 *  1. `if (company?.employees?.length === 0) return next()` — bypass complet dacă
 *     firma nu are angajați listați sau nu e găsită.
 *  2. verifica doar că actorul e `company_admin` *undeva* (prin
 *     `provider_identity.user_metadata.role`), NU că aparține firmei din `:id`
 *     → un admin al firmei A putea opera pe firma B (IDOR).
 *
 * Acum: sursa de adevăr e `employee.is_admin` (câmp de model, sincron pentru
 * conturi Google și emailpass deopotrivă), iar apartenența la firmă e verificată
 * explicit contra actorului autentificat.
 */

type EmployeeRow = {
  id?: string;
  is_admin?: boolean;
  customer?: { id?: string } | null;
};

const forbidden = (res: MedusaResponse) =>
  res.status(403).json({ message: "Forbidden" });

/**
 * Verifică faptul că clientul autentificat este angajat al firmei din
 * `req.params.id`. Cu `{ requireAdmin: true }` cere în plus `is_admin`.
 * Orice caz nedeterminat → 403.
 *
 * `{ allowBootstrap: true }` — permite acțiunea dacă firma NU are încă niciun
 * angajat. Necesar pentru înregistrarea unei firme noi: fluxul creează firma,
 * apoi clientul se adaugă pe sine ca prim angajat (admin). Fără el, nimeni n-ar
 * putea vreodată adăuga primul angajat. Se aplică DOAR pe
 * `POST /store/companies/:id/employees`.
 */
export const ensureCompanyAccess = (
  opts: { requireAdmin?: boolean; allowBootstrap?: boolean } = {}
) => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      const actorId = req.auth_context?.actor_id;
      const companyId = req.params?.id;
      if (!actorId || !companyId) {
        return forbidden(res);
      }

      const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
      const {
        data: [company],
      } = await query.graph({
        entity: "companies",
        fields: ["id", "employees.id", "employees.is_admin", "employees.customer.id"],
        filters: { id: companyId },
      });

      if (!company) {
        return forbidden(res);
      }

      const employees = (company.employees ?? []) as EmployeeRow[];

      if (opts.allowBootstrap && employees.length === 0) {
        return next();
      }

      const employee = employees.find((e) => e?.customer?.id === actorId);

      if (!employee) {
        return forbidden(res);
      }
      if (opts.requireAdmin && employee.is_admin !== true) {
        return forbidden(res);
      }

      return next();
    } catch (e) {
      try {
        req.scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error("[ensureCompanyAccess] eroare de autorizare", e as Error);
      } catch {
        // logger indisponibil — tot 403
      }
      return forbidden(res);
    }
  };
};

/**
 * Guard tranzitoriu pentru rute unde `:id` NU este un id de firmă (ex.
 * `/store/approvals/:id`, unde `:id` e id-ul aprobării). Verifică doar că
 * actorul este `company_admin` într-o firmă — fail-closed, fără crash.
 *
 * Scoping-ul per-resursă (aprobarea ține de firma actorului) se adaugă în
 * `planificare.md` Faza 3.1.
 */
export const ensureCompanyAdmin = () => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      const actorId = req.auth_context?.actor_id;
      if (!actorId) {
        return forbidden(res);
      }

      const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
      const { data: employees } = await query.graph({
        entity: "employee",
        fields: ["id", "is_admin", "customer.id"],
        filters: { customer: { id: actorId } } as any,
      });

      const isAdminSomewhere = (employees ?? []).some(
        (e: EmployeeRow) => e?.customer?.id === actorId && e?.is_admin === true
      );

      if (!isAdminSomewhere) {
        return forbidden(res);
      }
      return next();
    } catch (e) {
      try {
        req.scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error("[ensureCompanyAdmin] eroare de autorizare", e as Error);
      } catch {
        // ignore
      }
      return forbidden(res);
    }
  };
};

/**
 * Autorizare obiect pentru `POST /store/approvals/:id` (securitate §5.4 / Faza 3.1).
 * `:id` = id de aprobare. Actorul trebuie să fie `company_admin` al firmei căreia
 * îi aparține coșul aprobării — altfel admin-ul firmei A putea aproba/respinge
 * aprobările firmei B (bypass spending limit). Fail-closed.
 */
export const ensureApprovalCompanyAccess = () => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      const actorId = req.auth_context?.actor_id;
      const approvalId = req.params?.id;
      if (!actorId || !approvalId) {
        return forbidden(res);
      }

      const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

      const {
        data: [customer],
      } = await query.graph({
        entity: "customer",
        fields: ["employee.is_admin", "employee.company.id"],
        filters: { id: actorId },
      });
      const companyId = customer?.employee?.company?.id;
      if (!companyId || customer?.employee?.is_admin !== true) {
        return forbidden(res);
      }

      const {
        data: [approval],
      } = await query.graph({
        entity: "approval",
        fields: ["id", "cart.company.id"],
        filters: { id: approvalId },
      });
      const approvalCompanyId = (approval as any)?.cart?.company?.id;
      if (!approval || approvalCompanyId !== companyId) {
        return forbidden(res);
      }

      return next();
    } catch (e) {
      try {
        req.scope
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error("[ensureApprovalCompanyAccess] eroare de autorizare", e as Error);
      } catch {
        // ignore
      }
      return forbidden(res);
    }
  };
};

/**
 * @deprecated Compat pentru apeluri vechi `ensureRole("company_admin")`.
 * Mapează pe `ensureCompanyAccess({ requireAdmin: true })` (verifică apartenența
 * la firma din `:id`). Nu mai folosi în cod nou.
 */
export const ensureRole = (_role: string) =>
  ensureCompanyAccess({ requireAdmin: true });
