import { medusaIntegrationTestRunner } from "@medusajs/test-utils";
import {
  adminHeaders,
  createAdminUser,
  createStoreUser,
} from "../../utils/admin";
import { regionSeeder, salesChannelSeeder } from "../../utils/seeder";
import {
  generatePublishableKey,
  generateStoreHeaders,
} from "../../utils/store";

jest.setTimeout(60 * 1000);

const COMPANY_PAYLOAD = {
  name: "Test Company",
  email: "test@company.com",
  phone: "1234567890",
  address: "123 Test St",
  city: "Test City",
  state: "Test State",
  zip: "12345",
  country: "Test Country",
  logo_url: "http://test.com/logo.png",
  currency_code: "USD",
  spending_limit_reset_frequency: "monthly" as const,
};

medusaIntegrationTestRunner({
  inApp: true,
  env: {
    JWT_SECRET: "test-jwt-secret-at-least-32-characters-long-000",
    COOKIE_SECRET: "test-cookie-secret-at-least-32-characters-long-1",
  },
  testSuite: ({ api, getContainer }) => {
    let storeHeaders;
    let customer;

    // Un al doilea client, care NU e angajat al firmei create în `beforeEach`.
    const createOutsider = async () => {
      const container = getContainer();
      const registerToken = (
        await api.post("/auth/customer/emailpass/register", {
          email: "outsider@email.com",
          password: "password",
        })
      ).data.token;
      const outsiderCustomer = (
        await api.post(
          "/store/customers",
          { email: "outsider@email.com" },
          {
            headers: {
              Authorization: `Bearer ${registerToken}`,
              ...storeHeaders.headers,
            },
          }
        )
      ).data.customer;
      const token = (
        await api.post("/auth/customer/emailpass", {
          email: "outsider@email.com",
          password: "password",
        })
      ).data.token;
      return {
        customer: outsiderCustomer,
        headers: {
          headers: {
            ...storeHeaders.headers,
            Authorization: `Bearer ${token}`,
          },
        },
      };
    };

    // Creează firma + adaugă clientul curent ca prim angajat (admin) — exact ce
    // face fluxul de înregistrare din storefront.
    const createCompanyWithBootstrapEmployee = async () => {
      const company = (
        await api.post("/store/companies", COMPANY_PAYLOAD, storeHeaders)
      ).data.companies[0];

      await api.post(
        `/store/companies/${company.id}/employees`,
        { customer_id: customer.id, is_admin: true, spending_limit: 0 },
        storeHeaders
      );

      return company;
    };

    beforeEach(async () => {
      const container = getContainer();
      await createAdminUser(adminHeaders, container);
      const publishableKey = await generatePublishableKey(container);
      storeHeaders = generateStoreHeaders({ publishableKey });

      const res = await createStoreUser({ api, storeHeaders });
      customer = res.customer;
      storeHeaders.headers["Authorization"] = `Bearer ${res.token}`;

      const salesChannel = await salesChannelSeeder({
        api,
        adminHeaders,
        data: {},
      });
      await regionSeeder({ api, adminHeaders, data: {} });
      await api.post(
        `/admin/api-keys/${publishableKey.id}/sales-channels`,
        { add: [salesChannel.id] },
        adminHeaders
      );
    });

    describe("POST /store/companies", () => {
      it("successfully creates a company", async () => {
        const response = await api.post(
          "/store/companies",
          COMPANY_PAYLOAD,
          storeHeaders
        );

        expect(response.status).toEqual(200);
        expect(response.data.companies[0]).toMatchObject({
          id: expect.any(String),
          name: "Test Company",
          email: "test@company.com",
        });
      });
    });

    describe("GET /store/companies/:id", () => {
      it("returns the company to one of its employees", async () => {
        const company = await createCompanyWithBootstrapEmployee();

        const response = await api.get(
          `/store/companies/${company.id}`,
          storeHeaders
        );

        expect(response.status).toEqual(200);
        expect(response.data.company).toMatchObject({
          id: company.id,
          name: "Test Company",
        });
      });

      it("returns 403 to a customer who is not an employee (IDOR)", async () => {
        const company = await createCompanyWithBootstrapEmployee();
        const outsider = await createOutsider();

        const { response } = await api
          .get(`/store/companies/${company.id}`, outsider.headers)
          .catch((e) => e);

        expect(response.status).toEqual(403);
      });

      it("returns 403 when the company does not exist", async () => {
        const { response } = await api
          .get(`/store/companies/does-not-exist`, storeHeaders)
          .catch((e) => e);

        expect(response.status).toEqual(403);
      });
    });

    describe("POST /store/companies/:id", () => {
      it("lets a company admin update their company", async () => {
        const company = await createCompanyWithBootstrapEmployee();

        const response = await api.post(
          `/store/companies/${company.id}`,
          { name: "Updated Company", currency_code: "EUR" },
          storeHeaders
        );

        expect(response.status).toEqual(200);
        expect(response.data.company).toMatchObject({
          id: company.id,
          name: "Updated Company",
          currency_code: "EUR",
        });
      });

      it("returns 403 to a customer who is not an employee (IDOR)", async () => {
        const company = await createCompanyWithBootstrapEmployee();
        const outsider = await createOutsider();

        const { response } = await api
          .post(
            `/store/companies/${company.id}`,
            { name: "Hijacked" },
            outsider.headers
          )
          .catch((e) => e);

        expect(response.status).toEqual(403);
      });

      it("rejects unknown fields (field tampering)", async () => {
        const company = await createCompanyWithBootstrapEmployee();

        const { response } = await api
          .post(
            `/store/companies/${company.id}`,
            { name: "x", id: "comp_evil", created_at: "2000-01-01" },
            storeHeaders
          )
          .catch((e) => e);

        expect(response.status).toEqual(400);
      });
    });

    describe("DELETE /store/companies/:id", () => {
      it("is not exposed on the storefront anymore", async () => {
        const company = await createCompanyWithBootstrapEmployee();

        const { response } = await api
          .delete(`/store/companies/${company.id}`, storeHeaders)
          .catch((e) => e);

        expect(response.status).toEqual(404);
      });
    });

    describe("GET /store/companies/:id/employees", () => {
      it("returns 403 to a customer who is not an employee", async () => {
        const company = await createCompanyWithBootstrapEmployee();
        const outsider = await createOutsider();

        const { response } = await api
          .get(`/store/companies/${company.id}/employees`, outsider.headers)
          .catch((e) => e);

        expect(response.status).toEqual(403);
      });
    });
  },
});
