# Custom Workflows

This project's B2B logic sits almost entirely in Medusa v2 **workflows** —
durable, step-based functions with automatic rollback (compensation) on
failure. Two mechanisms are used:

- **Standalone workflows** (`createWorkflow(...)`) under
  `backend/src/workflows/<domain>/workflows/`, each composed of one or more
  **steps** (`createStep(...)`) from the sibling `steps/` folder. These are
  invoked directly from API routes, or chained into other workflows via
  `.runAsStep()`.
- **Hooks** (`backend/src/workflows/hooks/`) that attach to Medusa **core**
  workflows (`completeCartWorkflow`, `addToCartWorkflow`, `updateCartWorkflow`,
  `createCartWorkflow`, `createOrderWorkflow`) via `.hooks.<name>(fn)`. These
  run custom validation or side effects inline with Medusa's own cart/order
  lifecycle, without forking the core workflow.

Compensation (rollback) is a per-step concern in the Medusa workflow engine:
`createStep(id, invokeFn, compensateFn)` — the second function only runs if a
later step in the same workflow throws. Below, each domain says explicitly
whether its steps define one.

## Approval (`workflows/approval/`)

B2B carts can require sign-off before checkout, either from a company admin,
a sales manager, or both — configured per company via `approval_settings`
(see [b2b-modules.md](b2b-modules.md)).

| Workflow | Trigger | Steps | Compensation |
|---|---|---|---|
| `createApprovalsWorkflow` | `POST /store/carts/:id/approvals` | `createApprovalStep` → derive `cartIds` → `createApprovalStatusStep` → build link data → `createRemoteLinkStep` | Yes — `createApprovalStep` compensates by deleting the approvals it created (see below) |
| `updateApprovalWorkflow` | `POST /admin/approvals/:id` (admin approves/rejects) | `updateApprovalStep` → `updateApprovalStatusesStep` | Not inspected in depth here; approval status steps are simple upserts |
| `createApprovalSettingsWorkflow` | Company creation / settings update | `createApprovalSettingsStep` | No |
| `updateApprovalSettingsWorkflow` | `POST /admin/companies/:id` (approval settings block) | `updateApprovalSettingsStep` | No |

`createApprovalsWorkflow` is the richest of the four. Its step,
`createApprovalStep`, does real business validation before creating anything
— it queries the cart's current `approval_status`, rejects if one is already
`PENDING` or `APPROVED`, reads `company.approval_settings`, and fans out one
approval row per enabled approval type (admin / sales manager):

```ts
// backend/src/workflows/approval/steps/create-approvals.ts
export const createApprovalStep = createStep(
  "create-approval",
  async (input, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const approvalData = Array.isArray(input) ? input : [input];

    const { data: [cart] } = await query.graph(
      {
        entity: "cart",
        fields: ["id", "approvals.*", "approval_status.*",
                  "company.id", "company.approval_settings.*"],
        filters: { id: approvalData[0].cart_id },
      },
      { throwIfKeyNotFound: true }
    );

    if (cart.approval_status?.status === ApprovalStatusType.PENDING) {
      throw new Error("Cart already has a pending approval");
    }
    if (cart.approval_status?.status === ApprovalStatusType.APPROVED) {
      throw new Error("Cart is already approved");
    }

    const { requires_admin_approval, requires_sales_manager_approval } =
      cart?.company?.approval_settings || {};

    const approvalsToCreate = [];
    if (requires_admin_approval) {
      approvalsToCreate.push(...approvalData.map((d) => ({ ...d, type: ApprovalType.ADMIN })));
    }
    if (requires_sales_manager_approval) {
      approvalsToCreate.push(...approvalData.map((d) => ({ ...d, type: ApprovalType.SALES_MANAGER })));
    }
    if (approvalsToCreate.length === 0) {
      throw new Error("No enabled approval types found");
    }

    const approvals = await container
      .resolve<IApprovalModuleService>(APPROVAL_MODULE)
      .createApprovals(approvalsToCreate);

    return new StepResponse(approvals, approvals.map((a) => a.id));
  },
  // compensation: undo exactly what invoke created
  async (approvalIds, { container }) => {
    await container
      .resolve<IApprovalModuleService>(APPROVAL_MODULE)
      .deleteApprovals(approvalIds);
  }
);
```

The workflow around it (`createApprovalsWorkflow`) then links each created
`approval` and the cart's `approval_status` row to the cart via
`createRemoteLinkStep` — module links (see
[architecture.md](architecture.md)) are created as an explicit workflow step,
not a DB foreign key, which is why it needs its own step in the chain:

