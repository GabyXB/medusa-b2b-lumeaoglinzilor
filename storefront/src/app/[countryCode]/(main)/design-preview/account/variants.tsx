"use client"

import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import FilePlusIcon from "@/modules/common/icons/file-plus"
import MapPinIcon from "@/modules/common/icons/map-pin"
import PackageIcon from "@/modules/common/icons/package"
import UserIcon from "@/modules/common/icons/user"
import {
  BuildingStorefront,
  Check,
  Key,
  PencilSquare,
  Trash,
  XMark,
} from "@medusajs/icons"
import { Container, Text } from "@medusajs/ui"
import { useState } from "react"

/* ---------------------------------------------------------------------- */
/* Mock data — the real pages read this from `customer` / `orders`.        */
/* ---------------------------------------------------------------------- */

const customer = {
  first_name: "Andrei",
  last_name: "Popescu",
  email: "andrei.popescu@exemplu.ro",
  phone: "+40 722 123 456",
  memberSince: "august 2025",
  company: "Atelier Popescu SRL",
}

const orders = [
  { id: "#10482", date: "12 sep 2026", status: "Livrată", total: "459,00 RON" },
  { id: "#10431", date: "28 aug 2026", status: "În procesare", total: "129,00 RON" },
  { id: "#10390", date: "14 aug 2026", status: "Livrată", total: "899,00 RON" },
]

const stats = {
  orders: 7,
  pendingQuotes: 1,
  pendingApprovals: 2,
  addresses: 2,
}

const DevLabel = ({ n, name, hint }: { n: number; name: string; hint: string }) => (
  <div className="mb-4 flex flex-wrap items-baseline gap-3 border-b border-dashed border-gray-300 pb-2">
    <span className="rounded-full bg-gray-800 px-2.5 py-0.5 text-xs font-medium text-white">
      Varianta {n}
    </span>
    <span className="font-display text-lg text-lamp-ink">{name}</span>
    <span className="text-xs text-gray-500">{hint}</span>
  </div>
)

const SectionMarker = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-gray-400">
    {children}
  </p>
)

