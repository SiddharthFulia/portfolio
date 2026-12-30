// How invoices, receipts, quotes and their relatives look: from what was filled
// in to pages of paper.js.
import { num } from "../../parts/numbers.js";
import { PAPER, Page, cut, hexOf, inkOn, mix, sizeFor, widthOf, wordsIn, wrap } from "./paper.js";
import { amount, amountInWords, placesOf, plainAmount, sumUp, typed, unitOf } from "./sums.js";

const L = (en, de, fr, es, it, pt, nl) => ({ en, de, fr, es, it, pt, nl });
export const LANGUAGES = [["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"], ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"]];
const WORDS = {
  invoice: L("Invoice", "Rechnung", "Facture", "Factura", "Fattura", "Fatura", "Factuur"), receipt: L("Receipt", "Quittung", "Reçu", "Recibo", "Ricevuta", "Recibo", "Kwitantie"),
  quote: L("Quote", "Angebot", "Devis", "Presupuesto", "Preventivo", "Orçamento", "Offerte"), order: L("Purchase order", "Bestellung", "Bon de commande", "Orden de compra", "Ordine di acquisto", "Ordem de compra", "Inkooporder"),
  delivery: L("Delivery note", "Lieferschein", "Bon de livraison", "Albarán", "Documento di consegna", "Guia de entrega", "Pakbon"), credit: L("Credit note", "Gutschrift", "Avoir", "Nota de crédito", "Nota di credito", "Nota de crédito", "Creditnota"),
  pay: L("Pay statement", "Lohnabrechnung", "Bulletin de paie", "Recibo de nómina", "Busta paga", "Recibo de vencimento", "Loonstrook"),
  from: L("From", "Von", "De", "De", "Da", "De", "Van"), billTo: L("Bill to", "An", "Facturé à", "Facturar a", "Destinatario", "Faturar a", "Aan"), gotFrom: L("Received from", "Erhalten von", "Reçu de", "Recibido de", "Ricevuto da", "Recebido de", "Ontvangen van"),
  quoteFor: L("For", "Für", "Pour", "Para", "Per", "Para", "Voor"), supplier: L("Supplier", "Lieferant", "Fournisseur", "Proveedor", "Fornitore", "Fornecedor", "Leverancier"), shipTo: L("Deliver to", "Lieferadresse", "Livrer à", "Entregar en", "Consegnare a", "Entregar a", "Leveren aan"), employee: L("Employee", "Mitarbeiter", "Salarié", "Empleado", "Dipendente", "Funcionário", "Werknemer"),
  number: L("Number", "Nummer", "Numéro", "Número", "Numero", "Número", "Nummer"), date: L("Date", "Datum", "Date", "Fecha", "Data", "Data", "Datum"), due: L("Due", "Fällig", "Échéance", "Vencimiento", "Scadenza", "Vencimento", "Vervaldatum"), valid: L("Valid until", "Gültig bis", "Valable jusqu'au", "Válido hasta", "Valido fino al", "Válido até", "Geldig tot"),
  deliver: L("Deliver by", "Lieferung bis", "Livrer avant le", "Entregar antes del", "Consegna entro", "Entregar até", "Leveren vóór"), ref: L("Reference", "Referenz", "Référence", "Referencia", "Riferimento", "Referência", "Referentie"), method: L("Paid by", "Zahlungsart", "Payé par", "Pagado con", "Pagato con", "Pago com", "Betaald met"), period: L("Period", "Zeitraum", "Période", "Periodo", "Periodo", "Período", "Periode"), forInvoice: L("For invoice", "Zu Rechnung", "Pour la facture", "Para la factura", "Per la fattura", "Para a fatura", "Voor factuur"),
  what: L("Description", "Beschreibung", "Description", "Descripción", "Descrizione", "Descrição", "Omschrijving"), qty: L("Qty", "Menge", "Qté", "Cant.", "Qtà", "Qtd.", "Aantal"), price: L("Price", "Preis", "Prix", "Precio", "Prezzo", "Preço", "Prijs"), off: L("Discount", "Rabatt", "Remise", "Descuento", "Sconto", "Desconto", "Korting"), amount: L("Amount", "Betrag", "Montant", "Importe", "Importo", "Valor", "Bedrag"),
  ordered: L("Ordered", "Bestellt", "Commandé", "Pedido", "Ordinato", "Encomendado", "Besteld"), delivered: L("Delivered", "Geliefert", "Livré", "Entregado", "Consegnato", "Entregue", "Geleverd"),
  subtotal: L("Subtotal", "Zwischensumme", "Sous-total", "Subtotal", "Subtotale", "Subtotal", "Subtotaal"), rounding: L("Rounding", "Rundung", "Arrondi", "Redondeo", "Arrotondamento", "Arredondamento", "Afronding"), total: L("Total", "Gesamt", "Total", "Total", "Totale", "Total", "Totaal"), paid: L("Already paid", "Bereits gezahlt", "Déjà payé", "Ya pagado", "Già pagato", "Já pago", "Al betaald"), balance: L("To pay", "Zu zahlen", "À payer", "A pagar", "Da pagare", "A pagar", "Te betalen"),
  on: L("on", "auf", "sur", "sobre", "su", "sobre", "over"), including: L("including", "darin", "dont", "incluye", "di cui", "inclui", "inclusief"), refund: L("Total credit", "Gutschriftsbetrag", "Total de l'avoir", "Total abonado", "Totale credito", "Total do crédito", "Totaal credit"), received: L("Received", "Erhalten", "Reçu", "Recibido", "Ricevuto", "Recebido", "Ontvangen"),
  payment: L("Payment", "Zahlung", "Paiement", "Pago", "Pagamento", "Pagamento", "Betaling"), notes: L("Notes", "Hinweise", "Remarques", "Notas", "Note", "Notas", "Opmerkingen"), signed: L("Signature", "Unterschrift", "Signature", "Firma", "Firma", "Assinatura", "Handtekening"), gotGoods: L("Received in good order", "Ware vollständig erhalten", "Reçu en bon état", "Recibido conforme", "Ricevuto in buone condizioni", "Recebido em boas condições", "In goede orde ontvangen"),
  page: L("Page", "Seite", "Page", "Página", "Pagina", "Página", "Pagina"), of: L("of", "von", "sur", "de", "di", "de", "van"), earnings: L("Earnings", "Bezüge", "Gains", "Devengos", "Competenze", "Rendimentos", "Verdiensten"), deductions: L("Deductions", "Abzüge", "Retenues", "Deducciones", "Trattenute", "Descontos", "Inhoudingen"), net: L("Net pay", "Auszahlung", "Net à payer", "Neto a pagar", "Netto in busta", "Líquido a receber", "Nettoloon"),
};
export const word = (key, lang) => WORDS[key]?.[lang] ?? WORDS[key]?.en ?? key;

// what each kind of paper has: who it goes to, the facts beside it, its lines
export const KINDS = {
  invoice: { prefix: "INV-0001", to: "billTo", facts: ["number", "date", "due", "ref"], money: true },
  receipt: { prefix: "R-0001", to: "gotFrom", facts: ["number", "date", "method", "ref"], money: true, done: "received" },
  quote: { prefix: "Q-0001", to: "quoteFor", facts: ["number", "date", "valid", "ref"], money: true, accept: true },
  order: { prefix: "PO-0001", to: "supplier", ship: true, facts: ["number", "date", "deliver", "ref"], money: true },
  delivery: { prefix: "DN-0001", to: "shipTo", facts: ["number", "date", "ref"], money: false },
  credit: { prefix: "CN-0001", to: "billTo", facts: ["number", "date", "forInvoice"], money: true, done: "refund" },
  pay: { prefix: "PAY-0001", to: "employee", facts: ["number", "date", "period", "method"], pay: true },
};

const MONTHS = (lang) => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(Date.UTC(2024, i, 1)));
export const DATE_STYLES = [["long", "30 December 2026"], ["dots", "30.12.2026"], ["slash", "30/12/2026"], ["us", "12/30/2026"], ["usl", "December 30, 2026"], ["iso", "2026-12-30"]];
export function dateText(iso, style = "long", lang = "en") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return iso ?? "";
  const [, y, mo, d] = m;
  if (style === "iso") return iso;
  if (style === "dots") return `${d}.${mo}.${y}`;
  if (style === "slash") return `${d}/${mo}/${y}`;
  if (style === "us") return `${mo}/${d}/${y}`;
  const name = MONTHS(lang)[mo - 1];
  if (style === "usl") return `${name} ${Number(d)}, ${y}`;
  return lang === "de" ? `${Number(d)}. ${name} ${y}` : ["es", "pt"].includes(lang) ? `${Number(d)} de ${name} de ${y}` : `${Number(d)} ${name} ${y}`;
}
const isDate = (k) => ["date", "due", "valid", "deliver"].includes(k);

