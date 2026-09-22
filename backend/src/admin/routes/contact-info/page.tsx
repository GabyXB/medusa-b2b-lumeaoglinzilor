import { defineRouteConfig } from "@medusajs/admin-sdk";
import { MapPin } from "@medusajs/icons";
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Switch,
  Text,
  Textarea,
  Toaster,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sdk } from "../../lib/client";

type ContactInfo = {
  id: string;
  handle: string;
  facebook_url: string;
  instagram_url: string;
  address: string;
  google_maps_url: string;
  phone: string;
  email: string;
  hours_ro: string;
  hours_en: string;
  intro_ro: string;
  intro_en: string;
  is_published: boolean;
  updated_at: string;
};

const ContactInfoPage = () => {
  const queryClient = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ["contact-info"],
    queryFn: () =>
      sdk.client.fetch<{ contact_info: ContactInfo }>("/admin/contact-info"),
  });

  const [form, setForm] = useState<ContactInfo | null>(null);

  useEffect(() => {
    if (data?.contact_info) {
      setForm(data.contact_info);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: (body: Partial<ContactInfo>) =>
      sdk.client.fetch("/admin/contact-info", {
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact-info"] });
      toast.success("Date de contact salvate");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Salvarea a eșuat");
    },
  });

  const field = (key: keyof ContactInfo) => ({
    value: (form?.[key] as string) ?? "",
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) =>
      setForm((f) => (f ? { ...f, [key]: e.target.value } : f)),
  });

  return (
    <div className="flex flex-col gap-4">
      <Container className="p-6">
        <Heading>Date de contact</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Link-urile sociale, adresa și programul afișate în footer și pe
          pagina /contact.
        </Text>
      </Container>

      {isPending && (
        <Container className="p-6">
          <Text>Se încarcă…</Text>
        </Container>
      )}

      {form && (
        <Container className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <Heading level="h2">Contact</Heading>
            <div className="flex items-center gap-2">
              <Label htmlFor="contact-published" className="text-ui-fg-subtle">
                Publicat
              </Label>
              <Switch
                id="contact-published"
                checked={form.is_published}
                onCheckedChange={(v) =>
                  setForm((f) => (f ? { ...f, is_published: v } : f))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Link pagină Facebook</Label>
              <Input
                placeholder="https://facebook.com/numele-paginii"
                {...field("facebook_url")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Link pagină Instagram</Label>
              <Input
                placeholder="https://instagram.com/numele-contului"
                {...field("instagram_url")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Adresă (text afișat)</Label>
              <Input {...field("address")} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Link Google Maps (deschide la click pe adresă)</Label>
              <Input
                placeholder="https://maps.app.goo.gl/..."
                {...field("google_maps_url")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Telefon</Label>
              <Input {...field("phone")} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Email</Label>
              <Input {...field("email")} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Program (RO)</Label>
              <Input
                placeholder="Luni - Vineri, 09:00 - 17:00"
                {...field("hours_ro")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Program (EN)</Label>
              <Input
                placeholder="Mon - Fri, 9:00 - 17:00"
                {...field("hours_en")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Text introductiv pagină /contact (RO)</Label>
              <Textarea rows={4} {...field("intro_ro")} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Text introductiv pagină /contact (EN)</Label>
              <Textarea rows={4} {...field("intro_en")} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Text size="xsmall" className="text-ui-fg-muted">
              Ultima modificare:{" "}
              {new Date(form.updated_at).toLocaleString("ro-RO")}
            </Text>
            <Button
              size="small"
              onClick={() =>
                mutation.mutate({
                  facebook_url: form.facebook_url,
                  instagram_url: form.instagram_url,
                  address: form.address,
                  google_maps_url: form.google_maps_url,
                  phone: form.phone,
                  email: form.email,
                  hours_ro: form.hours_ro,
                  hours_en: form.hours_en,
                  intro_ro: form.intro_ro,
                  intro_en: form.intro_en,
                  is_published: form.is_published,
                })
              }
              disabled={mutation.isPending}
              isLoading={mutation.isPending}
            >
              Salvează
            </Button>
          </div>
        </Container>
      )}

      <Toaster />
    </div>
  );
};

export const config = defineRouteConfig({
  label: "Date de contact",
  icon: MapPin,
});

export default ContactInfoPage;