export default function AccountVariants() {
  return (
    <div className="w-full max-w-4xl mx-auto py-10 flex flex-col gap-y-20">
      <div className="lamp-panel bg-gray-100 p-4 text-sm text-gray-600">
        Pagină de previzualizare pentru alegerea structurii contului de client
        (Prezentare generală + Profil). Fiecare variantă pornește de la un
        tipar cunoscut de dashboard B2B, recolorat complet cu tokenii site-ului
        (brass/lamp, Marcellus/Geist). Date fictive — interacțiunile de
        editare sunt demonstrative, nu salvează. Comenzi/Oferte/Aprobări/
        Adrese/Companie rămân neschimbate până alegi o direcție; navigarea de
        mai jos e doar ca să vezi cum s-ar integra. Șterge ruta
        design-preview din cod după ce alegi.
      </div>

      <section>
        <DevLabel n={1} name="Panou lateral" hint="nav fixă în stânga, tip Stripe/Linear — contul ca panou de control" />
        <VariantSidebar />
      </section>

      <section>
        <DevLabel n={2} name="Extras de cont" hint="fără nav laterală, listă densă tip extras bancar — totul scanabil dintr-o privire" />
        <VariantLedger />
      </section>

      <section>
        <DevLabel n={3} name="Tablou de bord" hint="prima pagină e o grilă de carduri, tip Shopify — fiecare secțiune e o placă egală" />
        <VariantCards />
      </section>

      <section>
        <DevLabel n={4} name="Identitate" hint="antet personal + taburi orizontale — contul pornește de la om, nu de la formular" />
        <VariantIdentity />
      </section>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Variant 1 — persistent sidebar rail                                     */
/* ---------------------------------------------------------------------- */

function VariantSidebar() {
  const navItems = [
    { label: "Prezentare generală", icon: <PackageIcon size={18} />, active: true },
    { label: "Comenzi", icon: <PackageIcon size={18} /> },
    { label: "Oferte", icon: <FilePlusIcon size={18} /> },
    { label: "Aprobări", icon: <FilePlusIcon size={18} />, badge: stats.pendingApprovals },
    { label: "Adrese", icon: <MapPinIcon size={18} /> },
    { label: "Companie", icon: <BuildingStorefront /> },
    { label: "Profil", icon: <UserIcon size={18} /> },
  ]

  return (
    <div className="lamp-panel overflow-hidden flex flex-col small:flex-row">
      <div className="w-full small:w-56 shrink-0 bg-lamp-raised border-b small:border-b-0 small:border-r border-lamp-line p-3 flex flex-row small:flex-col gap-1 overflow-x-auto">
        {navItems.map((item) => (
          <div
            key={item.label}
            className={
              "flex items-center gap-2 px-3 py-2 rounded-[2px] text-sm whitespace-nowrap " +
              (item.active
                ? "bg-brass-tint text-brass-deep font-medium"
                : "text-lamp-muted")
            }
          >
            {item.icon}
            {item.label}
            {!!item.badge && (
              <span className="ml-auto bg-brass text-white text-[11px] px-1.5 rounded-full">
                {item.badge}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="flex-1 p-6 flex flex-col gap-y-8">
        <div>
          <SectionMarker>Prezentare generală</SectionMarker>
          <div className="grid grid-cols-3 gap-3 mb-6">
            <StatTile label="Comenzi" value={stats.orders} />
            <StatTile label="Oferte în așteptare" value={stats.pendingQuotes} />
            <StatTile label="Adrese salvate" value={stats.addresses} />
          </div>
          <span className="plate-label">Comenzi recente</span>
          <div className="mt-2 divide-y divide-lamp-line border border-lamp-line rounded-[2px]">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-lamp-ink font-medium">{o.id}</span>
                <span className="text-lamp-muted">{o.date}</span>
                <span className="text-lamp-muted">{o.status}</span>
                <span className="text-lamp-ink">{o.total}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionMarker>Profil</SectionMarker>
          <RowEditProfile />
        </div>
      </div>
    </div>
  )
}

const StatTile = ({ label, value }: { label: string; value: number }) => (
  <div className="border border-lamp-line rounded-[2px] p-3">
    <div className="font-display text-2xl text-lamp-ink leading-none">{value}</div>
    <div className="plate-label mt-1">{label}</div>
  </div>
)

function RowEditProfile() {
  const [editingField, setEditingField] = useState<string | null>(null)
  const [data, setData] = useState(customer)

  const Row = ({
    field,
    label,
    editable = true,
  }: {
    field: keyof typeof customer
    label: string
    editable?: boolean
  }) => {
    const isEditing = editingField === field
    return (
      <div className="flex items-center gap-4 px-4 py-3">
        <span className="plate-label w-24 shrink-0">{label}</span>
        {isEditing ? (
          <>
            <input
              autoFocus
              defaultValue={data[field] as string}
              onChange={(e) => setData((d) => ({ ...d, [field]: e.target.value }))}
              className="flex-1 rounded-[2px] border border-lamp-line bg-lamp-bg px-3 py-1.5 text-sm text-lamp-ink outline-none focus:border-brass"
            />
            <button onClick={() => setEditingField(null)} className="text-emerald-600 hover:text-emerald-700" aria-label="Salvează">
              <Check />
            </button>
            <button onClick={() => setEditingField(null)} className="text-lamp-muted hover:text-lamp-ink" aria-label="Anulează">
              <XMark />
            </button>
          </>
        ) : (
          <>
            <span className="flex-1 text-sm text-lamp-ink">{data[field]}</span>
            {editable && (
              <button onClick={() => setEditingField(field)} className="flex items-center gap-1 text-xs text-brass-deep hover:text-brass">
                <PencilSquare className="w-3.5 h-3.5" />
                Editează
              </button>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <div className="border border-lamp-line rounded-[2px] divide-y divide-lamp-line">
      <Row field="first_name" label="Prenume" />
      <Row field="last_name" label="Nume" />
      <Row field="email" label="Email" editable={false} />
      <Row field="phone" label="Telefon" />
      <div className="flex items-center gap-4 px-4 py-3">
        <span className="plate-label w-24 shrink-0">Parolă</span>
        <span className="flex-1 text-sm text-lamp-ink">••••••••••••••</span>
        <button className="text-xs text-brass-deep hover:text-brass flex items-center gap-1">
          <Key className="w-3.5 h-3.5" />
          Schimbă parola
        </button>
      </div>
      <div className="px-4 py-3">
        <button className="text-xs text-red-600 hover:text-red-700 underline underline-offset-2">
          Șterge contul
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------- */
/* Variant 2 — dense ledger, top tabs instead of a sidebar                 */
/* ---------------------------------------------------------------------- */

function VariantLedger() {
  return (
    <Container className="p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-lamp-line">
        <div>
          <Text className="text-sm text-lamp-ink font-medium">
            {customer.first_name} {customer.last_name}
          </Text>
          <Text className="text-xs text-lamp-muted">{customer.email}</Text>
        </div>
        <Text className="text-xs text-lamp-muted">Membru din {customer.memberSince}</Text>
      </div>

      <div className="flex gap-6 px-5 border-b border-lamp-line">
        <span className="py-3 text-sm font-medium text-lamp-ink border-b-2 border-brass">
          Prezentare generală
        </span>
        <span className="py-3 text-sm text-lamp-muted">Profil</span>
      </div>

      <div className="p-5">
        <SectionMarker>Rezumat</SectionMarker>
        <div className="flex gap-8 mb-5 text-sm">
          <span className="text-lamp-ink">
            <strong>{stats.orders}</strong> comenzi
          </span>
          <span className="text-lamp-ink">
            <strong>{stats.pendingQuotes}</strong> ofertă în așteptare
          </span>
          <span className="text-lamp-ink">
            <strong>{stats.addresses}</strong> adrese salvate
          </span>
        </div>

        <span className="plate-label">Comenzi recente</span>
        <table className="w-full mt-2 text-sm">
          <thead>
            <tr className="text-left text-lamp-muted border-b border-lamp-line">
              <th className="font-normal py-2">Comandă</th>
              <th className="font-normal py-2">Dată</th>
              <th className="font-normal py-2">Status</th>
              <th className="font-normal py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-lamp-line last:border-0">
                <td className="py-2.5 text-lamp-ink font-medium">{o.id}</td>
                <td className="py-2.5 text-lamp-muted">{o.date}</td>
                <td className="py-2.5 text-lamp-muted">{o.status}</td>
                <td className="py-2.5 text-lamp-ink text-right tabular-nums">{o.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-lamp-line p-5">
        <SectionMarker>Profil</SectionMarker>
        <div className="text-sm">
          {(
            [
              ["Prenume", customer.first_name],
              ["Nume", customer.last_name],
              ["Email", customer.email],
              ["Telefon", customer.phone],
              ["Parolă", "••••••••••••••"],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-lamp-line last:border-0">
              <span className="text-lamp-muted">{label}</span>
              <span className="text-lamp-ink">{value}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-3">
          <button className="text-xs text-red-600 hover:text-red-700 underline underline-offset-2">
            Șterge contul
          </button>
          <Button variant="secondary" className="h-8 text-xs">
            Editează
          </Button>
        </div>
      </div>
    </Container>
  )
}

/* ---------------------------------------------------------------------- */
/* Variant 3 — the overview IS a grid of equal-weight cards                 */
/* ---------------------------------------------------------------------- */

function VariantCards() {
  const tiles = [
    { label: "Comenzi", value: stats.orders, icon: <PackageIcon size={20} /> },
    { label: "Oferte în așteptare", value: stats.pendingQuotes, icon: <FilePlusIcon size={20} /> },
    { label: "Aprobări în așteptare", value: stats.pendingApprovals, icon: <FilePlusIcon size={20} /> },
    { label: "Adrese salvate", value: stats.addresses, icon: <MapPinIcon size={20} /> },
    { label: "Companie", value: customer.company, icon: <BuildingStorefront /> },
    { label: "Profil", value: "Date + securitate", icon: <UserIcon size={20} /> },
  ]

  return (
    <div className="flex flex-col gap-y-6">
      <div>
        <SectionMarker>Prezentare generală</SectionMarker>
        <div className="grid grid-cols-2 small:grid-cols-3 gap-3">
          {tiles.map((tile) => (
            <div key={tile.label} className="lamp-panel p-4 flex flex-col gap-y-3 hover:border-brass transition-colors">
              <div className="text-brass-deep">{tile.icon}</div>
              <div>
                <div className="font-display text-xl text-lamp-ink leading-tight">
                  {tile.value}
                </div>
                <div className="plate-label mt-1">{tile.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <SectionMarker>Profil</SectionMarker>
        <div className="flex flex-col gap-y-3">
          <div className="lamp-panel p-4">
            <div className="flex items-center gap-2 mb-3">
              <UserIcon size={16} />
              <span className="plate-label">Date personale</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field label="Prenume" value={customer.first_name} />
              <Field label="Nume" value={customer.last_name} />
              <Field label="Email" value={customer.email} />
              <Field label="Telefon" value={customer.phone} />
            </div>
            <div className="flex justify-end mt-3">
              <Button variant="secondary" className="h-8 text-xs">Editează</Button>
            </div>
          </div>

          <div className="lamp-panel p-4">
            <div className="flex items-center gap-2 mb-3">
              <Key className="w-4 h-4" />
              <span className="plate-label">Securitate</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-lamp-ink">••••••••••••••</span>
              <Button variant="secondary" className="h-8 text-xs">Schimbă parola</Button>
            </div>
          </div>

          <div className="lamp-panel p-4 border-t-2 !border-t-red-300">
            <div className="flex items-center gap-2 mb-3">
              <Trash className="w-4 h-4 text-red-600" />
              <span className="plate-label text-red-700">Zonă periculoasă</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-lamp-muted max-w-xs">
                Contul tău va fi șters definitiv, fără posibilitate de recuperare.
              </span>
              <Button variant="secondary" className="h-8 text-xs !border-red-400 !text-red-600 hover:!bg-red-50">
                Șterge contul
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const Field = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-y-0.5">
    <span className="text-lamp-muted text-xs">{label}</span>
    <span className="text-lamp-ink">{value}</span>
  </div>
)

/* ---------------------------------------------------------------------- */
/* Variant 4 — identity header + horizontal tabs, always-open form          */
/* ---------------------------------------------------------------------- */

function VariantIdentity() {
  const initials = `${customer.first_name[0]}${customer.last_name[0]}`
  const [data, setData] = useState(customer)
  const [dirty, setDirty] = useState(false)

  const onChange = (field: keyof typeof customer, value: string) => {
    setData((d) => ({ ...d, [field]: value }))
    setDirty(true)
  }

  return (
    <div className="lamp-panel overflow-hidden">
      <div className="flex items-center gap-4 p-5 border-b border-lamp-line">
        <div className="w-14 h-14 shrink-0 rounded-full bg-brass flex items-center justify-center">
          <span className="font-display text-lg text-white">{initials}</span>
        </div>
        <div className="flex-1">
          <Text className="font-display text-xl text-lamp-ink leading-tight">
            {customer.first_name} {customer.last_name}
          </Text>
          <Text className="text-sm text-lamp-muted">{customer.email}</Text>
        </div>
        <Text className="text-xs text-lamp-muted whitespace-nowrap hidden small:block">
          Membru din {customer.memberSince}
        </Text>
      </div>

      <div className="flex gap-6 px-5 border-b border-lamp-line overflow-x-auto">
        {["Prezentare generală", "Profil", "Comenzi", "Oferte", "Adrese", "Companie"].map(
          (tab, i) => (
            <span
              key={tab}
              className={
                "py-3 text-sm whitespace-nowrap " +
                (i === 0
                  ? "text-lamp-ink font-medium border-b-2 border-brass"
                  : "text-lamp-muted")
              }
            >
              {tab}
            </span>
          )
        )}
      </div>

      <div className="grid grid-cols-1 small:grid-cols-3 gap-6 p-5">
        <div className="small:col-span-2">
          <span className="plate-label">Activitate recentă</span>
          <div className="mt-2 divide-y divide-lamp-line">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-lamp-ink font-medium">{o.id}</span>
                <span className="text-lamp-muted">{o.date}</span>
                <span className="text-lamp-muted">{o.status}</span>
                <span className="text-lamp-ink">{o.total}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <span className="plate-label">Rezumat</span>
          <div className="mt-2 flex flex-col gap-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-lamp-muted">Adrese salvate</span>
              <span className="text-lamp-ink">{stats.addresses}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-lamp-muted">Oferte în așteptare</span>
              <span className="text-lamp-ink">{stats.pendingQuotes}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-lamp-line p-5">
        <span className="plate-label">Profil</span>
        <div className="grid grid-cols-2 gap-4 mt-3">
          <Input label="Prenume" name="first_name" value={data.first_name} onChange={(e) => onChange("first_name", e.target.value)} />
          <Input label="Nume" name="last_name" value={data.last_name} onChange={(e) => onChange("last_name", e.target.value)} />
          <Input label="Email" name="email" value={data.email} disabled />
          <Input label="Telefon" name="phone" value={data.phone} onChange={(e) => onChange("phone", e.target.value)} />
        </div>
        {dirty && (
          <div className="flex items-center justify-between bg-lamp-raised px-4 py-3 mt-3 rounded-[2px]">
            <Text className="text-sm text-lamp-muted">Ai modificări nesalvate.</Text>
            <div className="flex gap-2">
              <Button variant="secondary" className="h-9 text-sm" onClick={() => { setData(customer); setDirty(false) }}>
                Anulează
              </Button>
              <Button variant="primary" className="h-9 text-sm" onClick={() => setDirty(false)}>
                Salvează
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-lamp-line">
          <div>
            <Text className="text-sm text-lamp-ink">Parolă</Text>
            <Text className="text-xs text-lamp-muted">••••••••••••••</Text>
          </div>
          <button className="text-xs text-brass-deep hover:text-brass">Schimbă parola</button>
        </div>
        <div className="mt-3">
          <button className="text-xs text-red-600 hover:text-red-700 underline underline-offset-2">
            Șterge contul
          </button>
        </div>
      </div>
    </div>
  )
}
