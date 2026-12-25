import {
  computeInvoice,
  longDate,
  money,
  type InvoiceBusiness,
  type InvoiceDoc,
} from "@/lib/invoice";

/**
 * PDF and Word exports. Both libraries are loaded on click, so the admin
 * bundle does not carry ~1 MB of document tooling until someone asks.
 *
 * PDF: a 3× picture of the preview element itself, cut into A4 pages. That
 * is the only route that keeps Sora, Switzer and the ₹ sign exactly as they
 * look on screen (jsPDF's built-in fonts have neither).
 *
 * Word: a real, editable .docx built from the same figures, laid out block
 * for block like the preview. Word substitutes its own font when Sora and
 * Switzer are not installed on the reader's machine; Arial is named as the
 * body face so that substitution is predictable.
 */

const A4_W_MM = 210;
const A4_H_MM = 297;

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportPdf(node: HTMLElement, filename: string): Promise<void> {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  await document.fonts?.ready;
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  const canvas = await toCanvas(node, {
    pixelRatio: 3,
    width,
    height,
    backgroundColor: "#ffffff",
    cacheBust: true,
    style: { transform: "none", margin: "0" },
  });

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  /* one A4 page is this many canvas pixels tall */
  const pagePx = Math.round((canvas.width * A4_H_MM) / A4_W_MM);
  const pages = Math.max(1, Math.ceil((canvas.height - 2) / pagePx));
  for (let p = 0; p < pages; p++) {
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = Math.min(pagePx, canvas.height - p * pagePx);
    const ctx = slice.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available in this browser.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, -p * pagePx);
    if (p > 0) pdf.addPage();
    const hMm = (slice.height * A4_W_MM) / slice.width;
    pdf.addImage(
      slice.toDataURL("image/jpeg", 0.92),
      "JPEG",
      0,
      0,
      A4_W_MM,
      hMm,
      undefined,
      "FAST",
    );
  }
  pdf.setProperties({ title: filename.replace(/\.pdf$/, ""), creator: "Limon Bandit" });
  save(pdf.output("blob"), filename);
}