```ts
// backend/src/workflows/approval/workflows/create-approvals.ts
export const createApprovalsWorkflow = createWorkflow(
  "create-approvals",
  function (input: ModuleCreateApproval | ModuleCreateApproval[]) {
    const result = createApprovalStep(input);
    const cartIds = transform(input, (input) =>
      (Array.isArray(input) ? input : [input]).map((a) => a.cart_id));
    const approvalStatusResult = createApprovalStatusStep(cartIds);

    const approvalLinkData = transform(result, (approval) =>
      (Array.isArray(approval) ? approval : [approval]).map((a) => ({
        [Modules.CART]: { cart_id: a.cart_id },
        [APPROVAL_MODULE]: { approval_id: a.id },
      })));
    const approvalStatusLinkData = transform(approvalStatusResult, (status) =>
      (Array.isArray(status) ? status : [status]).map((s) => ({
        [Modules.CART]: { cart_id: s.cart_id },
        [APPROVAL_MODULE]: { approval_status_id: s.id },
      })));

    createRemoteLinkStep(transform([approvalLinkData, approvalStatusLinkData], (d) => d.flat()));
    return new WorkflowResponse(result);
  }
);
```

## Company (`workflows/company/`)

CRUD for the `company` entity, plus customer-group membership sync.

| Workflow | Trigger | Notes |
|---|---|---|
| `createCompaniesWorkflow` | `POST /admin/companies` | `createCompaniesStep` |
| `updateCompaniesWorkflow` | `POST /admin/companies/:id` | `updateCompaniesStep` |
| `deleteCompaniesWorkflow` | `DELETE /admin/companies/:id` | `deleteCompaniesStep` |
| `addCompanyToCustomerGroupWorkflow` | Called when a company is created/updated with a linked customer group | `addCompanyEmployeesToCustomerGroupStep` — adds every employee's customer to the group (drives group-based pricing) |
| `removeCompanyFromCustomerGroupWorkflow` | Symmetric teardown | `removeCompanyEmployeesFromCustomerGroupStep` |

No compensation functions were found on these steps — they're straightforward
single-entity writes where Medusa's default step-level DB transaction is
considered sufficient.

## Employee (`workflows/employee/`)

| Workflow | Trigger | Steps | Compensation |
|---|---|---|---|
| `createEmployeesWorkflow` | `POST /admin/companies/:id/employees` | `createEmployeesStep` → `addEmployeeToCustomerGroupStep` → (if `is_admin`) `setAdminRoleStep` | Not inspected in depth |
| `updateEmployeesWorkflow` | `POST /admin/companies/:id/employees/:id` | `ensureNotLastAdminStep` (only when demoting) → `updateEmployeesStep` → `setAdminRoleStep`/`removeAdminRoleStep` | `ensureNotLastAdminStep` is a **guard**, not a mutation — no compensation needed |
| `deleteEmployeesWorkflow` | `DELETE /admin/companies/:id/employees/:id` | `ensureNotLastAdminStep` → `deleteEmployeesStep` | Same pattern |

`ensureNotLastAdminStep` is a data-integrity guard worth calling out — it
exists specifically to close a privilege-escalation path documented in its
own comments: a company with zero employees is treated by
`ensureCompanyAccess({ allowBootstrap: true })` as "unclaimed", so letting
the last admin demote or delete themselves would let *any* unassociated user
claim an existing (but now employee-less) company:

```ts
// backend/src/workflows/employee/steps/ensure-not-last-admin.ts
export const ensureNotLastAdminStep = createStep(
  "ensure-not-last-admin",
  async (input: string | string[], { container }) => {
    const ids = Array.isArray(input) ? input : [input];
    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    const { data: targets } = await query.graph({
      entity: "employee",
      fields: ["id", "is_admin", "company.id"],
      filters: { id: ids },
    });

    const adminTargets = targets.filter((e) => e.is_admin);
    if (!adminTargets.length) return new StepResponse(undefined);

    const removedIds = new Set(ids);
    const companyIds = [...new Set(adminTargets.map((e) => e.company?.id).filter(Boolean))];
    const { data: companies } = await query.graph({
      entity: "company",
      fields: ["id", "employees.id", "employees.is_admin"],
      filters: { id: companyIds },
    });

    for (const company of companies) {
      const remainingAdmins = (company.employees ?? []).filter(
        (e) => e.is_admin && !removedIds.has(e.id)
      );
      if (remainingAdmins.length === 0) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA,
          "Cannot remove the last admin of a company");
      }
    }
    return new StepResponse(undefined);
  }
);
```

## Customer (`workflows/customer/`) — GDPR self-service account deletion