export const DESIGNS = [["clean", "Clean"], ["band", "Band"], ["classic", "Classic"], ["side", "Side"]];
const GREY = "#5b5966", INK = "#16151c", HAIR = "#dddbe2";
const percent = (r) => `${String(Math.round(r * 1000) / 1000)}%`;
const lines = (s) => String(s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

/** Quantity as it was typed, but with the decimal sign of the chosen style. */
const count = (v, style) => {
  const [s, unit] = unitOf(v), n = num(typed(s, style));
  if (!s) return "";
  if (!Number.isFinite(n)) return String(v);
  const [a, b] = Math.abs(n).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 10 }).split(".");
  return `${n < 0 ? "-" : ""}${plainAmount(BigInt(a), 0, style)}${b ? (["de", "fr"].includes(style) ? "," : ".") + b : ""}${unit ? ` ${unit}` : ""}`;
};

/** The numbers nobody can read, as [line or null, name of the field, what is there]. They count as nothing. */
export function unread(kind, d) {
  const K = KINDS[kind], out = [], look = (at, name, v) => { const s = String(v ?? "").trim(); if (s && !Number.isFinite(num(typed(s, d.numbers)))) out.push([at, name, s.slice(0, 24)]); };
  if (!K.money && !K.pay) return out;
  d.items.forEach((i, k) => { look(k, K.pay ? "amount" : "price", i.price); if (K.pay) return; look(k, "quantity", unitOf(i.qty)[0]); look(k, "discount", i.off); if (d.taxMode !== "none") look(k, "tax", i.tax); });
  if (K.money) { look(null, "discount on everything", d.off); if (!K.done) look(null, "amount already paid", d.paid); }
  return out;
}

