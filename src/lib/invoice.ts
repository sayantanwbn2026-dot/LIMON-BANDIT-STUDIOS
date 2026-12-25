/**
 * Invoices: the document model and its arithmetic.
 *
 * Everything the preview, the PDF and the Word file print comes from
 * `computeInvoice(doc)`, so the three can never disagree about a total.
 * Pure functions only — no React, no Supabase — so it is all testable.
 *
 * Money here is in rupees with paise (an invoice line can be ₹1,250.50),
 * unlike the shop, which is whole rupees. Each figure is rounded to paise
 * once, where it is computed.
 */

export type TaxMode = "cgst_sgst" | "igst" | "none";
export type DiscountKind = "flat" | "percent";
export type InvoiceStatus = "draft" | "sent" | "paid";
export const INVOICE_STATUSES: InvoiceStatus[] = ["draft", "sent", "paid"];

export type LineItem = {
  id: string;
  description: string;
  /** HSN/SAC code, optional */
  sac?: string;
  qty: number;
  rate: number;
};

export type InvoiceClient = {
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  gstin: string;
  state: string;
};

export type InvoiceBusiness = {
  name: string;
  address: string[];
  email: string;
  phone: string;
  url: string;
  gstin: string;
};

export type InvoicePayment = {
  upi: string;
  accountName: string;
  bank: string;
  accountNumber: string;
  ifsc: string;
};

export type InvoiceDoc = {
  number: string;
  issueDate: string; // yyyy-mm-dd
  dueDate: string; // yyyy-mm-dd
  status: InvoiceStatus;
  client: InvoiceClient;
  items: LineItem[];
  taxMode: TaxMode;
  taxRate: number; // percent, e.g. 18
  discountKind: DiscountKind;
  discountValue: number;
  notes: string;
  terms: string;
  payment: InvoicePayment;
  /** where it was prefilled from, e.g. "order LB-1234" */
  source?: string;
  /** the house's own GSTIN, printed under its address */
  sellerGstin?: string;
};

export type InvoiceTotals = {
  lines: { id: string; amount: number }[];
  subtotal: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  total: number;
  words: string;
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : 0);

export function lineAmount(item: Pick<LineItem, "qty" | "rate">): number {
  return round2(num(item.qty) * num(item.rate));
}

export function computeInvoice(doc: InvoiceDoc): InvoiceTotals {
  const lines = doc.items.map((i) => ({ id: i.id, amount: lineAmount(i) }));
  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const dv = Math.max(0, num(doc.discountValue));
  const rawDiscount = doc.discountKind === "percent" ? (subtotal * Math.min(dv, 100)) / 100 : dv;
  const discount = round2(Math.min(subtotal, rawDiscount));
  const taxable = round2(subtotal - discount);
  const rate = doc.taxMode === "none" ? 0 : Math.max(0, num(doc.taxRate));
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (doc.taxMode === "cgst_sgst") {
    cgst = round2((taxable * rate) / 200);
    sgst = cgst;
  } else if (doc.taxMode === "igst") {
    igst = round2((taxable * rate) / 100);
  }
  const tax = round2(cgst + sgst + igst);
  const total = round2(taxable + tax);
  return {
    lines,
    subtotal,
    discount,
    taxable,
    cgst,
    sgst,
    igst,
    tax,
    total,
    words: amountInWords(total),
  };
}

/* ---------------- formatting ---------------- */

const fmt2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** `125050.5` → `"₹1,25,050.50"` */
export function money(n: number): string {
  const v = round2(num(n));
  return (v < 0 ? "−₹" : "₹") + fmt2.format(Math.abs(v));
}

