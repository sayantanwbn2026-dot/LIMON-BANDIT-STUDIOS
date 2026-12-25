import { forwardRef, type ReactNode } from "react";
import {
  computeInvoice,
  longDate,
  money,
  type InvoiceBusiness,
  type InvoiceDoc,
} from "@/lib/invoice";

/**
 * The invoice as it prints: an A4 sheet, 794 × 1123 CSS px (210 × 297 mm at
 * 96 dpi). The PDF is a picture of exactly this element, so what the admin
 * sees here is what the client receives. The Word file is built from the
 * same `computeInvoice` figures and follows this layout block for block.
 *
 * Colours are literal, not theme tokens: a document must look the same
 * whatever mode the admin is in. The house palette — black, acid #e9ff00 —
 * goes in the header band and the total; the body stays white for the
 * printer.
 */

export const PAPER_W = 794;
export const PAPER_H = 1123;

export const INK = "#0a0a0a";
export const ACID = "#e9ff00";
export const MUTE = "#6b6b6b";
export const RULE = "#e4e4e4";

const TAX_LABEL = { cgst_sgst: "CGST + SGST", igst: "IGST", none: "No tax" } as const;

export const InvoicePaper = forwardRef<
  HTMLDivElement,
  { doc: InvoiceDoc; business: InvoiceBusiness; logo?: string }