`deleteCustomerAccountWorkflow` (triggered from
`src/api/store/customers/me/route.ts`, i.e. `DELETE /store/customers/me`) is
the one workflow in this codebase with an explicit legal citation in its own
comments — GDPR Art. 17 ("right to erasure"). Its step ordering is
load-bearing, not incidental:

```ts
// backend/src/workflows/customer/workflows/delete-customer-account.ts
export const deleteCustomerAccountWorkflow = createWorkflow(
  "delete-customer-account",
  function (input: { customerId: string }) {
    const context = getCustomerDeletionContextStep(input);       // 1. capture email + company BEFORE anonymizing
    revokeAndDeleteCustomerAuthStep({ email: context.email });    // 2. revoke tokens + delete auth identity, synchronously
    anonymizeCustomerStep({ customerId: input.customerId });      // 3. soft-delete + anonymize customer & addresses
    maybeDeleteEmployeeCompanyStep({ companyId: context.companyId }); // 4. soft-delete the company too, if this was its sole admin
    sendAccountDeletedEmailStep({ email: context.email });        // 5. confirmation email to the ORIGINAL address
    return new WorkflowResponse(undefined);
  }
);
```

Per the workflow's own comments: step 1 must run first because email/company
lookups become impossible once the customer is anonymized; step 2 runs
synchronously rather than waiting on the async `customer.deleted` subscriber,
so a token issued a second before deletion can't outlive it; orders are kept
(soft-deleted/anonymized, not purged) — a deliberate choice with no defined
retention period yet; company deletion in step 4 only fires if the deleted
employee was that company's sole admin. No compensation functions are
defined on these steps — an account deletion is treated as "don't try to
undo a legal-erasure request halfway through," not as a workflow to roll back.

## Contact Info / Legal Page (`workflows/contact-info/`, `workflows/legal-page/`)

Both are single `upsertXWorkflow` + single `upsertXStep` pairs — simple
create-or-replace semantics, no compensation, triggered from their respective
admin/store API routes (`POST /admin/contact-info`, `POST /admin/legal-pages/:id`).
See [b2b-modules.md](b2b-modules.md) for the data model.

## Invoice (`workflows/invoice/`)

`generateInvoiceWorkflow` wraps a single step, `generateInvoiceStep`:

```ts
// backend/src/workflows/invoice/workflows/generate-invoice.ts
/**
 * Generates (or returns the existing) invoice for an order and returns the PDF
 * as base64 so a caller - typically the `order.placed` subscriber - can attach
 * it to the confirmation email without a second storage round-trip.
 */
export const generateInvoiceWorkflow = createWorkflow(
  "generate-invoice",
  function (input: GenerateInvoiceInput) {
    return new WorkflowResponse(generateInvoiceStep(input));
  }
);
```

It's called from two places: the `order.placed` subscriber (auto-generate on
checkout) and `POST /admin/orders/:id/invoice` (manual regeneration/lookup
from the admin UI). The idempotent "generate or return existing" behavior
matters for both callers — see [invoicing.md](invoicing.md) for the
race-free numbering logic that backs it.

## Order (`workflows/order/`) / Quote (`workflows/quote/`)

Order editing in this project is built on Medusa's **draft order / order
edit** primitives — a "quote" is a draft order plus a negotiation thread. The
quote workflows compose Medusa core workflows rather than reimplementing
order mutation:

| Workflow | Trigger | Composition |
|---|---|---|
| `createRequestForQuoteWorkflow` | `POST /store/quotes` (customer requests a quote from a cart) | Creates the quote + draft order |
| `merchantSendQuoteWorkflow` | `POST /admin/quotes/:id/send` | `useRemoteQueryStep` (verify quote exists) → `updateQuotesWorkflow.runAsStep` (status → `pending_customer`) |
| `customerAcceptQuoteWorkflow` | `POST /store/quotes/:id/accept` | validate → set quote `accepted` → **`confirmOrderEditRequestWorkflow.runAsStep`** (Medusa core: commits the staged order-edit changes) → `updateOrderWorkflow.runAsStep` (flip `is_draft_order: false`, status `PENDING`) |
| `customerRejectQuoteWorkflow` / `merchantRejectQuoteWorkflow` | `POST /store/quotes/:id/reject`, admin equivalent | validate → set quote `rejected` |
| `createQuoteMessageWorkflow` | `POST /store or /admin/quotes/:id/messages` | Appends a message to the quote's negotiation thread |
| `updateQuoteWorkflow` / `updateOrderWorkflow` | Internal, used by the above | Thin wrappers around the quote/order module service update |

