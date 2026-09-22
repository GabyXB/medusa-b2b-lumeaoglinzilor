import { defineRouteConfig } from "@medusajs/admin-sdk";
import { DocumentText } from "@medusajs/icons";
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

type LegalPage = {
  id: string;
  handle: string;
  title_ro: string;
  title_en: string;
  content_ro: string;
  content_en: string;
  is_published: boolean;
  updated_at: string;
};

const LABELS: Record<string, string> = {
  terms: "Termeni și Condiții",
  gdpr: "Politica de confidențialitate (GDPR)",
  cookies: "Politică de cookie-uri",
};

const PageEditor = ({ page }: { page: LegalPage }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(page);

  useEffect(() => {
    setForm(page);
  }, [page]);

  const mutation = useMutation({
    mutationFn: (body: Partial<LegalPage>) =>
      sdk.client.fetch(`/admin/legal-pages/${page.handle}`, {
        method: "POST",
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal-pages"] });
      toast.success("Pagină salvată");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Salvarea a eșuat");
    },
  });

  const field = (key: keyof LegalPage) => ({
    value: form[key] as string,
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <Container className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <Heading level="h2">{LABELS[page.handle] ?? page.handle}</Heading>
        <div className="flex items-center gap-2">
          <Label htmlFor={`pub-${page.handle}`} className="text-ui-fg-subtle">
            Publicată
          </Label>
          <Switch
            id={`pub-${page.handle}`}
            checked={form.is_published}
            onCheckedChange={(v) =>
              setForm((f) => ({ ...f, is_published: v }))
            }
          />
        </div>
      </div>

      <Text size="small" leading="compact" className="text-ui-fg-subtle">
        Conținutul se scrie în format Markdown (# titlu, ## subtitlu, - listă,
        [text](/link)). Se afișează pe storefront la /terms-of-sale,
        /privacy-policy și /cookie-policy, în funcție de limba aleasă de
        vizitator.
      </Text>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Titlu (RO)</Label>
          <Input {...field("title_ro")} />
          <Label>Conținut (RO) — Markdown</Label>
          <Textarea rows={18} {...field("content_ro")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Titlu (EN)</Label>
          <Input {...field("title_en")} />
          <Label>Conținut (EN) — Markdown</Label>
          <Textarea rows={18} {...field("content_en")} />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Text size="xsmall" className="text-ui-fg-muted">
          Ultima modificare:{" "}
          {new Date(page.updated_at).toLocaleString("ro-RO")}
        </Text>
        <Button
          size="small"
          onClick={() =>
            mutation.mutate({
              title_ro: form.title_ro,
              title_en: form.title_en,
              content_ro: form.content_ro,
              content_en: form.content_en,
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
  );
};

const LegalPagesPage = () => {
  const { data, isPending } = useQuery({
    queryKey: ["legal-pages"],
    queryFn: () =>
      sdk.client.fetch<{ legal_pages: LegalPage[] }>("/admin/legal-pages"),
  });

  return (
    <div className="flex flex-col gap-4">
      <Container className="p-6">
        <Heading>Pagini legale</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Editează textul paginilor „Termeni și Condiții", „Politica de
          confidențialitate" și „Politică de cookie-uri" afișate pe magazin.
        </Text>
      </Container>

      {isPending && (
        <Container className="p-6">
          <Text>Se încarcă…</Text>
        </Container>
      )}

      {data?.legal_pages
        ?.slice()
        .sort((a, b) => a.handle.localeCompare(b.handle))
        .map((page) => (
          <PageEditor key={page.id} page={page} />
        ))}

      {!isPending && !data?.legal_pages?.length && (
        <Container className="p-6">
          <Text className="text-ui-fg-subtle">
            Nu există pagini. Rulează scriptul{" "}
            <code>pnpm medusa exec ./src/scripts/seed-legal-pages.ts</code> în
            folderul backend.
          </Text>
        </Container>
      )}

      <Toaster />
    </div>
  );
};

export const config = defineRouteConfig({
  label: "Pagini legale",
  icon: DocumentText,
});

export default LegalPagesPage;