export async function buildDocx(
  doc: InvoiceDoc,
  business: InvoiceBusiness,
  logo?: ArrayBuffer,
): Promise<Blob> {
  const d = await import("docx");
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    AlignmentType,
    BorderStyle,
    ShadingType,
    ImageRun,
    VerticalAlign,
  } = d;

  const t = computeInvoice(doc);
  const c = doc.client;
  const INK = "0A0A0A";
  const ACID = "E9FF00";
  const MUTE = "6B6B6B";
  const RULE = "E4E4E4";
  const FONT = "Arial";
  /* Sora is rarely installed; Word would swap in a serif. Arial bold keeps the headings a plain sans. */
  const HEAD = "Arial";

  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = {
    top: none,
    bottom: none,
    left: none,
    right: none,
    insideHorizontal: none,
    insideVertical: none,
  };
  const run = (
    text: string,
    o: Partial<{ bold: boolean; size: number; color: string; font: string; caps: boolean }> = {},
  ) =>
    new TextRun({
      text,
      bold: o.bold,
      size: o.size ?? 20,
      color: o.color ?? INK,
      font: o.font ?? FONT,
      allCaps: o.caps,
    });
  const para = (
    children: InstanceType<typeof TextRun>[] | string,
    o: {
      align?: (typeof AlignmentType)[keyof typeof AlignmentType];
      after?: number;
      before?: number;
    } = {},
  ) =>
    new Paragraph({
      children: typeof children === "string" ? [run(children)] : children,
      alignment: o.align,
      spacing: { after: o.after ?? 0, before: o.before ?? 0 },
    });
  const label = (text: string) =>
    para([run(text, { bold: true, size: 15, color: MUTE, caps: true })], { after: 60 });
  const lines = (text: string, color = INK) =>
    text.split("\n").map((l) => para([run(l, { color })]));
  const cell = (
    children: InstanceType<typeof Paragraph>[],
    o: {
      width?: number;
      fill?: string;
      borders?: object;
      margins?: number;
      sides?: number;
      vAlign?: "center" | "top" | "bottom";
    } = {},
  ) =>
    new TableCell({
      children,
      width: o.width ? { size: o.width, type: WidthType.PERCENTAGE } : undefined,
      shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
      borders: (o.borders as never) ?? noBorders,
      margins: {
        top: o.margins ?? 80,
        bottom: o.margins ?? 80,
        left: o.sides ?? 140,
        right: o.sides ?? 140,
      },
      verticalAlign: o.vAlign as never,
    });

  /* header band */
  const brand: InstanceType<typeof Paragraph>[] = [];
  if (logo) {
    brand.push(
      new Paragraph({
        children: [
          new ImageRun({ type: "png", data: logo, transformation: { width: 56, height: 56 } }),
        ],
        spacing: { after: 80 },
      }),
    );
  }
  brand.push(
    para([run(business.name.toUpperCase(), { bold: true, size: 36, color: "FFFFFF", font: HEAD })]),
  );
  brand.push(para([run("MUSIC HOUSE · KOLKATA", { size: 15, color: ACID })], { before: 60 }));
  const addr = [
    ...business.address,
    business.email,
    business.phone,
    business.url.replace(/^https?:\/\//, ""),
    doc.sellerGstin ? `GSTIN ${doc.sellerGstin}` : "",
  ].filter(Boolean);
  const header = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell(brand, {
            width: 55,
            fill: INK,
            margins: 300,
            sides: 900,
            vAlign: VerticalAlign.CENTER,
          }),
          cell(
            addr.map((l) =>
              para([run(l, { size: 16, color: "CFCFCF" })], { align: AlignmentType.RIGHT }),
            ),
            { width: 45, fill: INK, margins: 300, sides: 900, vAlign: VerticalAlign.CENTER },
          ),
        ],
      }),
      new TableRow({
        height: { value: 90, rule: "exact" as never },
        children: [
          cell([para("")], { fill: ACID, margins: 0 }),
          cell([para("")], { fill: ACID, margins: 0 }),
        ],
      }),
    ],
  });

  /* title + meta */
  const meta: [string, string][] = [
    ["Issued", longDate(doc.issueDate)],
    ["Due", longDate(doc.dueDate)],
    ...(c.state ? ([["Place of supply", c.state]] as [string, string][]) : []),
  ];
  const title = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell(
            [
              para([
                run((doc.taxMode === "none" ? "Invoice" : "Tax Invoice").toUpperCase(), {
                  bold: true,
                  size: 64,
                  font: HEAD,
                }),
              ]),
              para([run(doc.number, { bold: true, size: 26, font: HEAD })], { before: 80 }),
            ],
            { width: 60, vAlign: VerticalAlign.BOTTOM },
          ),
          cell(
            meta.map(([k, v]) =>
              para(
                [
                  run(`${k}   `, { bold: true, size: 15, color: MUTE, caps: true }),
                  run(v || "—", { bold: true }),
                ],
                {
                  align: AlignmentType.RIGHT,
                  after: 40,
                },
              ),
            ),
            { width: 40, vAlign: VerticalAlign.BOTTOM },
          ),
        ],
      }),
    ],
  });

  /* bill to */
  const topRule = {
    top: { style: BorderStyle.SINGLE, size: 8, color: INK },
    bottom: none,
    left: none,
    right: none,
  };
  const billTo = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell(
            [
              label("Billed to"),
              para([run(c.company || c.name || "—", { bold: true, size: 26, font: HEAD })]),
              ...(c.company && c.name ? [para(c.name)] : []),
              ...(c.address ? lines(c.address, MUTE) : []),
              ...(c.gstin ? [para(`GSTIN ${c.gstin}`)] : []),
            ],
            { width: 50, borders: topRule, margins: 160 },
          ),
          cell([label("Contact"), para(c.email || "—"), ...(c.phone ? [para(c.phone)] : [])], {
            width: 50,
            borders: topRule,
            margins: 160,
          }),
        ],
      }),
    ],
  });

  /* items */
  const rowRule = {
    top: none,
    left: none,
    right: none,
    bottom: { style: BorderStyle.SINGLE, size: 4, color: RULE },
  };
  const th = (text: string, w: number, right = false) =>
    cell(
      [
        para([run(text, { bold: true, size: 15, color: "FFFFFF", caps: true })], {
          align: right ? AlignmentType.RIGHT : undefined,
        }),
      ],
      {
        width: w,
        fill: INK,
      },
    );
  const items = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          th("#", 6),
          th("Description", 50),
          th("Qty", 10, true),
          th("Rate", 16, true),
          th("Amount", 18, true),
        ],
      }),
      ...doc.items.map(
        (i, n) =>
          new TableRow({
            children: [
              cell([para([run(String(n + 1).padStart(2, "0"), { color: MUTE })])], {
                borders: rowRule,
              }),
              cell(
                [
                  para([
                    run(i.description || "—", { bold: true }),
                    ...(i.sac ? [run(` · SAC ${i.sac}`, { color: MUTE })] : []),
                  ]),
                ],
                { borders: rowRule },
              ),
              cell([para(String(i.qty), { align: AlignmentType.RIGHT })], { borders: rowRule }),
              cell([para(money(i.rate), { align: AlignmentType.RIGHT })], { borders: rowRule }),
              cell(
                [
                  para([run(money(t.lines[n]?.amount ?? 0), { bold: true })], {
                    align: AlignmentType.RIGHT,
                  }),
                ],
                {
                  borders: rowRule,
                },
              ),
            ],
          }),
      ),
    ],
  });

  /* totals */
  const half = doc.taxRate / 2;
  const tRows: [string, string][] = [["Subtotal", money(t.subtotal)]];
  if (t.discount > 0) {
    tRows.push([
      doc.discountKind === "percent" ? `Discount (${doc.discountValue}%)` : "Discount",
      `−${money(t.discount)}`,
    ]);
    tRows.push(["Taxable value", money(t.taxable)]);
  }
  if (doc.taxMode === "cgst_sgst") {
    tRows.push([`CGST @ ${half}%`, money(t.cgst)]);
    tRows.push([`SGST @ ${half}%`, money(t.sgst)]);
  }
  if (doc.taxMode === "igst") tRows.push([`IGST @ ${doc.taxRate}%`, money(t.igst)]);
  const totalsInner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      ...tRows.map(
        ([k, v]) =>
          new TableRow({
            children: [
              cell([para([run(k, { color: MUTE })])], { borders: rowRule, margins: 50 }),
              cell([para([run(v, { bold: true })], { align: AlignmentType.RIGHT })], {
                borders: rowRule,
                margins: 50,
              }),
            ],
          }),
      ),
      new TableRow({
        children: [
          cell([para([run("TOTAL DUE", { bold: true, size: 15 })])], {
            fill: ACID,
            margins: 140,
            vAlign: VerticalAlign.CENTER,
          }),
          cell(
            [
              para([run(money(t.total), { bold: true, size: 32, font: HEAD })], {
                align: AlignmentType.RIGHT,
              }),
            ],
            {
              fill: ACID,
              margins: 140,
            },
          ),
        ],
      }),
    ],
  });
  const totals = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell([label("Amount in words"), para([run(t.words, { bold: true })])], { width: 58 }),
          cell([totalsInner as unknown as InstanceType<typeof Paragraph>], {
            width: 42,
            margins: 0,
          }),
        ],
      }),
    ],
  });

  /* payment, notes, terms */
  const pay = doc.payment;
  const payLines: [string, string][] = (
    [
      ["UPI", pay.upi],
      ["Account name", pay.accountName],
      ["Bank", pay.bank],
      ["Account no.", pay.accountNumber],
      ["IFSC", pay.ifsc],
    ] as [string, string][]
  ).filter(([, v]) => v.trim());
  const left: InstanceType<typeof Paragraph>[] = [];
  if (payLines.length) {
    left.push(label("Payment details"));
    for (const [k, v] of payLines)
      left.push(para([run(`${k}  `, { color: MUTE }), run(v, { bold: true })]));
  }
  if (doc.notes) {
    left.push(
      para([run("NOTES", { bold: true, size: 15, color: MUTE })], {
        before: payLines.length ? 200 : 0,
        after: 60,
      }),
    );
    left.push(...lines(doc.notes));
  }
  const right: InstanceType<typeof Paragraph>[] = doc.terms
    ? [label("Terms"), ...lines(doc.terms, MUTE)]
    : [para("")];
  const greyTop = {
    top: { style: BorderStyle.SINGLE, size: 4, color: RULE },
    bottom: none,
    left: none,
    right: none,
  };
  const footerBlock = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell(left.length ? left : [para("")], { width: 50, borders: greyTop, margins: 200 }),
          cell(right, { width: 50, borders: greyTop, margins: 200 }),
        ],
      }),
    ],
  });

  const band = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          cell([para([run(business.name.toUpperCase(), { size: 14, color: "FFFFFF" })])], {
            width: 50,
            fill: INK,
            margins: 120,
            sides: 900,
          }),
          cell(
            [
              para(
                [
                  run(business.url.replace(/^https?:\/\//, "").toUpperCase(), {
                    size: 14,
                    color: ACID,
                  }),
                ],
                { align: AlignmentType.RIGHT },
              ),
            ],
            {
              width: 50,
              fill: INK,
              margins: 120,
              sides: 900,
            },
          ),
        ],
      }),
    ],
  });

  const gap = (n = 300) => new Paragraph({ children: [], spacing: { after: n } });

  const document = new Document({
    creator: business.name,
    title: `${doc.number} — ${business.name}`,
    styles: { default: { document: { run: { font: FONT, size: 20 } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 0, bottom: 600, left: 0, right: 0 },
          },
        },
        children: [
          header,
          new Paragraph({ children: [], spacing: { after: 400 }, indent: { left: 900 } }),
          indentWrap(d, [
            title,
            gap(),
            billTo,
            gap(),
            items,
            gap(200),
            totals,
            gap(500),
            footerBlock,
          ]),
          gap(200),
          band,
        ],
      },
    ],
  });
  return Packer.toBlob(document);
}

/** Body content sits inset from the full-bleed bands; a one-cell table with side margins does it. */
function indentWrap(d: typeof import("docx"), blocks: unknown[]) {
  const none = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return new d.Table({
    width: { size: 100, type: d.WidthType.PERCENTAGE },
    borders: {
      top: none,
      bottom: none,
      left: none,
      right: none,
      insideHorizontal: none,
      insideVertical: none,
    },
    rows: [
      new d.TableRow({
        children: [
          new d.TableCell({
            children: [
              ...(blocks as InstanceType<typeof d.Paragraph>[]),
              new d.Paragraph({ children: [] }),
            ],
            margins: { left: 900, right: 900, top: 0, bottom: 0 },
            borders: { top: none, bottom: none, left: none, right: none },
          }),
        ],
      }),
    ],
  });
}

export async function exportDocx(
  doc: InvoiceDoc,
  business: InvoiceBusiness,
  filename: string,
): Promise<void> {
  let logo: ArrayBuffer | undefined;
  try {
    const r = await fetch("/icon-512.png");
    if (r.ok) logo = await r.arrayBuffer();
  } catch {
    logo = undefined;
  }
  save(await buildDocx(doc, business, logo), filename);
}