export function sumsOf(kind, d) {
  if (KINDS[kind].pay) {
    const of = (side) => sumUp({ items: d.items.filter((i) => (i.side ?? "earn") === side), places: placesOf(d.currency), style: d.numbers });
    const earn = of("earn"), take = of("take");
    return { earn, take, total: earn.total - take.total };
  }
  return sumUp({ items: d.items, mode: d.taxMode, split: d.split && !!d.half1 && !!d.half2, off: { value: d.off, kind: d.offKind }, paid: KINDS[kind].done ? "" : d.paid, whole: d.whole, places: placesOf(d.currency), style: d.numbers });
}

export function drawDocument(kind, d) {
  if (kind === "receipt" && d.design === "till") return drawTill(d);
  const pages = draw(kind, d, 0);
  // Lines move a little closer together when that saves a page, so that no page holds only a signature. The letters stay as large.
  for (const snug of pages.length > 1 ? [0.5, 1] : []) { const less = draw(kind, d, snug); if (less.length < pages.length) return less; }
  return pages;
}
function draw(kind, d, snug) {
  const K = KINDS[kind], w = (k) => word(k, d.lang), cash = (n) => amount(n, d.currency, d.numbers), plain = (n) => plainAmount(n, placesOf(d.currency), d.numbers);
  const [W, H] = PAPER[d.paper] ?? PAPER.a4, M = 48, tone = hexOf(d.color), strong = wordsIn(tone), pale = mix(tone, "#ffffff", 0.08), design = d.design;
  const font = design === "classic" ? "serif" : "sans", up = font === "serif" ? 1.08 : 1;
  const st = (size, o = {}) => ({ size: size * up, font, ...o });
  const title = d.title?.trim() || w(kind), S = sumsOf(kind, d);
  const [name = "", ...address] = lines(d.from), [customer = "", ...theirs] = lines(d.to);
  const facts = K.facts.map((k) => [k, w(k), isDate(k) ? dateText(d[k], d.dates, d.lang) : String(d[k] ?? "")]).filter(([, , v]) => v.trim());
  const pages = [];
  let p, y, x0 = M, x1 = W - M;
  const bottom = H - 62, air = 13 - 7 * snug, gap = 20 - 8 * snug;

  const page = () => {
    p = new Page(W, H);
    pages.push(p);
    if (d.stamp?.trim()) { const s = d.stamp.trim().toUpperCase(), size = Math.min(130, sizeFor(s, W * 0.72, { size: 130, bold: true, font: "sans" }, 20)); const long = widthOf(s, { size, bold: true }), a = (24 * Math.PI) / 180; p.text(s, W / 2 - (long / 2) * Math.cos(a) + size * 0.16, H * 0.56 + (long / 2) * Math.sin(a) + size * 0.3, { size, bold: true, color: mix(tone, "#ffffff", 0.13), turn: 24 }); }
    if (pages.length > 1) {
      x0 = M; x1 = W - M;
      if (design === "band") p.rect(0, 0, W, 10, { fill: tone });
      if (design === "side") p.rect(0, 0, 12, H, { fill: pale });
      p.text(`${title} ${d.number ?? ""}`, x0, 50, st(9.5, { color: GREY }));
      y = 66;
    }
  };
  const need = (h, again) => { if (y + h > bottom) { page(); again?.(); } };

  // ── Pieces the designs share
  const logo = (x, top, most, high, align = "left") => {
    if (!d.logo?.src) return 0;
    const k = Math.min(most / d.logo.w, high / d.logo.h, 1.5), lw = d.logo.w * k, lh = d.logo.h * k;
    p.img(d.logo.src, align === "right" ? x - lw : align === "center" ? x - lw / 2 : x, top, lw, lh);
    return lh;
  };
  const party = (go, label, first, rest, x, top, wide) => {
    let at = top;
    if (label) { p.text(label, x, at + 8, st(8.5, { color: strong, bold: true })); at += 15; }
    at = p.para(first, x, at, wide, st(10.5, { bold: true, lead: 1.3 }));
    for (const l of rest) at = p.para(l, x, at, wide, st(9.5, { color: GREY, lead: 1.42 }));
    p.area(go, x - 4, top - 4, wide + 4, Math.max(34, at - top + 8));
    return at;
  };
  const factList = (x, top, wide, align = "left") => {
    let at = top;
    for (const [k, label, value] of facts) {
      if (align === "pairs") {
        p.text(label, x, at + 9, st(9.5, { color: GREY }));
        const room = wide - widthOf(label, st(9.5)) - 12, all = wrap(value, room, st(9.5, { bold: true }));
        all.forEach((l, i) => p.text(l, x + wide, at + 9 + i * 13, st(9.5, { bold: true, align: "right" })));
        p.area(k, x - 4, at - 2, wide + 8, all.length * 13 + 4);
        at += all.length * 13 + 4;
      } else {
        p.text(label, x, at + 8, st(8.5, { color: GREY }));
        const end = p.para(value, x, at + 11, wide, st(10, { bold: true, lead: 1.3 }));
        p.area(k, x - 4, at - 2, wide + 8, end - at + 3);
        at = end + 7;
      }
    }
    return at;
  };

  // ── The top of the first page
  page();
  if (design === "band") {
    const ink = inkOn(tone), soft = mix(ink, tone, 0.86);
    p.rect(0, 0, W, 122, { fill: tone });
    const size = sizeFor(title, W * 0.52, st(31, { bold: true }), 16);
    p.text(title, M, 68, { ...st(1, { bold: true, color: ink }), size });
    p.text(d.number, M, 90, st(11, { color: soft }));
    p.area("title", M - 6, 34, W * 0.52, 40);
    if (d.logo?.src) { const k = Math.min(140 / d.logo.w, 54 / d.logo.h, 1.5); p.rect(x1 - d.logo.w * k - 20, 61 - (d.logo.h * k) / 2 - 10, d.logo.w * k + 20, d.logo.h * k + 20, { fill: "#ffffff", r: 10 }); logo(x1 - 10, 61 - (d.logo.h * k) / 2, 140, 54, "right"); }
    else p.text(cut(name, W * 0.34, st(13, { bold: true })), x1, 66, st(13, { bold: true, color: ink, align: "right" }));
    p.area("logo", x1 - 160, 24, 160, 74);
    const col = (W - 2 * M - 40) / 3;
    const ends = [party("from", w("from"), name, address, M, 150, col), party("to", w(K.to), customer, theirs, M + col + 20, 150, col), factList(M + 2 * col + 40, 150, col, "pairs")];
    if (K.ship && d.ship?.trim()) { const [a, ...b] = lines(d.ship); ends[1] = party("ship", w("shipTo"), a, b, M + col + 20, ends[1] + 14, col); }
    y = Math.max(...ends) + 26;
  } else if (design === "classic") {
    const high = logo(W / 2, 44, 180, 56, "center");
    y = 44 + (high ? high + 8 : 0);
    p.area("logo", W / 2 - 90, 38, 180, Math.max(20, high + 6));
    y = p.para(name, M, y, W - 2 * M, st(19, { bold: true, align: "center", lead: 1.25 }));
    if (address.length) y = p.para(address.join("  ·  "), M + 40, y + 2, W - 2 * M - 80, st(9.5, { color: GREY, align: "center" }));
    p.area("from", M, 50 + high, W - 2 * M, y - 46 - high);
    y += 13;
    p.line(M, y, x1, y, { stroke: INK, lw: 1.4 }).line(M, y + 3.4, x1, y + 3.4, { stroke: INK, lw: 0.5 });
    p.text(title, W / 2, y + 36, st(20, { italic: true, align: "center", color: strong }));
    p.area("title", W / 2 - 110, y + 14, 220, 30);
    const half = (W - 2 * M - 40) / 2, top = y + 62;
    let left = party("to", w(K.to), customer, theirs, M, top, half);
    if (K.ship && d.ship?.trim()) { const [a, ...b] = lines(d.ship); left = party("ship", w("shipTo"), a, b, M, left + 12, half); }
    y = Math.max(left, factList(W - M - 200, top, 200, "pairs")) + 24;
  } else if (design === "side") {
    const side = Math.round(W * 0.3);
    p.rect(0, 0, side, H, { fill: pale });
    const inner = side - 26 - 18;
    let at = 48;
    const high = logo(26, at, inner, 64);
    p.area("logo", 20, 40, inner + 12, Math.max(high, 20) + 8);
    if (high) at += high + 22;
    at = party("from", "", name, address, 26, at, inner) + 24;
    at = party("to", w(K.to), customer, theirs, 26, at, inner) + 24;
    if (K.ship && d.ship?.trim()) { const [a, ...b] = lines(d.ship); at = party("ship", w("shipTo"), a, b, 26, at, inner) + 24; }
    at = factList(26, at, inner);
    x0 = side + 28; x1 = W - 40;
    if (d.pay?.trim() && at + 60 < H - 60) {
      at += 16;
      p.text(w("payment"), 26, at + 8, st(8.5, { color: strong, bold: true }));
      const end = p.para(d.pay.trim(), 26, at + 14, inner, st(9, { color: INK, lead: 1.5 }));
      p.area("pay", 20, at - 4, inner + 12, end - at + 8);
    }
    const size = sizeFor(title, x1 - x0, st(34, { bold: true }), 16);
    p.text(title, x0, 78, { ...st(1, { bold: true, color: strong }), size });
    p.area("title", x0 - 6, 44, x1 - x0, 44);
    y = 112;
  } else {
    const high = logo(M, 44, 180, 56);
    if (!high) p.text(cut(name, W * 0.42, st(15, { bold: true })), M, 62, st(15, { bold: true }));
    p.area("logo", M - 6, 38, 190, 64);
    const size = sizeFor(title, W * 0.46, st(29, { bold: true }), 15);
    p.text(title, x1, 68, { ...st(1, { bold: true, color: strong, align: "right" }), size });
    p.area("title", W * 0.5, 38, W * 0.5 - M + 6, 40);
    const col = (W - 2 * M - 48) / 3, top = 122;
    const ends = [party("from", w("from"), name, address, M, top, col), party("to", w(K.to), customer, theirs, M + col + 24, top, col), factList(M + 2 * col + 48, top, col, "pairs")];
    if (K.ship && d.ship?.trim()) { const [a, ...b] = lines(d.ship); ends[1] = party("ship", w("shipTo"), a, b, M + col + 24, ends[1] + 14, col); }
    y = Math.max(...ends) + 26;
  }

  // ── The table
  const table = (heads, rows) => {
    let left = x0, right = x1;
    const cell = st(9.5), pad = design === "classic" ? 6 : 8;
    const wide = heads.map((h, i) => (i ? Math.max(widthOf(h, st(8.5, { bold: true })), ...rows.map((r) => widthOf(r[i], cell))) + pad * 2 : 0));
    const first = () => right - left - wide.reduce((n, v) => n + v, 0);
    const edge = (i) => right - wide.slice(i + 1).reduce((n, v) => n + v, 0) - pad;
    const top = () => {
      left = x0; right = x1; // later pages are wider in one of the designs
      const h = 24, ink = design === "band" ? inkOn(strong) : strong;
      if (design === "band") p.rect(left, y, right - left, h, { fill: strong, r: 5 });
      if (design === "classic") p.rect(left, y, right - left, h, { fill: mix(tone, "#ffffff", 0.1), stroke: "#8b8994", lw: 0.6 });
      heads.forEach((t, i) => p.text(t, i ? edge(i) : left + (design === "clean" || design === "side" ? 0 : pad), y + 15.5, st(8.5, { bold: true, color: ink, align: i ? "right" : "left" })));
      if (design === "clean" || design === "side") p.line(left, y + h, right, y + h, { stroke: strong, lw: 1.1 });
      y += h;
    };
    need(64); top();
    rows.forEach((r, k) => {
      const lead = design === "clean" || design === "side" ? 0 : pad, [head = "", ...more] = String(r[0]).split("\n");
      let a, b, h;
      const fill = () => { const room = first() - lead - pad; a = wrap(head, room, st(9.5, { bold: more.length > 0 })); b = more.flatMap((l) => wrap(l, room, st(8.8))); h = a.length * 13.5 + b.length * 12.5 + air; };
      fill();
      need(h, () => { top(); fill(); });
      if (design === "band" && k % 2) p.rect(left, y, right - left, h, { fill: pale });
      let at = y + 9.5 + air / 2;
      for (const l of a) { p.text(l, left + lead, at, st(9.5, { bold: more.length > 0 })); at += 13.5; }
      for (const l of b) { p.text(l, left + lead, at, st(8.8, { color: GREY })); at += 12.5; }
      r.slice(1).forEach((v, i) => p.text(v, edge(i + 1), y + 9.5 + air / 2, st(9.5, { align: "right", bold: i === r.length - 2 && heads.length > 2 })));
      p.area(`items.${r.at ?? k}`, left - 4, y, right - left + 8, h);
      y += h;
      if (design === "classic") { p.rect(left, y - h, right - left, h, { stroke: "#8b8994", lw: 0.6 }); heads.forEach((_, i) => { if (i) p.line(edge(i) + pad - wide[i], y - h, edge(i) + pad - wide[i], y, { stroke: "#8b8994", lw: 0.6 }); }); }
      else if (design !== "band") p.line(left, y, right, y, { stroke: HAIR, lw: 0.7 });
    });
  };

  const items = d.items.filter((i) => i.what?.trim() || String(i.price ?? "").trim() || String(i.qty ?? "").trim());
  const row = (i, cells) => Object.assign([i.what || " ", ...cells], { at: d.items.indexOf(i) });
  const sumRows = [], add = (label, value, o = {}) => sumRows.push([label, value, o]);
  if (K.pay) {
    const of = (side, r) => d.items.filter((i) => (i.side ?? "earn") === side).map((i, k) => [i, r.lines[k]]).filter(([i]) => items.includes(i)).map(([i, l]) => row(i, [l.amount == null ? "" : plain(l.amount)]));
    table([w("earnings"), w("amount")], of("earn", S.earn));
    y += 4; p.text(cash(S.earn.total), x1 - (design === "classic" ? 6 : 8), y + 11, st(9.5, { bold: true, align: "right" })); y += 28;
    const minus = of("take", S.take);
    if (minus.length) { table([w("deductions"), w("amount")], minus); y += 4; p.text(cash(-S.take.total), x1 - (design === "classic" ? 6 : 8), y + 11, st(9.5, { bold: true, align: "right" })); y += 22; }
    add(w("net"), cash(S.total), { big: true });
  } else if (!K.money) {
    table([w("what"), w("ordered"), w("delivered")], items.map((i) => row(i, [count(i.qty, d.numbers), count(i.got ?? "", d.numbers)])));
  } else {
    const taxed = d.taxMode !== "none" && S.lines.some((l) => l.rate > 0), off = items.some((i) => num(i.off) > 0), tax = d.taxName?.trim() || "Tax";
    const sums = d.items.map((i, k) => [i, S.lines[k]]).filter(([i]) => items.includes(i));
    const heads = [w("what"), w("qty"), w("price"), ...(off ? [w("off")] : []), ...(taxed ? [tax] : []), w("amount")];
    table(heads, sums.map(([i, l]) => row(i, [l.amount == null ? "" : count(i.qty, d.numbers), l.amount == null ? "" : priceText(i.price, d), ...(off ? [num(i.off) > 0 ? percent(num(i.off)) : ""] : []), ...(taxed ? [l.amount == null ? "" : percent(l.rate)] : []), l.amount == null ? "" : plain(l.amount)])));
    const several = S.discount || S.taxes.length || S.rounding;
    if (several && (d.taxMode !== "in" || S.discount || S.rounding)) add(w("subtotal"), cash(S.subtotal));
    if (S.discount) add(`${w("off")}${d.offKind === "percent" ? ` ${percent(num(typed(d.off, d.numbers)))}` : ""}`, cash(-S.discount));
    const each = (t, say) => (S.taxes.length > 1 || t.half != null || S.discount ? `${say} ${w("on")} ${plain(t.base)}` : say);
    const taxLines = () => S.taxes.forEach((t) => (t.half != null
      ? [d.half1, d.half2].forEach((n) => add(`${d.taxMode === "in" ? `${w("including")} ` : ""}${each(t, `${n} ${percent(t.rate / 2)}`)}`, cash(t.half), { small: d.taxMode === "in" }))
      : add(`${d.taxMode === "in" ? `${w("including")} ` : ""}${each(t, `${tax} ${percent(t.rate)}`)}`, cash(t.tax), { small: d.taxMode === "in" })));
    if (d.taxMode === "add") taxLines();
    if (S.rounding) add(w("rounding"), cash(S.rounding));
    add(K.done ? w(K.done) : w("total"), cash(S.total), { big: !S.paid });
    if (d.taxMode === "in") taxLines();
    if (S.paid) { add(w("paid"), cash(-S.paid)); add(w("balance"), cash(S.due), { big: true }); }
  }

  // ── Sums
  if (sumRows.length) {
    const wide = Math.min(x1 - x0, Math.max(210, ...sumRows.map(([a, b, o]) => widthOf(a, st(o.big ? 11 : 9.5)) + widthOf(b, st(o.big ? 15 : 9.5, { bold: true })) + 44)));
    const height = sumRows.reduce((n, [, , o]) => n + (o.big ? 40 : 18), 16);
    need(height + (d.inWords ? 24 : 0)); // the words stay with their number
    const top = y;
    y += 12;
    const left = x1 - wide;
    for (const [a, b, o] of sumRows) {
      if (o.big) {
        const size = sizeFor(b, wide - widthOf(a, st(11, { bold: true })) - 40, st(15, { bold: true }), 9);
        y += 4;
        if (design === "classic") p.line(left, y, x1, y, { stroke: INK, lw: 0.8 }).line(left, y + 30, x1, y + 30, { stroke: INK, lw: 0.8 }).line(left, y + 32.4, x1, y + 32.4, { stroke: INK, lw: 0.8 });
        else p.rect(left, y, wide, 32, { fill: design === "band" ? strong : mix(tone, "#ffffff", 0.12), r: 7 });
        const ink = design === "band" ? inkOn(strong) : INK;
        p.text(a, left + 12, y + 20.5, st(11, { bold: true, color: ink }));
        p.text(b, x1 - (design === "classic" ? 6 : 8), y + 21.5, { ...st(1, { bold: true, color: ink, align: "right" }), size });
        y += 38;
      } else {
        p.text(a, left + 12, y + 10, st(o.small ? 8.8 : 9.5, { color: GREY }));
        p.text(b, x1 - (design === "classic" ? 6 : 8), y + 10, st(o.small ? 8.8 : 9.5, { align: "right" }));
        y += 18;
      }
    }
    p.area("sums", left, top + 6, wide, y - top - 6);
    if (d.inWords) { const s = amountInWords(K.pay ? S.total : S.paid ? S.due : S.total, d.currency, d.numbers === "in"); need(20); y = p.para(s, x0, y + 4, x1 - x0, st(9.5, { italic: true, align: "right", color: GREY })); }
  }

  // ── Notes, payment, signature
  const block = (go, label, text) => {
    if (!text?.trim()) return;
    const all = wrap(text.trim(), Math.min(x1 - x0, 430), st(9.5));
    y += gap;
    need(16 + Math.min(all.length, 3) * 14);
    p.text(label, x0, y + 8, st(8.5, { color: strong, bold: true }));
    y += 14;
    let from = y;
    for (const l of all) {
      if (y + 14 > bottom) { p.area(go, x0 - 4, from - 16, 440, y - from + 16); page(); from = y; }
      p.text(l, x0, y + 10, st(9.5, { color: INK })); y += 14;
    }
    p.area(go, x0 - 4, from - 16, Math.min(x1 - x0 + 8, 440), y - from + 18);
  };
  if (design !== "side" || pages.length > 1 || !pages[0].areas.some((a) => a.go === "pay")) block("pay", w("payment"), d.pay);
  block("notes", w("notes"), d.notes);
  if (d.sign?.trim() || d.signPic?.src || K.accept || !K.money && !K.pay) {
    need(92 - 20 * snug);
    y = Math.max(y + 58 - 14 * snug, Math.min(y + 90 - 30 * snug, bottom - 26));
    const spot = (x, label, pic, who) => {
      const long = Math.min(180, x1 - x);
      if (pic?.src) { const k = Math.min(150 / pic.w, 46 / pic.h, 1.5); p.img(pic.src, x + 4, y - pic.h * k - 2, pic.w * k, pic.h * k); }
      p.line(x, y, x + long, y, { stroke: "#8b8994", lw: 0.7 });
      p.text(who || label, x, y + 13, st(8.8, { color: GREY }));
    };
    const mine = d.sign?.trim() || d.signPic?.src, right = mine ? Math.max(x0 + 200, x1 - 180) : x0;
    if (mine) spot(x0, w("signed"), d.signPic, d.sign);
    if (!K.money && !K.pay) spot(right, "", null, `${w("gotGoods")}, ${w("date").toLowerCase()}`);
    if (K.accept) spot(right, "", null, `${w("signed")}, ${w("date").toLowerCase()}`);
    p.area("sign", x0 - 4, y - 50, 190, 68);
    y += 20;
  }

  // ── The foot of every page
  pages.forEach((q, i) => {
    const left = i || design !== "side" ? M : x0;
    if (d.foot?.trim()) { wrap(d.foot.trim(), W - left - M - 70, st(8.5)).slice(0, 2).forEach((l, k) => q.text(l, left, H - 38 + k * 11, st(8.5, { color: GREY }))); q.area("foot", left - 4, H - 50, W - left - M - 60, 30); }
    if (pages.length > 1) q.text(`${w("page")} ${i + 1} ${w("of")} ${pages.length}`, W - M, H - 38, st(8.5, { color: GREY, align: "right" }));
  });
  return pages;
}
// The price as typed when it has more places than the currency (0.0375 for each), else like all amounts.
function priceText(v, d) {
  const n = num(typed(v, d.numbers)), places = placesOf(d.currency), part = n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 6 }).split(".")[1]?.length ?? 0, k = Math.max(places, part);
  return plainAmount(BigInt(Math.round(n * 10 ** k)), k, d.numbers);
}

