import { getSupabase } from "@/lib/supabase";
import {
  computeInvoice,
  nextNumber,
  type InvoiceClient,
  type InvoiceDoc,
  type InvoiceStatus,
} from "@/lib/invoice";
import type { Result } from "@/cms/inbox";

/**
 * Invoices and saved clients in Supabase. Admin-only by RLS
 * (supabase/migrations/20261225_invoices.sql); as with the inbox, a missing
 * policy reads as an empty list and a refused write as zero rows, so both
 * are caught and named rather than reported as success.
 */

export const INVOICE_MIGRATION =
  "The invoices tables are missing or this account cannot use them. Run supabase/migrations/20261225_invoices.sql once in the Supabase SQL editor.";

const fail = <T>(error: string): Result<T> => ({ ok: false, error });

function explain(e: { message?: string; code?: string } | null): string {
  if (!e) return "Unknown error.";
  if (
    e.code === "42P01" ||
    e.code === "PGRST205" ||
    /does not exist|schema cache/i.test(e.message ?? "")
  )
    return INVOICE_MIGRATION;
  if (e.code === "42501") return "The database refused: this account is not allowed to do that.";
  if (e.code === "23505")
    return "That invoice number is already used. Pick the next one and save again.";
  return e.message ?? "Unknown error.";
}

export type InvoiceRow = {
  id: string;
  number: string;
  status: InvoiceStatus;
  client_name: string;
  client_email: string | null;
  issue_date: string;
  due_date: string | null;
  total_inr: number;
  doc: InvoiceDoc;
  source: string | null;
  created_at: string;
  updated_at: string;
};

export type ClientRow = InvoiceClient & { id: string };

export async function listInvoices(): Promise<Result<InvoiceRow[]>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("The database is not configured.");
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .order("issue_date", { ascending: false })
    .order("number", { ascending: false })
    .limit(1000);
  if (error) return fail(explain(error));
  return {
    ok: true,
    data: (data ?? []).map((r) => ({ ...r, total_inr: Number(r.total_inr) })) as InvoiceRow[],
  };
}

/** LB-<year>-<nnnn>: asks the database, falls back to the numbers already loaded. */
export async function proposeNumber(year: number, known: string[]): Promise<string> {
  const local = nextNumber(known, year);
  const supabase = await getSupabase();
  if (!supabase) return local;
  const { data, error } = await supabase.rpc("next_invoice_number", { year });
  if (error || typeof data !== "string") return local;
  /* whichever is further along, in case the list on screen is newer */
  return data.localeCompare(local, "en", { numeric: true }) >= 0 ? data : local;
}

export async function saveInvoice(doc: InvoiceDoc, id?: string): Promise<Result<InvoiceRow>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("The database is not configured.");
  const t = computeInvoice(doc);
  const row = {
    number: doc.number.trim(),
    status: doc.status,
    client_name: doc.client.company || doc.client.name,
    client_email: doc.client.email || null,
    issue_date: doc.issueDate,
    due_date: doc.dueDate || null,
    total_inr: t.total,
    doc,
    source: doc.source ?? null,
    updated_at: new Date().toISOString(),
  };
  const q = id
    ? supabase.from("invoices").update(row).eq("id", id).select("*").maybeSingle()
    : supabase.from("invoices").insert(row).select("*").maybeSingle();
  const { data, error } = await q;
  if (error) return fail(explain(error));
  if (!data) return fail(INVOICE_MIGRATION);
  return { ok: true, data: { ...data, total_inr: Number(data.total_inr) } as InvoiceRow };
}

export async function setInvoiceStatus(
  id: string,
  status: InvoiceStatus,
  doc: InvoiceDoc,
): Promise<Result<InvoiceRow>> {
  return saveInvoice({ ...doc, status }, id);
}

export async function deleteInvoice(id: string): Promise<Result<null>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("The database is not configured.");
  const { data, error } = await supabase.from("invoices").delete().eq("id", id).select("id");
  if (error) return fail(explain(error));
  if (!data?.length) return fail(INVOICE_MIGRATION);
  return { ok: true, data: null };
}

export async function listClients(): Promise<Result<ClientRow[]>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("The database is not configured.");
  const { data, error } = await supabase
    .from("invoice_clients")
    .select("*")
    .order("name")
    .limit(1000);
  if (error) return fail(explain(error));
  return {
    ok: true,
    data: (data ?? []).map((r) => ({
      id: r.id,
      name: r.name ?? "",
      company: r.company ?? "",
      email: r.email ?? "",
      phone: r.phone ?? "",
      address: r.address ?? "",
      gstin: r.gstin ?? "",
      state: r.state ?? "",
    })),
  };
}

export async function saveClient(c: InvoiceClient, id?: string): Promise<Result<ClientRow>> {
  const supabase = await getSupabase();
  if (!supabase) return fail("The database is not configured.");
  const row = { ...c, updated_at: new Date().toISOString() };
  const q = id
    ? supabase.from("invoice_clients").update(row).eq("id", id).select("*").maybeSingle()
    : supabase.from("invoice_clients").insert(row).select("*").maybeSingle();
  const { data, error } = await q;
  if (error) return fail(explain(error));
  if (!data) return fail(INVOICE_MIGRATION);
  return { ok: true, data: data as ClientRow };
}
