import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  FileDown,
  FileText,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminShell";
import { Empty, InboxError, Pill, Toolbar } from "@/components/admin/Inbox";
import { InvoicePaper, PAPER_W } from "@/components/admin/invoice/InvoicePaper";
import { SkeletonRows } from "@/components/lb/Skeleton";
import { useRooms, useSite } from "@/cms/hooks";
import { listEnquiries, listOrders, matches, type EnquiryRow, type OrderRow } from "@/cms/inbox";
import {
  deleteInvoice,
  listClients,
  listInvoices,
  proposeNumber,
  saveClient,
  saveInvoice,
  type ClientRow,
  type InvoiceRow,
} from "@/cms/invoices";
import {
  INDIAN_STATES,
  INVOICE_STATUSES,
  blankInvoice,
  computeInvoice,
  fromBooking,
  fromOrder,
  isoDate,
  longDate,
  money,
  newItem,
  taxModeFor,
  type InvoiceBusiness,
  type InvoiceDoc,
  type InvoiceStatus,
  type LineItem,
} from "@/lib/invoice";
import { exportDocx, exportPdf } from "@/lib/invoice-export";
import { parseRate } from "@/lib/rates";
import { useToast } from "@/lib/toast";

export const Route = createFileRoute("/admin/invoices")({
  component: Invoices,
});

/**
 * Invoices: a list of every invoice the house has issued, and an editor
 * with the printed page live beside the form.
 *
 * The page on the right is the document — the PDF is a picture of it — so
 * there is no "preview mode" that could drift from what is sent. Saved to
 * `invoices` (admin-only); payment details and the house GSTIN are
 * remembered on this device so each new invoice starts with them filled.
 */

type Tab = InvoiceStatus | "all";
const DEFAULTS_KEY = "lb-invoice-defaults";

const labelCls = "font-ui text-[10px] font-bold uppercase tracking-[0.18em] text-mute";
const inputCls =
  "h-11 w-full border-b border-line bg-transparent font-ui text-[14px] text-text outline-none transition-colors duration-300 focus:border-acid-type placeholder:text-[color:var(--placeholder)]";
const btn =
  "flex h-10 min-w-0 items-center justify-center gap-2 border border-line px-2 sm:px-4 font-ui text-[11px] font-bold uppercase tracking-[0.1em] text-text transition-colors duration-300 hover:border-acid-type disabled:opacity-40";
const btnAcid =
  "flex h-10 min-w-0 items-center justify-center gap-2 bg-acid px-2 sm:px-5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-accent-text transition-colors duration-300 hover:bg-acid-dim disabled:opacity-50";

