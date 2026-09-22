import { createCartWorkflow } from "@medusajs/core-flows";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { StepResponse } from "@medusajs/framework/workflows-sdk";
import { COMPANY_MODULE } from "../../modules/company";
import { CartDTO } from "@medusajs/framework/types";

createCartWorkflow.hooks.cartCreated(
  async (
    { cart },
    { container }
  ): Promise<
    | StepResponse<undefined, null>
    | StepResponse<undefined, { cart_id: string; company_id: string }>
  > => {
    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK);

    const cartInputdata = cart as CartDTO;
    const claimedCompanyId = cartInputdata.metadata?.company_id as
      | string
      | undefined;

    if (!claimedCompanyId) {
      return new StepResponse(undefined, null);
    }

    // `metadata.company_id` e trimis de client la crearea coșului (storefront-ul
    // îl setează corect din sesiune, dar orice apel direct la `POST /store/carts`
    // poate trimite id-ul oricărei firme). Fără verificarea de mai jos, link-ul
    // coș↔firmă (folosit ulterior de cerința de aprobare din
    // `validate-cart-completion.ts` și, pentru comandă, de factură) ar reflecta
    // orice firmă cere clientul, nu firma lui reală — fail-closed: nu legăm decât
    // dacă `company_id`-ul revendicat chiar coincide cu firma angajatului
    // autentificat al coșului.
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const customerId = cartInputdata.customer_id;
    if (!customerId) {
      return new StepResponse(undefined, null);
    }
    const {
      data: [customer],
    } = await query.graph({
      entity: "customer",
      fields: ["employee.company_id"],
      filters: { id: customerId },
    });
    if ((customer as any)?.employee?.company_id !== claimedCompanyId) {
      return new StepResponse(undefined, null);
    }

    await remoteLink.create({
      [COMPANY_MODULE]: {
        company_id: claimedCompanyId,
      },
      [Modules.CART]: {
        cart_id: cartInputdata.id,
      },
    });

    return new StepResponse(undefined, {
      cart_id: cartInputdata.id,
      company_id: claimedCompanyId,
    });
  },
  async (
    input: { cart_id: string; company_id: string } | null,
    { container }
  ) => {
    if (!input) {
      return;
    }

    const remoteLink = container.resolve(ContainerRegistrationKeys.LINK);

    await remoteLink.dismiss({
      [COMPANY_MODULE]: {
        company_id: input.company_id,
      },
      [Modules.CART]: {
        cart_id: input.cart_id,
      },
    });
  }
);