/** `"2026-12-25"` → `"25 Dec 2026"`. Not timezone-shifted. */
export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return "";
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${Number(m[3])} ${months[Number(m[2]) - 1] ?? ""} ${m[1]}`;
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days);
  return isoDate(d);
}

/* ---------------- numbering ---------------- */

/** `formatNumber(2026, 1)` → `"LB-2026-0001"` */
export function formatNumber(year: number, seq: number): string {
  return `LB-${year}-${String(seq).padStart(4, "0")}`;
}

/** The next number for `year`, given every number already used. */
export function nextNumber(existing: string[], year: number): string {
  const prefix = `LB-${year}-`;
  let max = 0;
  for (const n of existing) {
    if (!n.startsWith(prefix)) continue;
    const tail = n.slice(prefix.length);
    if (/^\d+$/.test(tail)) max = Math.max(max, Number(tail));
  }
  return formatNumber(year, max + 1);
}

/* ---------------- amount in words (Indian system) ---------------- */

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below100(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}

/** Whole number in the Indian system: crore, lakh, thousand, hundred. */
export function integerInWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  n %= 1e5;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${integerInWords(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (n) parts.push(below1000(n));
  return parts.join(" ");
}

/** `1250.5` → `"Indian Rupees One Thousand Two Hundred Fifty and Fifty Paise Only"` */
export function amountInWords(amount: number): string {
  const v = round2(Math.abs(num(amount)));
  const rupees = Math.floor(v);
  const paise = Math.round((v - rupees) * 100);
  let s = `Indian Rupees ${integerInWords(rupees)}`;
  if (paise) s += ` and ${below100(paise)} Paise`;
  return s + " Only";
}

/* ---------------- defaults and prefill ---------------- */

export const emptyClient = (): InvoiceClient => ({
  name: "",
  company: "",
  email: "",
  phone: "",
  address: "",
  gstin: "",
  state: "West Bengal",
});

let idSeed = 0;
export const newId = () => `li-${Date.now().toString(36)}-${(idSeed++).toString(36)}`;

export const newItem = (partial: Partial<LineItem> = {}): LineItem => ({
  id: newId(),
  description: "",
  qty: 1,
  rate: 0,
  ...partial,
});

export const DEFAULT_TERMS =
  "Payment due by the date above. Bookings are confirmed on receipt of payment. Session time beyond the booked hours is billed at the room rate.";

export function blankInvoice(number: string, today: string): InvoiceDoc {
  return {
    number,
    issueDate: today,
    dueDate: addDays(today, 15),
    status: "draft",
    client: emptyClient(),
    items: [newItem()],
    taxMode: "cgst_sgst",
    taxRate: 18,
    discountKind: "flat",
    discountValue: 0,
    notes: "Thank you for working with Limon Bandit.",
    terms: DEFAULT_TERMS,
    payment: { upi: "", accountName: "", bank: "", accountNumber: "", ifsc: "" },
  };
}

/** Home state of the house: same state → CGST+SGST, else IGST. */
export const HOME_STATE = "West Bengal";

export function taxModeFor(state: string): TaxMode {
  if (!state.trim()) return "cgst_sgst";
  return state.trim().toLowerCase() === HOME_STATE.toLowerCase() ? "cgst_sgst" : "igst";
}

/** The slice of an `orders` row a prefill reads. */
export type OrderLike = {
  reference: string;
  full_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  region: string;
  postcode: string;
  items: { title: string; size: string | null; qty: number; unit_inr: number; by?: string }[];
  shipping_inr: number;
  discount_inr: number;
};

export function fromOrder(
  order: OrderLike,
): Pick<InvoiceDoc, "client" | "items" | "discountKind" | "discountValue" | "taxMode" | "source"> {
  const items = order.items.map((i) =>
    newItem({
      description: [i.title, i.by ? `— ${i.by}` : "", i.size ? `(${i.size})` : ""]
        .filter(Boolean)
        .join(" "),
      qty: i.qty,
      rate: i.unit_inr,
    }),
  );
  if (order.shipping_inr > 0)
    items.push(newItem({ description: "Shipping", qty: 1, rate: order.shipping_inr }));
  const state = order.region ?? "";
  return {
    client: {
      ...emptyClient(),
      name: order.full_name,
      email: order.email,
      phone: order.phone,
      address: [
        order.address_line1,
        order.address_line2,
        `${order.city} ${order.postcode}`.trim(),
        state,
      ]
        .filter(Boolean)
        .join("\n"),
      state: state || HOME_STATE,
    },
    items,
    discountKind: "flat",
    discountValue: order.discount_inr ?? 0,
    taxMode: taxModeFor(state),
    source: `order ${order.reference}`,
  };
}

/** The slice of an `enquiries` row (a room booking) a prefill reads. */
export type BookingLike = {
  reference: string;
  full_name: string;
  email: string;
  phone: string | null;
  message: string;
};

/**
 * A booking enquiry carries its details as free text. Pull a room and hours
 * out of it when they are there ("Room A … 4 hours"); otherwise leave one
 * line describing the session for the admin to price.
 */
export function fromBooking(
  e: BookingLike,
  rooms: { name: string; rate?: number }[] = [],
): Pick<InvoiceDoc, "client" | "items" | "source"> {
  const text = e.message ?? "";
  const room = rooms.find((r) => r.name && text.toLowerCase().includes(r.name.toLowerCase()));
  const hours = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i.exec(text);
  const qty = hours ? Number(hours[1]) : 1;
  return {
    client: { ...emptyClient(), name: e.full_name, email: e.email, phone: e.phone ?? "" },
    items: [
      newItem({
        description: room ? `${room.name} — studio session` : "Studio session",
        qty,
        rate: room?.rate ?? 0,
      }),
    ],
    source: `booking ${e.reference}`,
  };
}

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
