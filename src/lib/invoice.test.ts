import { describe, expect, test } from "bun:test";
import {
  addDays,
  amountInWords,
  blankInvoice,
  computeInvoice,
  fromBooking,
  fromOrder,
  integerInWords,
  longDate,
  money,
  newItem,
  nextNumber,
  taxModeFor,
  type InvoiceDoc,
} from "./invoice";

const doc = (patch: Partial<InvoiceDoc> = {}): InvoiceDoc => ({
  ...blankInvoice("LB-2026-0001", "2026-12-25"),
  items: [newItem({ qty: 4, rate: 2400 }), newItem({ qty: 1, rate: 1250.5 })],
  ...patch,
});

describe("computeInvoice", () => {
  test("CGST+SGST splits the rate in half", () => {
    const t = computeInvoice(doc());
    expect(t.subtotal).toBe(10850.5);
    expect(t.cgst).toBe(976.55);
    expect(t.sgst).toBe(976.55);
    expect(t.igst).toBe(0);
    expect(t.total).toBe(12803.6);
  });

  test("IGST charges the whole rate once", () => {
    const t = computeInvoice(doc({ taxMode: "igst" }));
    expect(t.igst).toBe(1953.09);
    expect(t.cgst + t.sgst).toBe(0);
  });

  test("percent discount comes off before tax", () => {
    const t = computeInvoice(doc({ discountKind: "percent", discountValue: 10, taxMode: "none" }));
    expect(t.discount).toBe(1085.05);
    expect(t.total).toBe(9765.45);
  });

  test("flat discount never exceeds the subtotal", () => {
    const t = computeInvoice(doc({ discountValue: 999999 }));
    expect(t.discount).toBe(t.subtotal);
    expect(t.total).toBe(0);
  });
});

describe("words and format", () => {
  test("Indian system", () => {
    expect(integerInWords(0)).toBe("Zero");
    expect(integerInWords(125050)).toBe("One Lakh Twenty-Five Thousand Fifty");
    expect(integerInWords(10000000)).toBe("One Crore");
    expect(amountInWords(1250.5)).toBe(
      "Indian Rupees One Thousand Two Hundred Fifty and Fifty Paise Only",
    );
  });

  test("money and dates", () => {
    expect(money(125050.5)).toBe("₹1,25,050.50");
    expect(longDate("2026-12-25")).toBe("25 Dec 2026");
    expect(addDays("2026-12-25", 15)).toBe("2027-01-09");
  });
});

describe("numbering", () => {
  test("one past the highest of the year", () => {
    expect(nextNumber([], 2026)).toBe("LB-2026-0001");
    expect(nextNumber(["LB-2026-0009", "LB-2026-0003", "LB-2025-0042", "junk"], 2026)).toBe(
      "LB-2026-0010",
    );
  });
});

describe("prefill", () => {
  test("from an order, with shipping as a line", () => {
    const p = fromOrder({
      reference: "LB-ABC",
      full_name: "Asha Roy",
      email: "a@x.in",
      phone: "9",
      address_line1: "1 Road",
      address_line2: null,
      city: "Pune",
      region: "Maharashtra",
      postcode: "411001",
      items: [{ title: "Tee", size: "M", qty: 2, unit_inr: 1800 }],
      shipping_inr: 120,
      discount_inr: 100,
    });
    expect(p.items).toHaveLength(2);
    expect(p.items[0].description).toBe("Tee (M)");
    expect(p.taxMode).toBe("igst");
    expect(p.discountValue).toBe(100);
  });

  test("from a booking, reading room and hours from the message", () => {
    const p = fromBooking(
      {
        reference: "E1",
        full_name: "Rik",
        email: "r@x.in",
        phone: null,
        message: "Room A for 4 hours on Friday",
      },
      [{ name: "Room A", rate: 2400 }],
    );
    expect(p.items[0]).toMatchObject({
      description: "Room A — studio session",
      qty: 4,
      rate: 2400,
    });
  });

  test("tax mode by state", () => {
    expect(taxModeFor("West Bengal")).toBe("cgst_sgst");
    expect(taxModeFor("Delhi")).toBe("igst");
  });
});