>(function InvoicePaper({ doc, business, logo = "/icon-512.png" }, ref) {
  const t = computeInvoice(doc);
  const c = doc.client;
  const half = doc.taxRate / 2;
  const hasPayment = Object.values(doc.payment).some((v) => v.trim());

  return (
    <div
      ref={ref}
      data-invoice-paper
      style={{ width: PAPER_W, minHeight: PAPER_H, background: "#fff", color: INK }}
      className="flex flex-col font-ui text-[11px] leading-[1.5]"
    >
      {/* header band */}
      <div
        style={{ background: INK, color: "#fff" }}
        className="flex items-start justify-between gap-6 px-12 pb-8 pt-10"
      >
        <div className="flex items-center gap-4">
          <img
            src={logo}
            alt=""
            width={64}
            height={64}
            style={{ width: 64, height: 64 }}
            crossOrigin="anonymous"
          />
          <div>
            <p className="font-display text-[22px] font-extrabold uppercase leading-none tracking-[-0.02em]">
              {business.name}
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.16em]" style={{ color: ACID }}>
              Music house · Kolkata
            </p>
          </div>
        </div>
        <div className="text-right text-[10px] leading-[1.6]" style={{ color: "#cfcfcf" }}>
          {business.address.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <p>{business.email}</p>
          {business.phone ? <p>{business.phone}</p> : null}
          <p>{business.url.replace(/^https?:\/\//, "")}</p>
          {doc.sellerGstin ? <p style={{ color: "#fff" }}>GSTIN {doc.sellerGstin}</p> : null}
        </div>
      </div>
      <div style={{ background: ACID, height: 6 }} />

      <div className="flex flex-1 flex-col px-12 pt-9">
        {/* title + meta */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="font-display text-[44px] font-extrabold uppercase leading-[0.9] tracking-[-0.04em]">
              {doc.taxMode === "none" ? "Invoice" : "Tax Invoice"}
            </p>
            <p className="mt-3 font-display text-[15px] font-bold tracking-[-0.01em]">
              {doc.number}
            </p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-right">
            <Meta k="Issued" v={longDate(doc.issueDate)} />
            <Meta k="Due" v={longDate(doc.dueDate)} />
            {c.state ? <Meta k="Place of supply" v={c.state} /> : null}
          </dl>
        </div>

        {/* bill to */}
        <div className="mt-8 grid grid-cols-2 gap-8 border-t pt-5" style={{ borderColor: INK }}>
          <div>
            <Label>Billed to</Label>
            <p className="mt-2 font-display text-[14px] font-bold">{c.company || c.name || "—"}</p>
            {c.company && c.name ? <p>{c.name}</p> : null}
            {c.address ? (
              <p className="whitespace-pre-line" style={{ color: MUTE }}>
                {c.address}
              </p>
            ) : null}
            {c.gstin ? <p className="mt-1">GSTIN {c.gstin}</p> : null}
          </div>
          <div>
            <Label>Contact</Label>
            <p className="mt-2">{c.email || "—"}</p>
            {c.phone ? <p>{c.phone}</p> : null}
          </div>
        </div>

        {/* items */}
        <table className="mt-8 w-full border-collapse">
          <thead>
            <tr style={{ background: INK, color: "#fff" }}>
              <Th className="w-[28px] text-left">#</Th>
              <Th className="text-left">Description</Th>
              <Th className="w-[60px] text-right">Qty</Th>
              <Th className="w-[100px] text-right">Rate</Th>
              <Th className="w-[110px] text-right">Amount</Th>
            </tr>
          </thead>
          <tbody>
            {doc.items.map((i, n) => (
              <tr key={i.id} style={{ borderBottom: `1px solid ${RULE}` }}>
                <Td style={{ color: MUTE }}>{String(n + 1).padStart(2, "0")}</Td>
                <Td>
                  <span className="font-semibold">{i.description || "—"}</span>
                  {i.sac ? <span style={{ color: MUTE }}> · SAC {i.sac}</span> : null}
                </Td>
                <Td className="text-right tnum">{i.qty}</Td>
                <Td className="text-right tnum">{money(i.rate)}</Td>
                <Td className="text-right font-semibold tnum">{money(t.lines[n]?.amount ?? 0)}</Td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* totals */}
        <div className="mt-5 flex justify-between gap-8">
          <div className="max-w-[340px] pt-1">
            <Label>Amount in words</Label>
            <p className="mt-2 font-semibold">{t.words}</p>
          </div>
          <dl className="w-[280px] shrink-0">
            <Row k="Subtotal" v={money(t.subtotal)} />
            {t.discount > 0 ? (
              <Row
                k={doc.discountKind === "percent" ? `Discount (${doc.discountValue}%)` : "Discount"}
                v={`−${money(t.discount)}`}
              />
            ) : null}
            {t.discount > 0 ? <Row k="Taxable value" v={money(t.taxable)} /> : null}
            {doc.taxMode === "cgst_sgst" ? (
              <>
                <Row k={`CGST @ ${half}%`} v={money(t.cgst)} />
                <Row k={`SGST @ ${half}%`} v={money(t.sgst)} />
              </>
            ) : null}
            {doc.taxMode === "igst" ? <Row k={`IGST @ ${doc.taxRate}%`} v={money(t.igst)} /> : null}
            <div
              className="mt-2 flex items-center justify-between px-3 py-3"
              style={{ background: ACID, color: INK }}
            >
              <span className="font-ui text-[10px] font-bold uppercase tracking-[0.14em]">
                Total due
              </span>
              <span className="font-display text-[18px] font-extrabold tnum">{money(t.total)}</span>
            </div>
            {doc.taxMode !== "none" ? (
              <p className="mt-1 text-right text-[9px]" style={{ color: MUTE }}>
                {TAX_LABEL[doc.taxMode]} included
              </p>
            ) : null}
          </dl>
        </div>

        {/* payment, notes, terms */}
        <div className="min-h-[40px] flex-1" />
        <div className="grid grid-cols-2 gap-8 border-t pb-8 pt-6" style={{ borderColor: RULE }}>
          <div>
            {hasPayment ? (
              <>
                <Label>Payment details</Label>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
                  {doc.payment.upi ? <Pay k="UPI" v={doc.payment.upi} /> : null}
                  {doc.payment.accountName ? (
                    <Pay k="Account name" v={doc.payment.accountName} />
                  ) : null}
                  {doc.payment.bank ? <Pay k="Bank" v={doc.payment.bank} /> : null}
                  {doc.payment.accountNumber ? (
                    <Pay k="Account no." v={doc.payment.accountNumber} />
                  ) : null}
                  {doc.payment.ifsc ? <Pay k="IFSC" v={doc.payment.ifsc} /> : null}
                </dl>
              </>
            ) : null}
            {doc.notes ? (
              <>
                <div className={hasPayment ? "mt-5" : ""}>
                  <Label>Notes</Label>
                </div>
                <p className="mt-2 whitespace-pre-line">{doc.notes}</p>
              </>
            ) : null}
          </div>
          <div>
            {doc.terms ? (
              <>
                <Label>Terms</Label>
                <p className="mt-2 whitespace-pre-line" style={{ color: MUTE }}>
                  {doc.terms}
                </p>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div
        style={{ background: INK, color: "#fff" }}
        className="flex items-center justify-between px-12 py-4 text-[9px] uppercase tracking-[0.16em]"
      >
        <span>{business.name}</span>
        <span style={{ color: ACID }}>{business.url.replace(/^https?:\/\//, "")}</span>
      </div>
    </div>
  );
});

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: MUTE }}>
      {children}
    </p>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt
        className="text-[9px] font-bold uppercase tracking-[0.16em]"
        style={{ color: MUTE, lineHeight: "18px" }}
      >
        {k}
      </dt>
      <dd className="font-semibold" style={{ lineHeight: "18px" }}>
        {v || "—"}
      </dd>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between px-3 py-1.5" style={{ borderBottom: `1px solid ${RULE}` }}>
      <dt style={{ color: MUTE }}>{k}</dt>
      <dd className="font-semibold tnum">{v}</dd>
    </div>
  );
}

function Pay({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt style={{ color: MUTE }}>{k}</dt>
      <dd className="font-semibold">{v}</dd>
    </>
  );
}

function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th className={`px-3 py-2.5 text-[9px] font-bold uppercase tracking-[0.16em] ${className}`}>
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <td className={`px-3 py-2.5 align-top ${className}`} style={style}>
      {children}
    </td>
  );
}