function loadDefaults(): Pick<InvoiceDoc, "payment" | "sellerGstin" | "terms"> | null {
  try {
    const raw = localStorage.getItem(DEFAULTS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Invoices() {
  const site = useSite();
  const toast = useToast();
  const [rows, setRows] = useState<InvoiceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ doc: InvoiceDoc; id?: string } | null>(null);

  const business: InvoiceBusiness = useMemo(
    () => ({
      name: site.name || "Limon Bandit",
      address: site.address ?? [],
      email: site.email || "admin@limonbandit.store",
      phone: site.phone ?? "",
      url: site.url || "https://limonbandit.store",
      gstin: "",
    }),
    [site],
  );

  const reload = useCallback(() => {
    void listInvoices().then((r) => (r.ok ? (setRows(r.data), setError(null)) : setError(r.error)));
  }, []);
  useEffect(reload, [reload]);

  const startNew = async (seed?: Partial<InvoiceDoc>) => {
    const today = isoDate(new Date());
    const number = await proposeNumber(
      new Date().getFullYear(),
      (rows ?? []).map((r) => r.number),
    );
    const base = blankInvoice(number, today);
    const d = loadDefaults();
    setEditing({
      doc: {
        ...base,
        ...(d ?? {}),
        ...seed,
        number,
        issueDate: today,
        dueDate: base.dueDate,
        status: "draft",
      },
    });
  };

  const counts = useMemo(() => {
    const c = { all: rows?.length ?? 0, draft: 0, sent: 0, paid: 0 };
    for (const r of rows ?? []) c[r.status]++;
    return c;
  }, [rows]);

  const shown = useMemo(
    () =>
      (rows ?? []).filter(
        (r) =>
          (tab === "all" || r.status === tab) &&
          matches(
            query,
            r.number,
            r.client_name,
            r.client_email ?? "",
            r.source ?? "",
            String(r.total_inr),
          ),
      ),
    [rows, tab, query],
  );

  const outstanding = useMemo(
    () => (rows ?? []).filter((r) => r.status === "sent").reduce((s, r) => s + r.total_inr, 0),
    [rows],
  );

  if (editing) {
    return (
      <Editor
        key={editing.id ?? editing.doc.number}
        initial={editing.doc}
        id={editing.id}
        business={business}
        knownNumbers={(rows ?? []).map((r) => r.number)}
        onClose={() => {
          setEditing(null);
          reload();
        }}
        onSaved={(row) => {
          setRows((rs) => {
            const list = rs ?? [];
            return list.some((r) => r.id === row.id)
              ? list.map((r) => (r.id === row.id ? row : r))
              : [row, ...list];
          });
          setEditing({ doc: row.doc, id: row.id });
        }}
      />
    );
  }

  return (
    <>
      <AdminHeading
        title="Invoices"
        standfirst="Bill a session, an order or anything else. GST worked out, numbered in sequence, and exported as PDF or Word in the house style."
        aside={
          <button type="button" className={btnAcid} onClick={() => void startNew()}>
            <Plus size={14} aria-hidden="true" /> New invoice
          </button>
        }
      />

      {error ? (
        <InboxError message={error} />
      ) : rows === null ? (
        <SkeletonRows rows={5} label="the invoices" />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            <Stat k="Invoices" v={String(counts.all)} />
            <Stat k="Drafts" v={String(counts.draft)} />
            <Stat k="Awaiting payment" v={money(outstanding)} />
            <Stat k="Paid" v={String(counts.paid)} />
          </div>
          <Toolbar<Tab>
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "draft", label: "Draft", count: counts.draft },
              { id: "sent", label: "Sent", count: counts.sent },
              { id: "paid", label: "Paid", count: counts.paid },
            ]}
            tab={tab}
            onTab={setTab}
            query={query}
            onQuery={setQuery}
            placeholder="Number, client, email, amount"
          />
          {shown.length === 0 ? (
            <Empty>
              {rows.length === 0
                ? "No invoices yet. Start one with New invoice."
                : "Nothing matches that search."}
            </Empty>
          ) : (
            <ul className="divide-y divide-line border border-line">
              {shown.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 hover:bg-surface-raised"
                >
                  <button
                    type="button"
                    onClick={() => setEditing({ doc: r.doc, id: r.id })}
                    className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-6 gap-y-1 text-left"
                  >
                    <span className="font-display text-[15px] font-bold tracking-[-0.01em] text-text">
                      {r.number}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-ui text-[14px] text-text">
                      {r.client_name || "—"}
                    </span>
                    <span className="font-ui text-[12px] text-mute">{longDate(r.issue_date)}</span>
                    <span className="tnum font-ui text-[14px] font-semibold text-text">
                      {money(r.total_inr)}
                    </span>
                  </button>
                  <Pill tone={r.status === "paid" ? "acid" : r.status === "sent" ? "text" : "mute"}>
                    {r.status}
                  </Pill>
                  <div className="flex gap-1">
                    <IconBtn
                      label={`Duplicate ${r.number}`}
                      onClick={() =>
                        void startNew({
                          ...r.doc,
                          items: r.doc.items.map((i) => ({ ...i, id: newItem().id })),
                          source: undefined,
                        })
                      }
                    >
                      <Copy size={14} />
                    </IconBtn>
                    <IconBtn
                      label={`Delete ${r.number}`}
                      onClick={async () => {
                        if (!window.confirm(`Delete ${r.number}? This cannot be undone.`)) return;
                        const res = await deleteInvoice(r.id);
                        if (!res.ok) return toast.error(res.error);
                        setRows((rs) => (rs ?? []).filter((x) => x.id !== r.id));
                        toast.ok(`${r.number} deleted.`);
                      }}
                    >
                      <Trash2 size={14} />
                    </IconBtn>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

/* ====================================================================== */

function Editor({
  initial,
  id,
  business,
  knownNumbers,
  onClose,
  onSaved,
}: {
  initial: InvoiceDoc;
  id?: string;
  business: InvoiceBusiness;
  knownNumbers: string[];
  onClose: () => void;
  onSaved: (row: InvoiceRow) => void;
}) {
  const toast = useToast();
  const rooms = useRooms();
  const [doc, setDoc] = useState<InvoiceDoc>(initial);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "pdf" | "docx">(null);
  const [pane, setPane] = useState<"form" | "preview">("form");
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [bookings, setBookings] = useState<EnquiryRow[]>([]);
  const paperRef = useRef<HTMLDivElement>(null);
  const totals = computeInvoice(doc);

  useEffect(() => {
    void listClients().then((r) => r.ok && setClients(r.data));
    void listOrders().then((r) => r.ok && setOrders(r.data));
    void listEnquiries().then(
      (r) => r.ok && setBookings(r.data.filter((e) => e.intent === "booking")),
    );
  }, []);

  /* warn before leaving with unsaved edits */
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (patch: Partial<InvoiceDoc>) => {
    setDoc((d) => ({ ...d, ...patch }));
    setDirty(true);
  };
  const setClient = (patch: Partial<InvoiceDoc["client"]>) =>
    set({ client: { ...doc.client, ...patch } });
  const setItem = (i: number, patch: Partial<LineItem>) =>
    set({ items: doc.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) });
  const moveItem = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= doc.items.length) return;
    const items = [...doc.items];
    [items[i], items[j]] = [items[j], items[i]];
    set({ items });
  };

  const roomRates = useMemo(
    () => rooms.map((r) => ({ name: r.name, rate: parseRate(r.rate)?.amount })),
    [rooms],
  );

  const save = async (status?: InvoiceStatus) => {
    if (!doc.number.trim()) return toast.error("Give the invoice a number first.");
    setBusy("save");
    const next = status ? { ...doc, status } : doc;
    const res = await saveInvoice(next, id);
    setBusy(null);
    if (!res.ok) return toast.error(res.error);
    try {
      localStorage.setItem(
        DEFAULTS_KEY,
        JSON.stringify({ payment: next.payment, sellerGstin: next.sellerGstin, terms: next.terms }),
      );
    } catch {
      /* private mode: defaults just won't stick */
    }
    setDirty(false);
    toast.ok(`${res.data.number} saved${status ? ` as ${status}` : ""}.`);
    onSaved(res.data);
  };

  const fileBase = `${doc.number}${doc.client.company || doc.client.name ? `-${(doc.client.company || doc.client.name).replace(/[^\w]+/g, "-")}` : ""}`;

  const pdf = async () => {
    if (!paperRef.current) return;
    setBusy("pdf");
    try {
      await exportPdf(paperRef.current, `${fileBase}.pdf`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not make the PDF.");
    }
    setBusy(null);
  };
  const docx = async () => {
    setBusy("docx");
    try {
      await exportDocx(doc, business, `${fileBase}.docx`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not make the Word file.");
    }
    setBusy(null);
  };

  const prefillOrder = (o: OrderRow) => {
    const p = fromOrder(o);
    set({ ...p });
    toast.info(
      `Filled from order ${o.reference}. Check the GST rate — shop prices may already include tax.`,
    );
  };
  const prefillBooking = (e: EnquiryRow) => {
    const p = fromBooking(e, roomRates);
    set({ ...p, taxMode: taxModeFor(p.client.state) });
    toast.info(`Filled from booking ${e.reference}. Check the hours and rate.`);
  };

  const savedClient = clients.find(
    (c) =>
      c.name === doc.client.name &&
      c.email === doc.client.email &&
      c.company === doc.client.company,
  );

  return (
    <>
      {/* action bar */}
      <div className="sticky top-[57px] z-20 -mx-4 mb-6 flex flex-wrap items-center sm:flex-nowrap gap-2 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur lg:top-0 lg:-mx-10 lg:px-10">
        <button
          type="button"
          className={btn}
          onClick={() => {
            if (dirty && !window.confirm("Leave without saving your changes?")) return;
            onClose();
          }}
        >
          <ArrowLeft size={14} aria-hidden="true" />{" "}
          <span className="hidden sm:inline">Invoices</span>
        </button>
        <div className="mr-auto min-w-0 flex-1 px-2">
          <p className="truncate font-display text-[17px] font-extrabold uppercase leading-none tracking-[-0.02em] text-text">
            {doc.number || "Untitled"}
          </p>
          <p className="mt-1 font-ui text-[11px] text-mute">
            {money(totals.total)} · {dirty ? "Unsaved changes" : id ? "Saved" : "Not saved yet"}
          </p>
        </div>
        <div className="grid w-full grid-cols-[1.25fr_1fr_1fr_1fr] gap-2 sm:flex sm:w-auto">
          <label className="sr-only" htmlFor="inv-status">
            Status
          </label>
          <select
            id="inv-status"
            value={doc.status}
            onChange={(e) => set({ status: e.target.value as InvoiceStatus })}
            className="h-10 min-w-0 border border-line bg-surface-deep px-2 font-ui text-[11px] font-bold uppercase tracking-[0.02em] sm:px-3 sm:tracking-[0.1em] text-text outline-none focus:border-acid-type"
          >
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="button" className={btn} onClick={() => void pdf()} disabled={busy !== null}>
            <FileDown size={14} aria-hidden="true" className="hidden sm:block" />{" "}
            {busy === "pdf" ? "Making…" : "PDF"}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => void docx()}
            disabled={busy !== null}
          >
            <FileText size={14} aria-hidden="true" className="hidden sm:block" />{" "}
            {busy === "docx" ? "Making…" : "Word"}
          </button>
          <button
            type="button"
            className={btnAcid}
            onClick={() => void save()}
            disabled={busy !== null}
          >
            <Save size={14} aria-hidden="true" className="hidden sm:block" />{" "}
            {busy === "save" ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {/* phone: form / preview switch */}
      <div role="tablist" className="mb-5 grid grid-cols-2 border border-line xl:hidden">
        {(["form", "preview"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={pane === p}
            onClick={() => setPane(p)}
            className={`h-10 font-ui text-[11px] font-bold uppercase tracking-[0.12em] ${
              pane === p ? "bg-acid text-accent-text" : "text-mute"
            }`}
          >
            {p === "form" ? "Details" : "Preview"}
          </button>
        ))}
      </div>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-10">
        <div className={`${pane === "form" ? "block" : "hidden"} min-w-0 space-y-6 xl:block`}>
          {/* prefill */}
          {(orders.length > 0 || bookings.length > 0) && (
            <Card
              title="Start from"
              hint="Fills the client and line items. Everything stays editable."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  label="An order"
                  value=""
                  onChange={(v) => {
                    const o = orders.find((x) => x.id === v);
                    if (o) prefillOrder(o);
                  }}
                  options={orders.map((o) => ({
                    value: o.id,
                    label: `${o.reference} · ${o.full_name} · ₹${o.total_inr}`,
                  }))}
                  placeholder={orders.length ? "Choose an order" : "No orders"}
                />
                <Select
                  label="A room booking"
                  value=""
                  onChange={(v) => {
                    const e = bookings.find((x) => x.id === v);
                    if (e) prefillBooking(e);
                  }}
                  options={bookings.map((e) => ({
                    value: e.id,
                    label: `${e.reference} · ${e.full_name}`,
                  }))}
                  placeholder={bookings.length ? "Choose a booking" : "No bookings"}
                />
              </div>
              {doc.source ? <p className="t-label mt-4 text-mute">From {doc.source}</p> : null}
            </Card>
          )}

          <Card title="Invoice">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Number">
                <input
                  className={`${inputCls} font-display font-bold`}
                  value={doc.number}
                  onChange={(e) => set({ number: e.target.value })}
                />
              </Field>
              <Field label="Issue date">
                <input
                  type="date"
                  className={inputCls}
                  value={doc.issueDate}
                  onChange={(e) => set({ issueDate: e.target.value })}
                />
              </Field>
              <Field label="Due date">
                <input
                  type="date"
                  className={inputCls}
                  value={doc.dueDate}
                  onChange={(e) => set({ dueDate: e.target.value })}
                />
              </Field>
            </div>
            {!id ? (
              <button
                type="button"
                className="t-label mt-3 text-mute underline-offset-4 hover:text-text hover:underline"
                onClick={async () =>
                  set({
                    number: await proposeNumber(
                      Number(doc.issueDate.slice(0, 4)) || new Date().getFullYear(),
                      knownNumbers,
                    ),
                  })
                }
              >
                Use the next number for {doc.issueDate.slice(0, 4)}
              </button>
            ) : null}
          </Card>

          <Card
            title="Client"
            aside={
              <button
                type="button"
                className={btn}
                disabled={!doc.client.name.trim()}
                onClick={async () => {
                  const res = await saveClient(doc.client, savedClient?.id);
                  if (!res.ok) return toast.error(res.error);
                  setClients((cs) =>
                    [...cs.filter((c) => c.id !== res.data.id), res.data].sort((a, b) =>
                      a.name.localeCompare(b.name),
                    ),
                  );
                  toast.ok(`${res.data.name} ${savedClient ? "updated" : "saved"} for next time.`);
                }}
              >
                <UserPlus size={14} aria-hidden="true" />{" "}
                {savedClient ? "Update saved" : "Save client"}
              </button>
            }
          >
            {clients.length > 0 ? (
              <div className="mb-5">
                <Select
                  label="Saved clients"
                  value={savedClient?.id ?? ""}
                  onChange={(v) => {
                    const c = clients.find((x) => x.id === v);
                    if (!c) return;
                    const { id: _id, ...rest } = c;
                    void _id;
                    set({
                      client: rest,
                      taxMode: doc.taxMode === "none" ? "none" : taxModeFor(rest.state),
                    });
                  }}
                  options={clients.map((c) => ({
                    value: c.id,
                    label: c.company ? `${c.company} — ${c.name}` : c.name,
                  }))}
                  placeholder="Choose a saved client"
                />
              </div>
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name">
                <input
                  className={inputCls}
                  value={doc.client.name}
                  onChange={(e) => setClient({ name: e.target.value })}
                  placeholder="Who you are billing"
                />
              </Field>
              <Field label="Company">
                <input
                  className={inputCls}
                  value={doc.client.company}
                  onChange={(e) => setClient({ company: e.target.value })}
                  placeholder="Optional"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  className={inputCls}
                  value={doc.client.email}
                  onChange={(e) => setClient({ email: e.target.value })}
                />
              </Field>
              <Field label="Phone">
                <input
                  type="tel"
                  className={inputCls}
                  value={doc.client.phone}
                  onChange={(e) => setClient({ phone: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <textarea
                    rows={3}
                    className="w-full resize-y border-b border-line bg-transparent py-3 font-ui text-[14px] leading-[1.55] text-text outline-none focus:border-acid-type"
                    value={doc.client.address}
                    onChange={(e) => setClient({ address: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="GSTIN">
                <input
                  className={`${inputCls} font-mono text-[13px] uppercase`}
                  value={doc.client.gstin}
                  onChange={(e) => setClient({ gstin: e.target.value.toUpperCase() })}
                  placeholder="Optional"
                />
              </Field>
              <Select
                label="State (place of supply)"
                value={doc.client.state}
                onChange={(v) => {
                  setDoc((d) => ({
                    ...d,
                    client: { ...d.client, state: v },
                    taxMode: d.taxMode === "none" ? "none" : taxModeFor(v),
                  }));
                  setDirty(true);
                }}
                options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
                placeholder="Choose a state"
              />
            </div>
          </Card>

          <Card title="Line items" hint="Use the arrows to reorder.">
            <ol className="space-y-3">
              {doc.items.map((it, i) => (
                <li key={it.id} className="border border-line p-3">
                  <div className="flex items-start gap-2">
                    <span className="tnum mt-3 w-6 shrink-0 font-ui text-[11px] text-mute">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <label className="sr-only" htmlFor={`d-${it.id}`}>
                        Description
                      </label>
                      <input
                        id={`d-${it.id}`}
                        className={inputCls}
                        value={it.description}
                        onChange={(e) => setItem(i, { description: e.target.value })}
                        placeholder="Description — e.g. Room A, 4 hr tracking session"
                      />
                      <div className="mt-2 grid grid-cols-[1fr_1fr_1.3fr] gap-3 sm:grid-cols-[1fr_0.8fr_1.2fr_1.2fr]">
                        <Field label="SAC" small className="hidden sm:block">
                          <input
                            className={`${inputCls} h-9 font-mono text-[12px]`}
                            value={it.sac ?? ""}
                            onChange={(e) => setItem(i, { sac: e.target.value })}
                            placeholder="9983"
                          />
                        </Field>
                        <Field label="Qty" small>
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="any"
                            className={`${inputCls} tnum h-9`}
                            value={it.qty}
                            onChange={(e) => setItem(i, { qty: Number(e.target.value) })}
                          />
                        </Field>
                        <Field label="Rate ₹" small>
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="any"
                            className={`${inputCls} tnum h-9`}
                            value={it.rate}
                            onChange={(e) => setItem(i, { rate: Number(e.target.value) })}
                          />
                        </Field>
                        <div>
                          <span className={labelCls}>Amount</span>
                          <p className="tnum flex h-9 items-center justify-end font-ui text-[14px] font-semibold text-text">
                            {money(totals.lines[i]?.amount ?? 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <IconBtn label="Move up" onClick={() => moveItem(i, -1)} disabled={i === 0}>
                        <ArrowUp size={13} />
                      </IconBtn>
                      <IconBtn
                        label="Move down"
                        onClick={() => moveItem(i, 1)}
                        disabled={i === doc.items.length - 1}
                      >
                        <ArrowDown size={13} />
                      </IconBtn>
                      <IconBtn
                        label="Remove line"
                        onClick={() => set({ items: doc.items.filter((_, n) => n !== i) })}
                        disabled={doc.items.length === 1}
                      >
                        <Trash2 size={13} />
                      </IconBtn>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className={`${btn} mt-4 w-full border-dashed`}
              onClick={() => set({ items: [...doc.items, newItem()] })}
            >
              <Plus size={14} aria-hidden="true" /> Add a line
            </button>
          </Card>

          <Card title="Tax & discount">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <span className={labelCls}>GST</span>
                <div className="mt-3 grid grid-cols-3 border border-line">
                  {(
                    [
                      ["cgst_sgst", "CGST+SGST"],
                      ["igst", "IGST"],
                      ["none", "None"],
                    ] as const
                  ).map(([v, l]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={doc.taxMode === v}
                      onClick={() => set({ taxMode: v })}
                      className={`h-10 font-ui text-[11px] font-bold uppercase tracking-[0.06em] ${doc.taxMode === v ? "bg-acid text-accent-text" : "text-mute hover:text-text"}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <Select
                label="GST rate"
                value={String(doc.taxRate)}
                onChange={(v) => set({ taxRate: Number(v) })}
                options={[0, 5, 12, 18, 28].map((r) => ({ value: String(r), label: `${r}%` }))}
                disabled={doc.taxMode === "none"}
              />
              <div>
                <span className={labelCls}>Discount</span>
                <div className="mt-3 grid grid-cols-2 border border-line">
                  {(
                    [
                      ["flat", "₹ Flat"],
                      ["percent", "% Off"],
                    ] as const
                  ).map(([v, l]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={doc.discountKind === v}
                      onClick={() => set({ discountKind: v })}
                      className={`h-10 font-ui text-[11px] font-bold uppercase tracking-[0.06em] ${doc.discountKind === v ? "bg-acid text-accent-text" : "text-mute hover:text-text"}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <Field label={doc.discountKind === "percent" ? "Discount %" : "Discount ₹"}>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  className={`${inputCls} tnum`}
                  value={doc.discountValue}
                  onChange={(e) => set({ discountValue: Number(e.target.value) })}
                />
              </Field>
            </div>
            <dl className="mt-6 space-y-1 border-t border-line pt-4 font-ui text-[13px]">
              <Sum k="Subtotal" v={money(totals.subtotal)} />
              {totals.discount > 0 ? <Sum k="Discount" v={`−${money(totals.discount)}`} /> : null}
              {totals.tax > 0 ? <Sum k="GST" v={money(totals.tax)} /> : null}
              <div className="flex items-baseline justify-between pt-2">
                <dt className={labelCls}>Total</dt>
                <dd className="tnum font-display text-[22px] font-extrabold text-acid-type">
                  {money(totals.total)}
                </dd>
              </div>
              <p className="pt-1 font-ui text-[12px] text-mute">{totals.words}</p>
            </dl>
          </Card>

          <Card title="Payment details" hint="Remembered on this device for the next invoice.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="UPI ID">
                <input
                  className={inputCls}
                  value={doc.payment.upi}
                  onChange={(e) => set({ payment: { ...doc.payment, upi: e.target.value } })}
                  placeholder="limonbandit@upi"
                />
              </Field>
              <Field label="Account name">
                <input
                  className={inputCls}
                  value={doc.payment.accountName}
                  onChange={(e) =>
                    set({ payment: { ...doc.payment, accountName: e.target.value } })
                  }
                />
              </Field>
              <Field label="Bank">
                <input
                  className={inputCls}
                  value={doc.payment.bank}
                  onChange={(e) => set({ payment: { ...doc.payment, bank: e.target.value } })}
                />
              </Field>
              <Field label="Account number">
                <input
                  className={`${inputCls} font-mono text-[13px]`}
                  value={doc.payment.accountNumber}
                  onChange={(e) =>
                    set({ payment: { ...doc.payment, accountNumber: e.target.value } })
                  }
                />
              </Field>
              <Field label="IFSC">
                <input
                  className={`${inputCls} font-mono text-[13px] uppercase`}
                  value={doc.payment.ifsc}
                  onChange={(e) =>
                    set({ payment: { ...doc.payment, ifsc: e.target.value.toUpperCase() } })
                  }
                />
              </Field>
              <Field label="House GSTIN">
                <input
                  className={`${inputCls} font-mono text-[13px] uppercase`}
                  value={doc.sellerGstin ?? ""}
                  onChange={(e) => set({ sellerGstin: e.target.value.toUpperCase() })}
                  placeholder="Printed under the address"
                />
              </Field>
            </div>
            <p className="t-label mt-4 text-mute">
              Business name, address, email and site come from Global content.
            </p>
          </Card>

          <Card title="Notes & terms">
            <Field label="Notes">
              <textarea
                rows={2}
                className="w-full resize-y border-b border-line bg-transparent py-3 font-ui text-[14px] leading-[1.55] text-text outline-none focus:border-acid-type"
                value={doc.notes}
                onChange={(e) => set({ notes: e.target.value })}
              />
            </Field>
            <div className="mt-5">
              <Field label="Terms">
                <textarea
                  rows={3}
                  className="w-full resize-y border-b border-line bg-transparent py-3 font-ui text-[14px] leading-[1.55] text-text outline-none focus:border-acid-type"
                  value={doc.terms}
                  onChange={(e) => set({ terms: e.target.value })}
                />
              </Field>
            </div>
          </Card>

          <div className="flex flex-wrap gap-2 pb-6">
            {doc.status !== "sent" ? (
              <button
                type="button"
                className={btn}
                onClick={() => void save("sent")}
                disabled={busy !== null}
              >
                Save as sent
              </button>
            ) : null}
            {doc.status !== "paid" ? (
              <button
                type="button"
                className={btn}
                onClick={() => void save("paid")}
                disabled={busy !== null}
              >
                Mark paid
              </button>
            ) : null}
          </div>
        </div>

        <div className={`${pane === "preview" ? "block" : "hidden"} min-w-0 xl:block`}>
          <div className="xl:sticky xl:top-[88px]">
            <ScaledPaper>
              <InvoicePaper ref={paperRef} doc={doc} business={business} />
            </ScaledPaper>
          </div>
        </div>
      </div>
    </>
  );
}

/** Fits the 794px sheet into whatever width the column has, keeping its true size for export. */
function ScaledPaper({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    const paper = inner.current;
    if (!el || !paper) return;
    const update = () => {
      const s = Math.min(1, el.clientWidth / PAPER_W);
      setScale(s);
      setH(paper.offsetHeight * s);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    ro.observe(paper);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full overflow-hidden" style={{ height: h || undefined }}>
      <div
        ref={inner}
        style={{ width: PAPER_W, transform: `scale(${scale})`, transformOrigin: "top left" }}
        className="shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
      >
        {children}
      </div>
    </div>
  );
}

/* ---------------- small pieces ---------------- */

function Card({
  title,
  hint,
  aside,
  children,
}: {
  title: string;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-line bg-surface-deep p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-extrabold uppercase tracking-[-0.01em] text-text">
            <span className="mr-2 inline-block h-[6px] w-[6px] -translate-y-[2px] rounded-full bg-acid" />
            {title}
          </h2>
          {hint ? <p className="mt-1 font-ui text-[12px] text-mute">{hint}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
  small,
  className = "",
}: {
  label: string;
  children: ReactNode;
  small?: boolean;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span
        className={
          small ? "font-ui text-[9px] font-bold uppercase tracking-[0.16em] text-mute" : labelCls
        }
      >
        {label}
      </span>
      {children}
    </label>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full border-b border-line bg-surface-deep font-ui text-[14px] text-text outline-none transition-colors duration-300 focus:border-acid-type disabled:opacity-40"
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center border border-line text-mute transition-colors duration-200 hover:border-acid-type hover:text-text disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="bg-surface-deep p-4">
      <p className={labelCls}>{k}</p>
      <p className="tnum mt-2 font-display text-[20px] font-extrabold tracking-[-0.02em] text-text">
        {v}
      </p>
    </div>
  );
}

function Sum({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-mute">{k}</dt>
      <dd className="tnum font-semibold text-text">{v}</dd>
    </div>
  );
}