// A slip from a till: 80 mm wide, as long as it has to be
function drawTill(d) {
  const W = 226.77, M = 14, inner = W - 2 * M, w = (k) => word(k, d.lang), S = sumsOf("receipt", d), plain = (n) => plainAmount(n, placesOf(d.currency), d.numbers);
  const st = (size = 9, o = {}) => ({ size, font: "mono", ...o }), p = new Page(W, 10), [name = "", ...address] = lines(d.from);
  let y = 16;
  if (d.logo?.src) { const k = Math.min(110 / d.logo.w, 50 / d.logo.h, 1.5); p.img(d.logo.src, W / 2 - (d.logo.w * k) / 2, y, d.logo.w * k, d.logo.h * k); y += d.logo.h * k + 8; }
  let top = y;
  y = p.para(name, M, y, inner, st(12, { bold: true, align: "center" }));
  for (const l of address) y = p.para(l, M, y, inner, st(8.5, { align: "center" }));
  p.area("from", M, top, inner, y - top);
  const rule = () => { y += 7; p.line(M, y, W - M, y, { stroke: INK, dash: [2.5, 2.5], lw: 0.8 }); y += 8; };
  const pair = (a, b, o) => { p.text(cut(a, inner - widthOf(b, st(9, o)) - 8, st(9, o)), M, y + 9, st(9, o)); p.text(b, W - M, y + 9, st(9, { ...o, align: "right" })); y += 13.5; };
  rule();
  for (const k of KINDS.receipt.facts) { const v = isDate(k) ? dateText(d[k], d.dates, d.lang) : d[k]; if (String(v ?? "").trim()) { p.area(k, M, y, inner, 13); pair(w(k), cut(String(v), inner * 0.62, st(9))); } }
  rule();
  d.items.forEach((i, k) => {
    const l = S.lines[k];
    if (!i.what?.trim() && l.amount == null) return;
    top = y;
    y = p.para(i.what || " ", M, y, inner, st(9, { lead: 1.35 }));
    if (l.amount != null) pair(`  ${count(i.qty, d.numbers) || 1} x ${priceText(i.price, d)}${num(i.off) > 0 ? ` -${percent(num(i.off))}` : ""}`, plain(l.amount));
    p.area(`items.${k}`, M, top, inner, y - top);
  });
  rule();
  top = y;
  if (S.discount || (d.taxMode === "add" && S.tax)) pair(w("subtotal"), plain(S.subtotal));
  if (S.discount) pair(w("off"), plain(-S.discount));
  const taxes = () => S.taxes.forEach((t) => (t.half != null ? [d.half1, d.half2].forEach((n) => pair(`${n} ${percent(t.rate / 2)}`, plain(t.half))) : pair(`${d.taxName || "Tax"} ${percent(t.rate)}`, plain(t.tax))));
  if (d.taxMode === "add") taxes();
  if (S.rounding) pair(w("rounding"), plain(S.rounding));
  y += 4;
  const all = amount(S.total, d.currency, d.numbers), big = sizeFor(all, inner - widthOf(w("total"), st(13, { bold: true })) - 10, st(15, { bold: true }), 8);
  p.text(w("total"), M, y + 13, st(13, { bold: true })); p.text(all, W - M, y + 13, st(big, { bold: true, align: "right" })); y += 22;
  if (d.taxMode === "in" && S.taxes.length) { p.text(w("including"), M, y + 9, st(8.5)); y += 12; taxes(); }
  p.area("sums", M, top, inner, y - top);
  if (d.inWords) y = p.para(amountInWords(S.total, d.currency, d.numbers === "in"), M, y + 4, inner, st(8.5));
  if (d.to?.trim()) { rule(); top = y; y = p.para(`${w("gotFrom")}: ${lines(d.to).join(", ")}`, M, y, inner, st(8.5)); p.area("to", M, top, inner, y - top); }
  if (d.pay?.trim()) { rule(); y = p.para(d.pay.trim(), M, y, inner, st(8.5)); }
  if (d.notes?.trim()) { rule(); top = y; y = p.para(d.notes.trim(), M, y, inner, st(9, { align: "center" })); p.area("notes", M, top, inner, y - top); }
  if (d.foot?.trim()) y = p.para(d.foot.trim(), M, y + 6, inner, st(8, { align: "center" }));
  p.h = y + 20;
  return [p];
}