`customerAcceptQuoteWorkflow` is the clearest example of **composing** rather
than reimplementing core logic — it chains a Medusa core workflow
(`confirmOrderEditRequestWorkflow`) as a step via `.runAsStep()`, so accepting
a quote gets Medusa's own order-edit commit semantics for free:

```ts
// backend/src/workflows/quote/workflows/customer-accept-quote.ts
export const customerAcceptQuoteWorkflow = createWorkflow(
  "customer-accept-quote",
  function (input: { quote_id: string; customer_id: string }) {
    const quote = useRemoteQueryStep({
      entry_point: "quote",
      fields: ["id", "draft_order_id", "status"],
      variables: { id: input.quote_id },
      list: false,
      throw_if_key_not_found: true,
    });

    validateQuoteAcceptanceStep({ quote });

    updateQuotesWorkflow.runAsStep({ input: [{ id: input.quote_id, status: "accepted" }] });

    confirmOrderEditRequestWorkflow.runAsStep({
      input: { order_id: quote.draft_order_id, confirmed_by: input.customer_id },
    });

    updateOrderWorkflow.runAsStep({
      input: { id: quote.draft_order_id, is_draft_order: false, status: OrderStatus.PENDING },
    });
  }
);
```

## Hooks (`workflows/hooks/`) — plugging into Medusa's core cart/order lifecycle

Hooks don't define new workflows; they register a callback on an existing
core Medusa workflow's named hook point. All five files in this folder are
covered here; two (`order-created.ts`, `product-variant-inventory-item-title.ts`)
turned out to be dead ends worth documenting as such.

| Hook file | Attaches to | Purpose |
|---|---|---|
| `cart-created.ts` | `createCartWorkflow.hooks.cartCreated` | Links a newly created cart to a company, **with compensation** |
| `validate-add-to-cart.ts` | `addToCartWorkflow.hooks.validate` | Blocks adding items to a cart pending approval |
| `validate-update-cart.ts` | `updateCartWorkflow.hooks.validate` | Same guard, on cart updates |
| `validate-cart-completion.ts` | `completeCartWorkflow.hooks.validate` | The main B2B checkout gate — approval + spending-limit enforcement (detailed below) |
| `order-created.ts` | `createOrderWorkflow.hooks.orderCreated` | **Empty** — see below, logic moved to a subscriber |
| `product-variant-inventory-item-title.ts` | inventory-item title sync hook | Not detailed here; keeps inventory item titles in sync with variant titles |

### `cart-created.ts` — the only hook with real compensation

```ts
// backend/src/workflows/hooks/cart-created.ts
createCartWorkflow.hooks.cartCreated(
  async ({ cart }, { container }) => {
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK);
    const claimedCompanyId = (cart as CartDTO).metadata?.company_id as string | undefined;
    if (!claimedCompanyId) return new StepResponse(undefined, null);

    // The storefront sets metadata.company_id correctly from the session, but
    // a direct POST /store/carts call could claim ANY company's id. Without
    // this check, the cart<->company link (used later by the approval-required
    // gate and, for orders, by invoicing) would reflect whatever company_id the
    // client sent, not the authenticated employee's real company — fail-closed:
    // only link if the claimed company_id actually matches the cart's employee.
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const customerId = (cart as CartDTO).customer_id;
    if (!customerId) return new StepResponse(undefined, null);

    const { data: [customer] } = await query.graph({
      entity: "customer", fields: ["employee.company_id"], filters: { id: customerId },
    });
    if (customer?.employee?.company_id !== claimedCompanyId) {
      return new StepResponse(undefined, null);
    }

    await remoteLink.create({
      [COMPANY_MODULE]: { company_id: claimedCompanyId },
      [Modules.CART]: { cart_id: cart.id },
    });
    return new StepResponse(undefined, { cart_id: cart.id, company_id: claimedCompanyId });
  },
  // compensation: dismiss the link if a later step in createCartWorkflow fails
  async (input, { container }) => {
    if (!input) return;
    await container.resolve(ContainerRegistrationKeys.LINK).dismiss({
      [COMPANY_MODULE]: { company_id: input.company_id },
      [Modules.CART]: { cart_id: input.cart_id },
    });
  }
);
```

This is a real security fix, not defensive boilerplate: the comment states a
concrete exploit (an unauthenticated `POST /store/carts` with a spoofed
`company_id` in metadata) that the code closes by re-deriving the company
from the authenticated customer's own employee record instead of trusting
client input.

### `order-created.ts` — a documented dead end

This file is empty except for a comment explaining *why* it's empty — worth
preserving verbatim as a lesson for future maintainers:

> The company↔order link (`order-company`, used by invoicing) is **not**
> created here. `createOrderWorkflow.hooks.orderCreated` receives `order` =
> `freshOrder`, re-queried by core-flows only for totals/addresses/items —
> without `metadata`/`customer_id`. Any attempt to re-fetch them separately in
> this hook (`query.graph` or `orderModule.retrieveOrder`) fails silently: the
> hook still runs inside the (uncommitted) order-creation transaction, so a
> separate query can't see the row. Verified live: the link table had 0 rows,
> always — including for fully legitimate orders, even with the
> company-ownership check applied here. The fix was moved to
> `src/subscribers/order-placed.ts` (the `order.placed` event, which fires
> **after** commit — the same reason invoice/AWB generation also happens
> there, not in a synchronous order-creation hook).

The takeaway documented in-repo: **synchronous Medusa hooks that fire inside
an uncommitted transaction cannot read back rows created in that same
transaction** — cross-entity work belonging to order creation that needs to
`query.graph` fresh data has to live in an event subscriber (post-commit),
not a `createOrderWorkflow` hook.

### `validate-cart-completion.ts` — full walkthrough (the core B2B checkout gate)

This is the most consequential hook in the codebase: it's the single
server-side enforcement point for both approval-required checkout and
per-employee spending limits, attached to Medusa's own `completeCartWorkflow`.

**Why it exists** (from the code's own comment): the storefront's
payment-button UI was the *only* thing blocking checkout when a company
required approval — a direct `POST /store/carts/:id/complete` call bypassed
it entirely, since nothing on the server checked. `approval_status.status`
(a rollup that only becomes `APPROVED` once no `PENDING` approvals remain) is
the authoritative signal, checked here server-side.

```ts
// backend/src/workflows/hooks/validate-cart-completion.ts
completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { data: [queryCart] } = await query.graph({
    entity: "cart",
    fields: [
      "approvals.*", "customer_id", "total",
      "company.approval_settings.requires_admin_approval",
      "company.approval_settings.requires_sales_manager_approval",
      "approval_status.status",
    ],
    filters: { id: cart.id },
  });

  // 1. Cart-level approval gate
  const { isPendingApproval } = getCartApprovalStatus(queryCart);
  if (isPendingApproval) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart is pending approval");
  }

  const settings = queryCart.company?.approval_settings;
  const requiresApproval = !!(settings?.requires_admin_approval || settings?.requires_sales_manager_approval);
  if (requiresApproval && queryCart.approval_status?.status !== ApprovalStatusType.APPROVED) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA,
      "Cart requires approval before it can be completed");
  }

  // 2. Per-employee spending-limit gate, concurrency-safe
  if (queryCart.customer_id) {
    const knex = container.resolve(ContainerRegistrationKeys.PG_CONNECTION);

    await knex.transaction(async (trx) => {
      // Serializes concurrent completions for the SAME employee, so two
      // simultaneous checkouts can't both read the same "spent so far"
      // before either is recorded. Tied to the knex transaction (auto-released
      // on commit/rollback) — doesn't matter which pool connection runs the
      // query.graph call below.
      await trx.raw("select pg_advisory_xact_lock(hashtext(?))", [queryCart.customer_id]);

      const { data: [customer] } = await query.graph({
        entity: "customer",
        fields: ["employee.spending_limit", "employee.company.spending_limit_reset_frequency",
                  "orders.total", "orders.created_at"],
        filters: { id: queryCart.customer_id },
      });

      if (customer.employee?.spending_limit) {
        if (checkSpendingLimit(queryCart, customer)) {
          throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart total exceeds spending limit");
        }
      }
    });
  }

  return new StepResponse(undefined, null);
});
```

**Known limitation, documented in the code itself:** the advisory lock only
serializes the *check* done in this hook — it doesn't cover the actual order
write, which happens in later steps of `completeCartWorkflow` outside this
hook's control (Medusa doesn't expose a post-creation hook for this). A
narrow race window remains between "check A passed" and "order A is
persisted," in which a concurrent check B could also pass. Closing it fully
would require overriding the entire `/store/carts/:id/complete` route — judged
disproportionate for an internal spending cap (not a payment/fraud boundary).

**Success vs. failure:** on success, the hook returns `undefined` and
`completeCartWorkflow` proceeds to create the order. On any thrown
`MedusaError`, the hook's error propagates up through Medusa's hook
mechanism and aborts `completeCartWorkflow` before any order is created —
there's nothing to compensate because nothing was written yet; the guard
runs entirely before the workflow's mutating steps.
