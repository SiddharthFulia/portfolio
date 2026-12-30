import assert from "node:assert/strict";
import { num } from "../../src/tools/parts/numbers.js";
import { barcode } from "../../src/tools/kits/business/barcode.js";
import { later } from "../../src/tools/kits/business/growth.js";
import { drawDocument, unread } from "../../src/tools/kits/business/paperwork.js";
import { planOf } from "../../src/tools/kits/business/plan.js";
import { share, sumUp } from "../../src/tools/kits/business/sums.js";
import { decide, hoursOf, timeOf } from "../../src/tools/kits/business/tallies.js";

const day = (d) => new Date(d).toISOString().slice(0, 10);
const stat = (r, name) => r.stats.find(([k]) => k === name)?.[1];
/** Presses PDF and reads the pages back. */
const pdfWords = async (page, { save, words }) => { const f = await save(page.getByRole("button", { name: "PDF", exact: true })); assert.match(f.name, /\.pdf$/); return { name: f.name, pages: await words(f.bytes), bytes: f.bytes }; };
const fill = async (page, values) => { for (const [label, v] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(v); };
/** Spaces are left out: the reader puts one wherever the font changes. */
const says = (text, ...parts) => { const flat = text.replace(/\s+/g, ""); for (const p of parts) assert.ok(flat.includes(p.replace(/\s+/g, "")), `the PDF does not say "${p}": ${flat.slice(0, 700)}`); };
const has = (r, name, value) => { assert.equal(stat(r, name), value, `${name}: ${stat(r, name)}`); return true; };

export default {
  "make-invoice": [
    // 3 x 33.335 = 100.005 becomes 100.01; 10% off is shared out over both rates; by hand: 90.01 x 19% = 17.10, 44.98 x 7% = 3.15
    { do: async (page, help) => {
      await page.getByRole("button", { name: "Empty page" }).click();
      await fill(page, { From: "Müller & Søn\nWeg 1", Customer: "Ann\nRoad 2", "Description, line 1": "First", "Quantity, line 1": "3", "Price, line 1": "33.335", "VAT %, line 1": "19" });
      await page.getByRole("button", { name: "Add a line" }).click();
      await fill(page, { "Description, line 2": "Second", "Quantity, line 2": "2", "Price, line 2": "24,99", "VAT %, line 2": "7", "Discount on everything": "10" });
      const { pages, name } = await pdfWords(page, help);
      assert.equal(name, "Invoice INV-0001.pdf"); assert.equal(pages.length, 1);
      says(pages[0], "Müller & Søn", "33.335", "100.01", "49.98", "149.99", "-15.00", "VAT 19% on 90.01", "17.10", "VAT 7% on 44.98", "3.15", "155.24");
    } },
    // other alphabets and a sign that PDF fonts don't have are real text too; CGST and SGST are rounded one by one
    { do: async (page, help) => {
      await page.getByRole("button", { name: "Empty page" }).click();
      await fill(page, { From: "हिन्दी प्रकाशन\n東京", "Price, line 1": "123410.10", "VAT %, line 1": "5" });
      await page.getByLabel("Currency", { exact: true }).selectOption("INR"); await page.getByLabel("Numbers", { exact: true }).selectOption("in");
      await page.getByText("Show it as two halves").click(); await page.getByText("Write the total in words").click();
      const { pages } = await pdfWords(page, help);
      says(pages[0], "हिन्दी", "東京", "₹1,23,410.10", "CGST 2.5% on 1,23,410.10", "₹3,085.25", "₹1,29,580.60", "One lakh twenty-nine thousand five hundred eighty rupees and sixty paise");
    } },
    { do: async (page, help) => { // long lists go on to a second page, and the design changes
      for (let i = 0; i < 24; i++) await page.getByRole("button", { name: "Add a line" }).click();
      for (let i = 4; i <= 27; i++) await page.getByLabel(`Description, line ${i}`, { exact: true }).fill(`Row ${i}`);
      await page.getByRole("radio", { name: "Side" }).click();
      const { pages } = await pdfWords(page, help); assert.equal(pages.length, 2); says(pages[1], "Page 2 of 2", "2,688.00");
    } },
    { do: async (page) => { await page.getByRole("button", { name: "Empty page" }).click(); await page.getByRole("button", { name: "PDF", exact: true }).click(); await page.getByText("The page is still empty").waitFor(); } },
    { do: async (page) => { // one tab stop for the designs, the arrows go through them
      const radio = (name) => page.getByRole("radiogroup", { name: "Design" }).getByRole("radio", { name, exact: true }); assert.equal(await page.getByRole("radiogroup", { name: "Design" }).locator("[tabindex='0']").count(), 1);
      await radio("Clean").focus(); await page.keyboard.press("ArrowRight"); assert.equal(await radio("Band").getAttribute("aria-checked"), "true"); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); assert.equal(await radio("Side").getAttribute("aria-checked"), "true"); assert.ok(await radio("Side").evaluate((e) => e === document.activeElement));
    } },
    { do: async (page, help) => { // a quantity with its unit, and a price nobody can read
      await page.getByRole("button", { name: "Empty page" }).click(); await fill(page, { From: "A", "Description, line 1": "Work", "Quantity, line 1": "3 h", "Price, line 1": "abc" });
      await page.getByText('I can\'t read "abc" as a number').first().waitFor(); assert.equal(await page.getByLabel("Price, line 1", { exact: true }).getAttribute("aria-invalid"), "true");
      await fill(page, { "Price, line 1": "1,00,000" }); await page.getByText("I can't read").first().waitFor({ state: "detached" }); says((await pdfWords(page, help)).pages[0], "3 h", "300,000.00");
    } },
    { do: async () => {
      assert.deepEqual(["1,00,000", "12,34,567.5", "₹ 1,00,00,000", "Rs. 500/-", "1,234", "12,5"].map(num), [100000, 1234567.5, 10000000, 500, 1234, 12.5]); assert.ok(Number.isNaN(num("1,23,45")));
      const sum = (style, qty, price) => sumUp({ items: [{ qty, price }], style }).total; assert.equal(sum("de", "1.000", "1.234,50"), 123450000n); assert.equal(sum("en", "2", "1.234"), 247n);
      assert.deepEqual(unread("invoice", { items: [{ qty: "dozen", price: "5" }, { price: "x", tax: "y" }], taxMode: "add", off: "a lot" }).map((x) => x.slice(0, 2)), [[0, "quantity"], [1, "price"], [1, "tax"], [null, "discount on everything"]]);
      const parts = [-700n, 5000n, 333n]; const got = share(1000n, parts); assert.equal(got.reduce((a, b) => a + b), 1000n); got.forEach((x, i) => assert.ok(Math.abs(Number(x) - (1000 * Number(parts[i])) / 4633) < 1, "never more than a cent off, also with a line below zero"));
      // a page is saved where a little less air is enough, nothing runs off a page, and the total keeps its words
      const many = (n, design, paper) => drawDocument("invoice", { items: Array.from({ length: n }, (_, i) => ({ what: `Line ${i + 1}`, qty: "2", price: "10" })), from: "A\nB", to: "C\nD", design, paper, color: "#112233", taxMode: "none", numbers: "en", date: "2026-12-30", currency: "GBP", dates: "long", lang: "en", inWords: true, notes: "Thank you.", sign: "A. Example" });
      for (const paper of ["a4", "letter"]) for (const design of ["clean", "band", "classic", "side"]) for (const n of [1, 13, 20, 30, 60]) {
        const pages = many(n, design, paper), said = pages.map((p) => p.words?.() ?? JSON.stringify(p));
        const at = said.findIndex((t) => t.includes("Amount") && t.includes(`Line ${n}`)); assert.ok(at >= 0, `${design} ${n}`);
        assert.equal(said.findIndex((t) => /pounds/i.test(t)), said.findIndex((t) => t.includes("Total")), `${design} ${paper} ${n}: the words are beside the total`);
        if (n === 13) assert.equal(pages.length, 1, `${design} ${paper}: 13 lines on one page`); if (n === 30) assert.ok(pages.length <= 2, `${design} ${paper}: 30 lines on two pages`);
      }
      for (const design of ["clean", "band", "classic", "side"]) drawDocument("invoice", { items: [{ what: "Tiny", qty: "0.0000001", price: "0.0000001" }], design, color: "#112233", taxMode: "none", paper: "a4", numbers: "en", date: "2026-12-30" });
    } },
    { do: async (page) => { await fill(page, { Number: "A-099" }); await page.getByRole("button", { name: "Next one" }).click(); await page.waitForFunction(() => [...document.querySelectorAll("input")].some((i) => i.value === "A-100")); assert.equal(await page.getByLabel("Customer", { exact: true }).inputValue(), ""); } },
  ],
  "make-receipt": [
    { do: async (page, help) => { const { pages, bytes } = await pdfWords(page, help); says(pages[0], "Corner Coffee", "2 x 18.90", "37.80", "42.05", "Forty-two and 05/100"); assert.ok(Math.abs((await help.pdf(bytes)).getPage(0).getWidth() - 226.77) < 0.1, "80 mm wide"); } },
    { do: async (page, help) => { await page.getByRole("radio", { name: "Band" }).click(); await page.getByRole("radio", { name: "In the prices" }).click(); await page.getByLabel("Rate for every line", { exact: true }).fill("20"); const { pages } = await pdfWords(page, help); says(pages[0], "Received", "42.05", "including VAT 20%", "7.01"); } },
  ],
  "make-quote": [
    { do: async (page, help) => {
      says((await pdfWords(page, help)).pages[0], "Quote", "Q-0018", "Valid until", "2,078.40", "Signature, date"); // (960 + 540 + 232) x 1.2
      await page.getByRole("button", { name: "Invoice", exact: true }).click(); await page.waitForURL(/make-invoice/); await page.getByLabel("Description, line 2", { exact: true }).waitFor();
      says((await pdfWords(page, help)).pages[0], "Invoice", "Oak worktop, 3.2 m", "2,078.40", "Q-0018");
    } },
  ],
  "purchase-order": [{ do: async (page, help) => says((await pdfWords(page, help)).pages[0], "Purchase order", "Supplier", "Deliver to", "0.42", "105.00", "51.60", "156.60") }],
  "delivery-note": [{ do: async (page, help) => { const { pages } = await pdfWords(page, help); says(pages[0], "Delivery note", "Ordered", "Delivered", "24", "18", "Received in good order"); } }],
  "credit-note": [{ do: async (page, help) => says((await pdfWords(page, help)).pages[0], "Credit note", "INV-0042", "49.00", "9.80", "Total credit", "58.80") }],
  "pay-statement": [{ do: async (page, help) => { await page.getByLabel("Amount, line 4", { exact: true }).fill("142.55"); says((await pdfWords(page, help)).pages[0], "Pay statement", "2,998.50", "-554.85", "Net pay", "2,443.65"); } }],
  "business-card": [
    { do: async (page, help) => { const { pages } = await pdfWords(page, help); assert.equal(pages[0].split("Furniture maker").length - 1, 10); } },
    { with: { print: "shop", design: "dark" }, do: async (page, help) => { const { bytes } = await pdfWords(page, help), p = (await help.pdf(bytes)).getPage(0); assert.ok(Math.abs(p.getWidth() - (91 * 72) / 25.4) < 0.01 && Math.abs(p.getHeight() - (61 * 72) / 25.4) < 0.01, "85 x 55 mm and 3 mm around"); } },
    { with: { name: "", company: "" }, do: async (page) => { await page.getByText("Write a name or a company").waitFor(); } },
  ],
  "write-letter": [{ do: async (page, help) => { await page.getByLabel("Letter", { exact: true }).fill("A sentence that goes on.\n".repeat(90)); const { pages } = await pdfWords(page, help); assert.ok(pages.length >= 2); says(pages[0], "Shelves for your new shop", "Harbour Books Ltd"); says(pages.at(-1), "Kind regards", "Robin Example"); } }],
  "make-certificate": [
    { with: { names: "Ada\nGrace\nŁukasz Żółć" }, do: async (page, help) => { const { pages } = await pdfWords(page, help); assert.equal(pages.length, 3); says(pages[2], "Łukasz Żółć", "Certificate of completion"); } },
    { with: { names: " " }, do: async (page) => { await page.getByText("Write the name of the person").waitFor(); } },
  ],
  "name-badges": [{ with: { people: "Ada Example, Speaker\nBob" }, do: async (page, help) => says((await pdfWords(page, help)).pages[0], "Ada", "Example", "Speaker", "Bob") }],
  "label-sheet": [{ with: { sheet: "21", skip: 20, copies: 1 }, do: async (page, help) => { const { pages } = await pdfWords(page, help); assert.equal(pages.length, 2); says(pages[0], "Harbour Books Ltd"); says(pages[1], "Ada Example", "Grace Sample"); } }],
  "price-tags": [{ with: { list: "Mug ; £12.75 ; £15.00 ; Blue" }, do: async (page, help) => says((await pdfWords(page, help)).pages[0], "Mug", "£12", "75", "£15.00", "Blue") }],
  "door-sign": [{ do: async (page, help) => says((await pdfWords(page, help)).pages[0], "We are", "open", "10 to 16", "closed") }],
  "barcode-generator": [
    // every kind as a reader sees it: enough white on both sides, inside of a frame too, and the bars of its code
    ...Object.entries({ ean13: "590123412345", ean8: "9638507", upc: "03600029145", code128: "BOX-0042", code39: "SHELF 3", itf14: "1540014128876" }).map(([kind, text]) => ({ with: { kind, text }, do: async (page, { save, image }) => {
      const p = await image((await save(page.getByRole("button", { name: "Picture", exact: true }))).bytes), want = barcode(kind, text), y = Math.round(p.height * 0.4), all = [];
      for (let x = 0; x < p.width; x++) { const on = p.at(x, y)[0] < 128; if (all.at(-1)?.on === on) all.at(-1).n++; else all.push({ on, n: 1 }); }
      const out = kind === "itf14" ? 2 : 0, [left, ...bars] = all.slice(out, all.length - out), right = bars.pop(), k = bars.reduce((sum, r) => sum + r.n, 0) / want.bits.length;
      assert.equal(bars.map((r) => (r.on ? "1" : "0").repeat(Math.round(r.n / k))).join(""), want.bits);
      for (const r of [left, right]) assert.ok(!r.on && r.n / k > want.quiet - 0.2, `${r.n / k} of white beside the bars, ${want.quiet} are needed`);
      if (out) for (const r of [all[1], all.at(-2)]) assert.equal(Math.round(r.n / k), 4);
    } })),
    // read back from the picture: bars and gaps of an EAN-13 whose modules are printed in the standard's own example
    { with: { kind: "ean13", text: "590123412345" }, do: async (page, { save, image }) => {
      const f = await save(page.getByRole("button", { name: "Picture", exact: true })), p = await image(f.bytes), y = Math.round(p.height * 0.4), row = Array.from({ length: p.width }, (_, x) => p.at(x, y)[0] < 128);
      const from = row.indexOf(true), to = row.lastIndexOf(true) + 1, k = (to - from) / 95;
      assert.equal(Array.from({ length: 95 }, (_, i) => (row[Math.floor(from + (i + 0.5) * k)] ? 1 : 0)).join(""), "10100010110100111011001100100110111101001110101010110011011011001000010101110010011101000100101");
    } },
    { with: { kind: "ean13", text: "5901234123450" }, do: async (page) => { await page.getByText("should be 7").waitFor(); } },
    { with: { kind: "code39", text: "naïve" }, do: async (page) => { await page.getByText("Use Code 128 for anything else").waitFor(); } },
  ],
  "email-signature": [{ with: { name: "Ann <b>X</b>", contact: "ann@site.example\n+44 20 0000\nsite.example\njavascript:alert(1)" }, do: async (page) => {
    const html = await page.locator("iframe").getAttribute("srcdoc"); assert.match(html, /mailto:ann@site\.example/); assert.match(html, /tel:\+44200000/); assert.match(html, /https:&#47;|https:\/\/site\.example/); assert.ok(!/href="javascript/i.test(html) && !html.includes("<b>X</b>"));
    await page.getByRole("button", { name: "Copy the signature" }).click(); await page.getByRole("button", { name: "Copied" }).waitFor();
    assert.match(await page.evaluate(async () => (await (await navigator.clipboard.read())[0].getType("text/html")).text()), /ann@site/);
  } }],
  "simple-agreement": [{ with: { kind: "secret", a: "Firm A, Road 1", b: "Firm B, Road 2" }, do: async (page, help) => { const { pages } = await pdfWords(page, help); says(pages[0], "Agreement on confidentiality", "Firm A, Road 1", "Firm A and Firm B want to talk"); } }],
  "swot-analysis": [
    { do: async (page, help) => { await fill(page, { Strengths: "One <b>saw</b>\nTwo hands" }); says((await pdfWords(page, help)).pages[0], "Strengths", "One <b>saw</b>", "Two hands", "Threats"); } },
    { with: { s: " ", w: " ", o: " ", t: " " }, do: async (page) => { await page.getByText("at least one point").waitFor(); } },
  ],
  "business-model-canvas": [{ do: async (page, help) => { await fill(page, { Channels: "By bicycle" }); says((await pdfWords(page, help)).pages[0], "Key partners", "Value propositions", "By bicycle", "Revenue streams"); } }],
  "sales-funnel": [
    { with: { text: "Seen: 1,000\nClicked: 250\nPaid: 10" }, do: async (page, help) => says((await pdfWords(page, help)).pages[0], "1% from top to bottom", "25% go on", "750 lost", "4% go on", "240 lost, the weakest step") },
    { with: { text: "Seen: 10\nPaid: 20" }, do: async (page) => { await page.getByText("same or fewer").waitFor(); } },
  ],
  "org-chart": [
    { with: { text: "Ada, Head\n  Ben\n    Cid, Saw\n  Dee" }, do: async (page, help) => {
      const { pages } = await pdfWords(page, help); says(pages[0], "Ada", "Head", "Ben", "Cid", "Saw", "Dee");
      // Ben stands above Cid, Dee as high as Ben, Ada above both
      const at = await page.locator(".bz-sheet text").evaluateAll((l) => Object.fromEntries(l.map((e) => [e.textContent, [+e.getAttribute("x") + +(e.getAttribute("textLength") ?? 0) / 2, +e.getAttribute("y")]])));
      assert.ok(Math.abs(at.Ben[0] - at.Cid[0]) < 0.1 && at.Ben[1] < at.Cid[1] && Math.abs(at.Ben[1] - at.Dee[1]) < 0.1 && at.Ada[1] < at.Ben[1] && at.Ben[0] < at.Ada[0] && at.Ada[0] < at.Dee[0], JSON.stringify(at));
    } },
    { with: { text: " " }, do: async (page) => { await page.getByText("Write one name").waitFor(); } },
  ],
  "mind-map": [{ do: async (page, help) => { await page.getByLabel("Your thoughts", { exact: true }).fill("Trip\n\tTrain\n\t\tNight train\n\tBoat"); says((await pdfWords(page, help)).pages[0], "Trip", "Train", "Night train", "Boat"); const svg = await help.save(page.getByRole("button", { name: "SVG" })); assert.match(svg.name, /Mind map Trip\.svg/); assert.match(svg.bytes.toString("utf8"), /^<svg[\s\S]*Night train[\s\S]*<\/svg>$/); } }],
  "gantt-chart": [
    { do: async (page) => {
      // worked out on a calendar: 2 January 2026 is a Friday, so three weekdays end on Tuesday the 6th
      const { tasks } = planOf("Part one\nA ; 2026-01-02 ; 3 ; 50\nB ; after A ; 5\nC ; after A, B ; 0\nD ; 31.12.2025 ; 2026-01-01", true), d = (t) => new Date(t).toISOString().slice(0, 10);
      assert.deepEqual(tasks.map((t) => [t.name, d(t.start), d(t.end)]), [["A", "2026-01-02", "2026-01-06"], ["B", "2026-01-07", "2026-01-13"], ["C", "2026-01-14", "2026-01-14"], ["D", "2025-12-31", "2026-01-01"]]);
      assert.equal(d(planOf("A ; 2028-02-28 ; 3", false).tasks[0].end), "2028-03-01");
      await page.getByLabel("Tasks", { exact: true }).fill("A ; 2026-01-02 ; 3\nB ; after X ; 2"); await page.getByText('no task above it has this name').waitFor();
      await page.getByLabel("Tasks", { exact: true }).fill("A ; 01/02/2026 ; 3"); await page.getByText("Write a date like 2026-01-31").waitFor();
    } },
    { with: { title: "Plan X", text: "A ; 2026-01-02 ; 3" }, do: async (page, help) => says((await pdfWords(page, help)).pages[0], "Plan X", "2 Jan to 6 Jan 2026", "January 2026", "2 Jan - 6 Jan") },
  ],
  "task-board": [
    { do: async (page, help) => {
      const cards = (col) => page.locator(`[data-col=${col}] .bz-card-text`).evaluateAll((l) => l.map((e) => e.value));
      await page.getByLabel("New card in To do").fill("Buy glue"); await page.keyboard.press("Enter");
      assert.equal((await cards("todo")).at(-1), "Buy glue");
      // with the mouse to the top of the last column
      const from = await page.locator("[data-col=todo] .bz-card").last().locator(".bz-grip").boundingBox(), to = await page.locator("[data-col=done] .bz-card").first().boundingBox();
      await page.mouse.move(from.x + 10, from.y + 20); await page.mouse.down(); await page.mouse.move(from.x + 40, from.y + 10, { steps: 3 }); await page.mouse.move(to.x + 30, to.y + 6, { steps: 8 }); await page.waitForTimeout(80); await page.mouse.up();
      assert.deepEqual(await cards("done"), ["Buy glue", "Invoice for the kitchen"]);
      // and with the keyboard one column back, then up
      await page.getByRole("button", { name: /^Move: Buy glue/ }).focus(); await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(60); await page.keyboard.press("ArrowUp"); await page.waitForTimeout(60);
      assert.deepEqual(await cards("wait"), ["Buy glue", "Permit for the sign"]);
      says((await pdfWords(page, help)).pages[0], "Task board", "In progress", "Buy glue");
      const text = await help.save(page.getByRole("button", { name: "Text" })); assert.match(text.bytes.toString("utf8"), /## Waiting\n- \[ \] Buy glue/);
      await page.waitForTimeout(1200); await page.reload(); await page.getByRole("button", { name: /^Move: Buy glue/ }).waitFor();
    } },
  ],
  "priority-board": [{ phone: true, do: async (page, help) => {
    // with a finger on the grip
    const grip = page.getByRole("button", { name: /^Move: Leak/ }), a = await grip.boundingBox(), b = await page.locator("[data-col=b] header").boundingBox(), cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await touch("touchStart", a.x + 12, a.y + 20); for (let i = 1; i <= 8; i++) await touch("touchMove", a.x + 12 + i * 4, a.y + 20 + ((b.y - a.y) * i) / 8); await page.waitForTimeout(80); await touch("touchEnd");
    assert.equal(await page.locator("[data-col=b] .bz-card-text").evaluateAll((l) => l.map((e) => e.value).includes("Leak in the workshop roof")), true);
    await page.getByLabel("Done: Plan the summer course").click(); says((await pdfWords(page, help)).pages[0], "Do it now", "Leak in the workshop roof");
  } }],
  "decision-matrix": [{ do: async (page, help) => {
    // by hand: (8 x 9 + 9 x 3 + 5 x 7 + 6 x 5) / 280 = 58.6, (48 + 81 + 20 + 24) / 280 = 61.8, (16 + 63 + 45 + 60) / 280 = 65.7
    const d = decide(["A", "B", "C"], [{ weight: 8 }, { weight: 9 }, { weight: 5 }, { name: "City", weight: 6 }], [[9, 6, 2], [3, 9, 7], [7, 4, 9], [5, 4, 10]]);
    assert.deepEqual(d.points.map((x) => x.toFixed(1)), ["58.6", "61.8", "65.7"]); assert.deepEqual(d.turns.at(-1), ["City", "B"]);
    await page.getByText("65.7 of 100").waitFor(); await page.getByRole("button", { name: "Remove Costs to run" }).click(); await page.getByText("60.4 of 100").waitFor(); // C: 139 / 230
    says((await pdfWords(page, help)).pages[0], "Which van do we buy?", "Electric, new", "60.4");
  } }],
  "time-sheet": [{ do: async (page, help) => {
    const row = (from, to, pause = "") => ({ from, to, pause }), min = (...r) => hoursOf(r).total;
    assert.equal(min(row("9:00", "17:30", "45")), 465); assert.equal(min(row("22:00", "6:15", "30")), 465); assert.equal(min(row("0:00", "24:00")), 1440);
    assert.equal(hoursOf([row("9:00", "10:07")], { rate: "19.99" }).pay, 22.32); // 67 / 60 x 19.99 = 22.3222
    assert.equal(hoursOf([row("9:00", "10:08")], { step: 15 }).total, 75); assert.equal(timeOf("5pm"), 1020); assert.equal(timeOf("12am"), 0); assert.equal(timeOf("25:00"), null); assert.equal(timeOf("9:75"), null);
    await fill(page, { "From, line 1": "8.00", "To, line 1": "16:00", "Break in minutes, line 1": "30", "Pay for an hour": "20" }); // 7.5 + 8 + 7 + 8 + 5.5 = 36 hours
    says((await pdfWords(page, help)).pages[0], "Time sheet", "36:00 (36.00 hours)", "720.00", "Cut and glue");
    await fill(page, { "To, line 2": "late" }); await page.getByText("Line 2: write times like").waitFor();
  } }],
  "meeting-cost": [
    { with: { people: 10, by: "hour", hour: "36", plan: 60, often: 10 }, do: async (page) => {
      await page.getByText("3,600.00").waitFor(); // 10 people x 36 x 1 hour x 10 times
      await page.getByRole("button", { name: "Start" }).click(); await page.waitForTimeout(2300); await page.getByRole("button", { name: "Pause" }).click();
      const n = Number(await page.locator(".bz-meter-sum").innerText()); assert.ok(n >= 0.2 && n <= 0.4, `${n} after about 2.3 seconds at 0.10 each`);
      await page.waitForTimeout(500); assert.equal(Number(await page.locator(".bz-meter-sum").innerText()), n, "stands still while it is paused");
    } },
    { with: { pay: "a lot" }, do: async (page) => { await page.getByText("Write the average pay").waitFor(); } },
  ],
  "margin-and-markup": [
    { with: { know: "price", cost: "80", price: "100" }, want: (r) => has(r, "Margin", "20%") && has(r, "Markup", "25%") && r.big.value === "20%" },
    { with: { know: "margin", cost: "60", margin: "40" }, want: "100.00" }, // 60 / 0.6
    { with: { know: "markup", cost: "60", markup: "50" }, want: "90.00" },
    { with: { know: "cost", price: "50", margin: "30" }, want: "35.00" },
    { with: { know: "price", cost: "10", price: "8" }, want: (r) => r.big.value === "-25%" && /loses/.test(r.note) },
    { with: { know: "margin", margin: "100" }, error: /less than 100/ },
  ],
  "discounts-in-a-row": [
    { with: { price: "100", list: "20, 10" }, want: (r) => r.big.value === "72.00" && /28%/.test(r.big.note) },
    { with: { price: "100", list: "12,5 10" }, want: "78.75" }, // 12.5% written with a comma, then 10%
    { with: { price: "250", list: "20 10 5", tax: "20" }, want: "205.20" }, // 250 x 0.8 x 0.9 x 0.95 x 1.2
    { with: { list: "ten" }, error: /can't read/ },
  ],
  "commission-calculator": [
    { with: { sales: "30000", steps: "0: 5%\n10000: 7%\n25000: 10%" }, want: "2,050.00" }, // 500 + 1050 + 500
    { with: { sales: "30000", steps: "0: 5%\n10000: 7%\n25000: 10%", how: "all" }, want: "3,000.00" },
    { with: { sales: "500", steps: "1000: 5" }, want: "0.00" },
    { with: { steps: "from ten" }, error: /can't read/ },
  ],
  "quantity-prices": [
    { with: { qty: "95" }, want: (r) => r.big.value === "855.00" && /Ordering 100 instead costs 800\.00/.test(r.note) },
    { with: { qty: "95", how: "part" }, want: "904.00" }, // 49 at 10 and 46 at 9
    { with: { qty: "120", how: "part" }, want: "1,108.00" }, // 49 x 10 + 50 x 9 + 21 x 8
    { with: { qty: "0.5" }, error: /smallest step/ },
  ],
  "freelance-rate": [
    { with: { net: "30000", tax: "25", costs: "6000", off: 7, days: 5, hours: 5 }, want: "40.89" }, // (40000 + 6000) / (45 x 25)
    { with: { tax: "100" }, error: /less than 100/ },
  ],
  "project-price": [
    { with: { tasks: "Design: 10-20\nBuild 30", rate: "50", extra: "100", spare: 20, off: "" }, want: "2,800.00" }, // 45 h x 1.2 x 50 + 100
    { with: { tasks: "Design: 10", rate: "50", extra: "", spare: 0, off: "10" }, want: "450.00" },
    { with: { tasks: "Design" }, error: /hours in "Design"/ },
  ],
  "break-even": [
    { with: { fixed: "10000", price: "50", each: "30", plan: "600" }, want: (r) => r.big.value === "500 pieces" && has(r, "Result with 600", "2,000.00") },
    { with: { fixed: "100", price: "3", each: "0" }, want: "34 pieces" },
    { with: { price: "5", each: "6" }, error: /never cover/ },
  ],
  "runway-calculator": [
    { with: { cash: "100000", out: "10000", in: "", growth: "", more: "" }, want: "10 months" },
    { with: { cash: "25", out: "10", in: "0", growth: "0", more: "0" }, want: "2.5 months" },
    { with: { cash: "100", out: "10", in: "10", growth: "0", more: "0" }, want: "Over 10 years" },
    { with: { cash: "a lot" }, error: /how much money/ },
    { with: { cash: "1,00,000", out: "10,000", in: "", growth: "", more: "" }, want: "10 months" },
    { do: async () => { const at = (m, y, mo, d) => { const x = later(m, new Date(y, mo - 1, d)); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; }; assert.equal(at(1, 2026, 1, 31), "2026-2-28", "no jump over February"); assert.equal(at(1.5, 2026, 1, 1), "2026-2-15"); assert.equal(at(12.9, 2026, 12, 30), "2028-1-26"); } },
  ],
  "growth-rate": [
    { with: { from: "100", to: "200", time: "5" }, want: (r) => r.big.value === "14.87%" && has(r, "Doubles in", "5 years") },
    { with: { from: "100", to: "50", time: "1" }, want: "-50%" },
    { with: { how: "row", row: "100 110 121", unit: "month" }, want: (r) => r.big.value === "10%" && has(r, "In a year at this pace", "213.8%") }, // 1.1^12 = 3.138
    { with: { from: "0" }, error: /above zero/ },
  ],
  "customer-value": [
    { with: { pays: "50", margin: "80", churn: "5", spent: "2000", won: "10" }, want: (r) => r.big.value === "800.00" && has(r, "Value to cost", "4.0 : 1") && has(r, "Paid back after", "5.7 months") }, // 40 + 38 + 36.1 + 34.3 + 32.6 = 181 after five months, 19 of the next 31 are missing
    { with: { pays: "50", margin: "80", churn: "25", spent: "2000", won: "10" }, want: (r) => has(r, "Paid back after", "never") },
    { with: { churn: "0" }, error: /more than 0/ },
  ],
  "mrr-forecast": [
    { with: { now: "1000", fresh: "0", grow: "0", churn: "10", up: "0", months: 3 }, want: "729.00" },
    { with: { now: "1000", fresh: "100", grow: "10", churn: "5", up: "2", months: 3 }, want: "1,234.46" }, // worked out in python
    { with: { churn: "120" }, error: /0 to 100/ },
  ],
  "ab-test": [ // the values are from math.erfc in python
    { with: { na: "1000", ca: "100", nb: "1000", cb: "130" }, want: (r) => r.big.value === "p = 0.0355" && r.big.label === "B is better" && has(r, "z", "2.103") },
    { with: { na: "1000", ca: "100", nb: "1000", cb: "130", sure: "99" }, want: (r) => r.big.label === "Not decided yet" },
    { with: { na: "200", ca: "20", nb: "200", cb: "30" }, want: "p = 0.1306" },
    { with: { na: "1000", ca: "100", nb: "1000", cb: "100" }, want: "p = 1.0000" },
    { with: { na: "10", ca: "20" }, error: /More people/ },
  ],
  "return-on-investment": [
    { with: { cost: "1000", flows: "500\n400\n300\n100", rate: "10" }, want: (r) => r.big.value === "30%" && has(r, "Worth today (NPV)", "78.82") && has(r, "A year (IRR)", "14.49%") && has(r, "Money back after", "2.4 years") },
    { with: { cost: "100", flows: "110", rate: "" }, want: (r) => has(r, "A year (IRR)", "10%") },
    { with: { flows: "" }, error: /at least one year/ },
  ],
  "reorder-point": [
    { with: { use: "20", lead: "7", most: "30", late: "10", order: "50", hold: "2", now: "500" }, want: (r) => r.big.value === "300 are left" && /160/.test(r.big.note) && has(r, "Order each time", "604") && has(r, "Next order", "in 10 days") }, // sqrt(2 x 7300 x 50 / 2) = 604.15
    { with: { most: "1" }, error: /busiest/ },
  ],
  "depreciation-calculator": [
    { with: { cost: "10000", rest: "1000", years: 5 }, want: "1,800.00" },
    { with: { cost: "10000", rest: "1000", years: 5, how: "double" }, want: (r) => { assert.deepEqual(r.table.rows.map((x) => x[1]), ["4,000.00", "2,400.00", "1,440.00", "864.00", "296.00"]); return true; } },
    { with: { cost: "10000", rest: "1000", years: 5, how: "digits" }, want: (r) => { assert.deepEqual(r.table.rows.map((x) => x[1]), ["3,000.00", "2,400.00", "1,800.00", "1,200.00", "600.00"]); return true; } },
    { with: { cost: "100", rest: "200" }, error: /less than it cost/ },
  ],
  "employee-cost": [
    { with: { pay: "40000", tax: "20", extra: "1000", desk: "100", once: "", hours: 40, off: 30 }, want: (r) => r.big.value === "50,200.00" && has(r, "For each hour of work", "27.28") }, // 50200 / 1840
    { with: { pay: "" }, error: /gross pay/ },
  ],
  "payment-terms": [
    { with: { date: "2026-01-31", days: 30, off: "2", early: 10 }, want: (r) => r.big.copy === "2026-03-02" && has(r, "Not using it costs", "37.2% a year") && /44\.6%/.test(r.note) },
    { with: { date: "2028-01-10", terms: "month", days: 29 }, want: (r) => r.big.copy === "2028-02-29" },
    { with: { date: "2026-01-10", terms: "fixed", on: 31 }, want: (r) => r.big.copy === "2026-02-28" },
    { with: { date: "2026-01-10", terms: "fixed", on: 31, move: true }, want: (r) => r.big.copy === "2026-03-02" }, // the 28th is a Saturday
    { with: { date: "" }, error: /Choose the date/ },
  ],
  "late-payment-interest": [
    { with: { amount: "1000", due: "2026-03-01", paid: "2026-03-31", rate: "8" }, want: (r) => r.big.value === "6.58" && has(r, "To pay altogether", "1,006.58") },
    { with: { amount: "1000", due: "2026-03-01", paid: "2026-03-31", rate: "9", basis: "360", fee: "40" }, want: (r) => r.big.value === "7.50" && has(r, "To pay altogether", "1,047.50") },
    { with: { due: day("2026-03-10"), paid: day("2026-03-01") }, want: (r) => r.big.label === "Not late" },
    { with: { amount: "" }, error: /Write the amount/ },
  ],
};
