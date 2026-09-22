import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import {
  Button,
  Container,
  Drawer,
  Heading,
  Input,
  Label,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../lib/client";
import { PASSWORD_ERROR_RO, isValidPassword } from "../../lib/password-policy";

const useSendResetPassword = (customerId: string) => {
  return useMutation({
    mutationFn: () =>
      sdk.client.fetch(`/admin/customers/${customerId}/send-reset-password`, {
        method: "POST",
      }),
  });
};

const useChangeEmail = (customerId: string) => {
  return useMutation({
    mutationFn: (email: string) =>
      sdk.client.fetch(`/admin/customers/${customerId}/change-email`, {
        method: "POST",
        body: { email },
      }),
  });
};

const useSetPassword = (customerId: string) => {
  return useMutation({
    mutationFn: (password: string) =>
      sdk.client.fetch(`/admin/customers/${customerId}/set-password`, {
        method: "POST",
        body: { password },
      }),
  });
};

const ChangeEmailDrawer = ({
  customer,
  open,
  onOpenChange,
}: {
  customer: HttpTypes.AdminCustomer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [email, setEmail] = useState(customer.email);
  const [error, setError] = useState<string | undefined>();
  const queryClient = useQueryClient();
  const changeEmail = useChangeEmail(customer.id);

  const handleSubmit = () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Introduceți un email valid.");
      return;
    }

    changeEmail.mutate(email, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["customer", customer.id] });
        toast.success("Email actualizat", {
          description:
            "Emailul a fost schimbat. Un link de setare a parolei a fost trimis clientului la noua adresă.",
        });
        onOpenChange(false);
      },
      onError: (err: Error) => {
        toast.error("Eroare", { description: err.message });
      },
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Schimbă emailul clientului</Drawer.Title>
        </Drawer.Header>
        <Drawer.Body className="flex-1 overflow-auto p-4">
          <div className="flex flex-col gap-y-4">
            <div className="flex flex-col gap-y-2">
              <Label>Email nou</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(undefined);
                }}
              />
              {error && (
                <Text size="small" className="text-ui-fg-error">
                  {error}
                </Text>
              )}
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              După schimbare, clientul va primi un email la noua adresă
              pentru a-și seta o parolă nouă.
            </Text>
          </div>
        </Drawer.Body>
        <Drawer.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <Drawer.Close asChild>
              <Button
                size="small"
                variant="secondary"
                disabled={changeEmail.isPending}
              >
                Anulează
              </Button>
            </Drawer.Close>
            <Button
              size="small"
              onClick={handleSubmit}
              isLoading={changeEmail.isPending}
            >
              Salvează
            </Button>
          </div>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
};

const SetPasswordDrawer = ({
  customer,
  open,
  onOpenChange,
}: {
  customer: HttpTypes.AdminCustomer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const setPasswordMutation = useSetPassword(customer.id);

  const handleSubmit = () => {
    if (!isValidPassword(password)) {
      setError(PASSWORD_ERROR_RO);
      return;
    }
    if (password.trim().toLowerCase() === customer.email?.trim().toLowerCase()) {
      setError("Parola nu poate fi identică cu adresa de email.");
      return;
    }

    setPasswordMutation.mutate(password, {
      onSuccess: () => {
        toast.success("Parolă actualizată", {
          description:
            "Clientul se poate autentifica de acum cu noua parolă.",
        });
        setPassword("");
        onOpenChange(false);
      },
      onError: (err: Error) => {
        toast.error("Eroare", { description: err.message });
      },
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Setează o parolă nouă</Drawer.Title>
        </Drawer.Header>
        <Drawer.Body className="flex-1 overflow-auto p-4">
          <div className="flex flex-col gap-y-4">
            <div className="flex flex-col gap-y-2">
              <Label>Parolă nouă</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(undefined);
                }}
              />
              <Text size="small" className="text-ui-fg-subtle">
                {PASSWORD_ERROR_RO}
              </Text>
              {error && (
                <Text size="small" className="text-ui-fg-error">
                  {error}
                </Text>
              )}
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              Parola va fi setată direct, fără confirmare din partea
              clientului. Folosiți doar dacă clientul v-a contactat pentru
              suport.
            </Text>
          </div>
        </Drawer.Body>
        <Drawer.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <Drawer.Close asChild>
              <Button
                size="small"
                variant="secondary"
                disabled={setPasswordMutation.isPending}
              >
                Anulează
              </Button>
            </Drawer.Close>
            <Button
              size="small"
              onClick={handleSubmit}
              isLoading={setPasswordMutation.isPending}
            >
              Salvează
            </Button>
          </div>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
};

const CustomerAccountActionsWidget = ({
  data: customer,
}: DetailWidgetProps<HttpTypes.AdminCustomer>) => {
  const [emailDrawerOpen, setEmailDrawerOpen] = useState(false);
  const [passwordDrawerOpen, setPasswordDrawerOpen] = useState(false);
  const sendResetPassword = useSendResetPassword(customer.id);

  const handleSendResetPassword = () => {
    sendResetPassword.mutate(undefined, {
      onSuccess: () => {
        toast.success("Email trimis", {
          description: `Un email de resetare a parolei a fost trimis către ${customer.email}.`,
        });
      },
      onError: (error: Error) => {
        toast.error("Eroare", {
          description: error.message,
        });
      },
    });
  };

  return (
    <Container className="flex flex-col p-0 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Heading level="h2">Cont client</Heading>
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          Trimite un email clientului pentru a-și reseta parola contului.
        </Text>
        <Button
          size="small"
          variant="secondary"
          disabled={sendResetPassword.isPending}
          isLoading={sendResetPassword.isPending}
          onClick={handleSendResetPassword}
        >
          Trimite email resetare parolă
        </Button>
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          Schimbă adresa de email folosită pentru autentificare.
        </Text>
        <Button
          size="small"
          variant="secondary"
          onClick={() => setEmailDrawerOpen(true)}
        >
          Schimbă email
        </Button>
      </div>

      <div className="flex items-center justify-between px-6 py-4">
        <Text size="small" leading="compact" className="text-ui-fg-subtle">
          Setează direct o parolă nouă pentru client.
        </Text>
        <Button
          size="small"
          variant="secondary"
          onClick={() => setPasswordDrawerOpen(true)}
        >
          Setează parolă
        </Button>
      </div>

      <ChangeEmailDrawer
        customer={customer}
        open={emailDrawerOpen}
        onOpenChange={setEmailDrawerOpen}
      />
      <SetPasswordDrawer
        customer={customer}
        open={passwordDrawerOpen}
        onOpenChange={setPasswordDrawerOpen}
      />
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "customer.details",
});

export default CustomerAccountActionsWidget;
