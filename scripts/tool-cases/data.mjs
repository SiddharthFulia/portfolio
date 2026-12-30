import assert from "node:assert/strict";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { writeXlsx } from "../../src/tools/kits/data/xlsx.js";
// A function in `want` may be made of asserts alone.

const T = "name,city,amount\nAda,London,10\nBob,Paris,20\nCy,London,5";
const has = (...parts) => (r) => { const s = JSON.stringify(r); for (const p of parts) assert.ok(s.includes(JSON.stringify(p).slice(1, -1)), `${p} is missing in ${s.slice(0, 300)}`); };
const rows = (want) => (r) => assert.deepEqual(r.table.rows.map((l) => l.map(String)), want);
const json = (want) => (r) => assert.deepEqual(JSON.parse(r.text), want);
/** Types into the first text field of a page of its own kind. */
const type = async (page, text, open = "Edit as text") => { await page.getByRole("button", { name: open }).click(); await page.locator(".tl-in textarea").first().fill(text); };
/** A workbook as some programs leave it: two formulas without the value they come to. */
const unsaved = () => {
  const files = unzipSync(writeXlsx([{ name: "One", rows: [["a", "b", "sum"], ["1", "2", "33"], ["3", "4", "77"]] }])), at = Object.keys(files).find((f) => /worksheets\/.*\.xml$/.test(f));
  files[at] = strToU8(strFromU8(files[at]).replace("<v>33</v>", "<f>A2+B2</f><v></v>").replace("<v>77</v>", "<f>A3+B3</f>"));
  return zipSync(files);
};
const drop = (page, name, body) => page.locator(".tl-page input[type=file]").first().setInputFiles({ name, mimeType: "", buffer: Buffer.from(body) });

const CASES = {
  // ── JSON ───────────────────────────────────────────────────────
  "json-formatter": [
    { in: '{"b":[1,2],"a":1.10}', want: '{\n  "b": [\n    1,\n    2\n  ],\n  "a": 1.10\n}' },
    { in: '{"b":1,"a":{"d":1,"c":2}}', with: { sort: true, step: "none" }, want: '{"a":{"c":2,"d":1},"b":1}' },
    { in: '{"id":12345678901234567890,"x":1e400}', with: { step: "none" }, want: '{"id":12345678901234567890,"x":1e400}' },
    { in: '{"a":[1,2]}', with: { short: true }, want: '{\n  "a": [1, 2]\n}' },
    { in: '{"a":1,}', error: /line 1, column 7: .*comma/i },
    { in: "{'a':1}", error: /quote/i },
    { in: '{"a":01}', error: /begins with a 0/ },
    { in: '[1,2', error: /line 1/i },
  ],
  "json-minify": [
    { in: '{ "a b" : [ 1 , 2 ] ,\n "c" : "x  y" }', want: '{"a b":[1,2],"c":"x  y"}' },
    { in: '{"a" 1}', error: /a : is missing/ },
  ],
  "json-repair": [
    { in: "{name: 'Ada', langs: ['a','b',], ok: True, none: None}", want: json({ name: "Ada", langs: ["a", "b"], ok: true, none: null }) },
    { in: '{"a": 1 // one\n "b": [1 2 3', want: json({ a: 1, b: [1, 2, 3] }) },
    { in: '{"say": "he said "hi" to me", "n": .5}', want: json({ say: 'he said "hi" to me', n: 0.5 }) },
    { in: '{"a":[1,2,3]}', want: json({ a: [1, 2, 3] }) },
  ],
  "json-compare": [
    { in: '{"a":1,"b":[1,2],"c":"x"}', second: '{"b":[1,3],"a":1,"d":null}', want: has("/b/1", "/c", "/d") },
    { in: '{"a":1.0,"b":2}', second: '{"b":2,"a":1}', want: (r) => /same/i.test(JSON.stringify(r)) },
    { in: "[1,2,3]", second: "[3,1,2]", with: { loose: true }, want: (r) => /same/i.test(JSON.stringify(r)) },
    { in: '{"a":1}', second: "{a:1}", error: /second/i },
  ],
  "json-flatten": [
    { in: '{"a":{"b":[1,{"c":2}]},"d":{}}', want: json({ "a.b[0]": 1, "a.b[1].c": 2, d: {} }) },
    { in: '{"a":{"b":[1]}}', with: { style: "slash" }, want: json({ "/a/b/0": 1 }) },
    { in: '{"a.b[0]":1,"a.b[1].c":2}', with: { way: "nest" }, want: json({ a: { b: [1, { c: 2 }] } }) },
    { in: "5", error: /single value/ },
  ],
  "json-lines": [
    { in: '[{"a":1},{"a":[2, 3]}]', want: '{"a":1}\n{"a":[2,3]}' },
    { in: '{"a":1}\n\n{"a":2}', want: json([{ a: 1 }, { a: 2 }]) },
    { in: '{"a":1}\n{oops}\n{"a":3}', with: { skip: true }, want: json([{ a: 1 }, { a: 3 }]) },
    { in: '{"a":1}\n{oops}', error: /line 2/i },
  ],
  "json-schema-check": [
    { in: '{"name":"Ada","age":-1}', second: '{"type":"object","required":["name","mail"],"properties":{"age":{"type":"integer","minimum":0}}}', want: has("mail", "age") },
    { in: '[1,2,3]', second: '{"type":"array","items":{"type":"integer"},"maxItems":3}', want: (r) => /fits/i.test(JSON.stringify(r)) },
    { in: '"abc"', second: '{"type":"strin"}', error: /strin/ },
    { in: '{"a":"2024-02-30"}', second: '{"properties":{"a":{"format":"date"}}}', want: has("date") },
  ],
  "json-schema-maker": [
    { in: '[{"id":1,"tag":"a"},{"id":2}]', want: (r) => { const s = JSON.parse(r.text); assert.equal(s.type, "array"); assert.deepEqual(s.items.required, ["id"]); assert.equal(s.items.properties.id.type, "integer"); assert.equal(s.items.properties.tag.type, "string"); } },
    { in: '{"a":1.5}', with: { strict: true }, want: (r) => { const s = JSON.parse(r.text); assert.equal(s.additionalProperties, false); assert.equal(s.properties.a.type, "number"); } },
  ],
  "json-viewer": [
    { do: async (page, { assert }) => {
      await type(page, '{"a":{"b c":[10,{"deep":"needle"}]},"n":12345678901234567890}');
      await page.getByLabel("Search names and values").fill("needle");
      await page.locator('.dt-tree-row[aria-selected="true"]', { hasText: "needle" }).waitFor();
      assert.equal(await page.locator(".dt-here-path").innerText(), 'data.a["b c"][1].deep');
      await page.getByLabel("Write the path for").selectOption("pointer");
      assert.equal(await page.locator(".dt-here-path").innerText(), "/a/b c/1/deep");
      assert.ok(await page.getByText("12345678901234567890", { exact: true }).count());
    } },
    { do: async (page) => { await type(page, '{"a":1,}'); await page.locator(".tl-note[data-kind=error]", { hasText: "column 7" }).waitFor(); } },
    { do: async (page, { assert }) => {
      // 3 MB: opens, scrolls to its end and is searched without standing still
      const big = JSON.stringify(Array.from({ length: 40000 }, (_, i) => ({ id: i, name: `person ${i}`, tags: ["x", "y"], score: i / 7 })));
      await drop(page, "big.json", big);
      await page.locator(".dt-source", { hasText: "big.json" }).waitFor();
      await page.locator(".dt-tree-row", { hasText: "40,000 items" }).waitFor();
      await page.getByLabel("Search names and values").fill("person 39999");
      await page.locator('.dt-tree-row[aria-selected="true"]', { hasText: "person 39999" }).waitFor();
      assert.ok(await page.locator(".dt-tree-row").count() < 80, "too many rows on the page");
    } },
  ],

  // ── Tables ─────────────────────────────────────────────────────
  "csv-viewer": [
    // a text may begin with the first letter of a workbook, P, or with a Cyrillic one
    { do: async (page) => {
      await drop(page, "a.csv", "Product,price\nTea,4\n"); await page.getByText("1 row, 2 columns").waitFor(); await page.getByRole("columnheader", { name: "Product" }).waitFor();
      await drop(page, "b.csv", "\u0413\u043e\u0440\u043e\u0434;n\n\u041a\u0438\u0435\u0432;4\n\u041b\u044c\u0432\u043e\u0432;5\n"); await page.getByText("2 rows, 2 columns").waitFor(); await page.getByText("\u041b\u044c\u0432\u043e\u0432").waitFor();
    } },
    // a workbook with several sheets says which one is shown, and the others are one press away
    { do: async (page, { assert }) => {
      await drop(page, "year.xlsx", writeXlsx([{ name: "Sales", rows: [["m", "n"], ["Jan", "1"], ["Feb", "2"]] }, { name: "Costs", rows: [["what", "n"], ["Rent", "900"]] }]));
      await page.getByText("year.xlsx, Sales:").waitFor();
      await page.getByRole("radiogroup", { name: "Sheets of the workbook" }).getByRole("radio", { name: "Costs" }).click();
      await page.getByText("year.xlsx, Costs:").waitFor(); await page.getByRole("cell", { name: "Rent" }).waitFor();
      assert.equal(await page.locator(".dt-grid [role=rowheader]").first().innerText(), "2");
    } },
    { do: async (page) => { await drop(page, "sums.xlsx", unsaved()); await page.getByText("2 formulas in sums.xlsx have no saved value and are empty here. Open the file in a spreadsheet and save it once.").waitFor(); await page.getByText("2 rows, 3 columns").waitFor(); } },
    { do: async (page, { assert, save }) => {
      await type(page, "name,n\nb,10\na,9\nc,\nd,100");
      await page.getByRole("columnheader", { name: "n", exact: true }).getByRole("button").click();
      const cells = () => page.locator('.dt-grid [role=row][aria-rowindex] [role=cell]:nth-child(2)').allInnerTexts();
      assert.deepEqual(await cells(), ["a", "b", "d", "c"]);
      await page.getByRole("button", { name: "Add a filter" }).click();
      await page.getByLabel("Column", { exact: true }).selectOption("n");
      await page.getByLabel("Condition").selectOption("more");
      await page.getByLabel("Value").fill("9");
      await page.getByText("2 of 4 rows").waitFor();
      const f = await save(page.getByRole("button", { name: "Download this view" }));
      assert.equal(String(f.bytes), "name,n\nb,10\nd,100");
    } },
    { do: async (page, { assert }) => {
      const big = `id,word\n${Array.from({ length: 200000 }, (_, i) => `${i},word ${i % 977}`).join("\n")}`;
      await drop(page, "big.csv", big);
      await page.getByText("200,000 rows").first().waitFor();
      await page.getByLabel("Search in every column").fill("word 976");
      await page.getByText(/^204 of 200,000 rows/).waitFor();
      assert.ok(await page.locator(".dt-grid [role=row]").count() < 60, "too many rows on the page");
    } },
    { do: async (page) => { await type(page, ""); await page.getByText("There is no table yet").waitFor(); } },
  ],
  "csv-columns": [
    { do: async (page, { assert, save }) => {
      await type(page, "a,b,c\n1,2,3");
      await page.getByLabel("Move c. Use the arrow keys.").focus();
      await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp");
      await page.getByLabel("New name of b").fill("bee, big");
      await page.locator(".dt-plan .tl-switch").nth(1).click();
      const f = await save(page.getByRole("button", { name: "Download CSV" }));
      assert.equal(String(f.bytes), 'c,"bee, big"\n3,2');
    } },
    { do: async (page, { assert }) => {
      // with the finger or the mouse
      await type(page, "a,b,c\n1,2,3");
      await page.locator(".dt-plan").scrollIntoViewIfNeeded(); await page.evaluate(() => scrollTo(0, document.querySelector(".dt-plan").getBoundingClientRect().top + scrollY - 200));
      const from = await page.getByLabel("Move a. Use the arrow keys.").boundingBox(), to = await page.getByLabel("Move c. Use the arrow keys.").boundingBox();
      await page.mouse.move(from.x + 20, from.y + 24); await page.mouse.down(); await page.mouse.move(to.x + 20, to.y + 24, { steps: 8 }); await page.mouse.up();
      assert.deepEqual(await page.locator(".dt-grid-head b").allInnerTexts(), ["b", "c", "a"]);
    } },
  ],
  "csv-chart": [
    { do: async (page, { assert, save, image }) => {
      await type(page, "city,visits\nRome,30\nOslo,10\nRome,5");
      await page.getByRole("radio", { name: "Columns" }).click();
      await page.locator(".dt-bar").nth(1).waitFor();
      assert.equal(await page.locator(".dt-bar").count(), 2);
      await page.locator(".dt-chart svg").focus(); await page.keyboard.press("ArrowRight");
      assert.match((await page.locator(".dt-chart-say").innerText()).replace(/\s+/g, " "), /Rome.*35/);
      const png = await save(page.getByRole("button", { name: "Save as PNG" }));
      const img = await image(png.bytes);
      assert.ok(img.width >= 1700 && img.height > 600);
      const svg = String((await save(page.getByRole("button", { name: "SVG" }))).bytes);
      assert.ok(svg.includes("Rome") && !svg.includes("var(--"));
    } },
    { do: async (page) => { await type(page, "a,b\nx,y\nz,w"); await page.locator(".tl-note[data-kind=error]", { hasText: "no column with numbers" }).waitFor(); } },
  ],
  "csv-stats": [
    { in: "x,day\n1,2024-01-02\n2,2023-05-01\n3,\n10,2024-01-02", want: (r) => {
      const [x, day] = r.table.rows;
      // mean 4, median 2.5, sum 16, spread of a sample: sqrt((9+4+1+36)/3)
      assert.deepEqual(x.slice(1, 10), ["number", 4, 0, 4, 1, 10, 4, 2.5, 16]);
      assert.ok(Math.abs(x[10] - 4.08248) < 1e-4);
      assert.deepEqual(day.slice(1, 7), ["date", 3, 1, 2, "2023-05-01", "2024-01-02"]);
    } },
    { in: "only,names", error: /only a line with names/ },
  ],
  "csv-pivot": [
    { in: T, with: { by: "city", value: "amount" }, want: rows([["Paris", "20"], ["London", "15"], ["All", "35"]]) },
    { in: T, with: { by: "city", value: "amount", how: "mean" }, want: rows([["Paris", "20"], ["London", "7.5"], ["All", "11.6666666667"]]) },
    { in: "a,b,n\nx,p,1\nx,q,2\ny,p,3", with: { by: "a", across: "b", value: "n", sort: "name" }, want: rows([["x", "1", "2", "3"], ["y", "3", "", "3"], ["All", "4", "2", "6"]]) },
    { in: T, with: { by: "city", how: "count" }, want: rows([["London", "2"], ["Paris", "1"], ["All", "3"]]) },
    { in: "a,b\nx,y\nz,w", with: { by: "a" }, error: /numbers/ },
  ],
  "csv-clean": [
    { in: ' Name ,Price,,Day\n Ada ,"1.234,50 €",,27.05.2024\n,,,\n Ada ,"1.234,50 €",,27.05.2024\nBob,"2,00 €",,01.02.2024', want: (r) => has("1234.50", "2024-05-27", "2024-02-01")(r) },
    { in: "First Name\nx", with: { names: "snake" }, want: has("first_name") },
  ],
  "csv-duplicates": [
    { in: "a,b\n1,x\n2,y\n1,x\n1,X", with: { show: "first" }, want: rows([["1", "x"], ["2", "y"]]) },
    // rows as a spreadsheet counts them: a cell with a line break is one row, an empty line is one as well
    { in: 'a,b\n1,"x\ny"\n\n2,y\n1,"x\ny"', want: rows([["2", "1", "1", "x\ny"], ["5", "1", "1", "x\ny"]]) },
    { in: '[{"a":1},{"a":2},{"a":1}]', want: rows([["1", "1", "1"], ["3", "1", "1"]]) },
    { in: "a,b\n1,x\n2,y\n1,x\n1,X", with: { show: "first", caps: true }, want: rows([["1", "x"], ["2", "y"], ["1", "X"]]) },
  ],
  "join-csv": [
    { in: "id,name\n1,Ada\n2,Bob\n3,Cy", second: "id,city\n1,London\n3,Rome\n3,Oslo\n4,Bonn", want: (r) => rows([["1", "Ada", "London"], ["2", "Bob", ""], ["3", "Cy", "Rome"], ["3", "Cy", "Oslo"]])(r) },
    { in: "id,name\n1,Ada\n2,Bob", second: "id,city\n1,London\n4,Bonn", with: { keep: "inner" }, want: rows([["1", "Ada", "London"]]) },
    { in: "id,name\n1,Ada\n2,Bob", second: "id,city\n1,London\n4,Bonn", with: { keep: "alone" }, want: has("Bob") },
  ],
  "csv-compare": [
    { in: "id,n\n1,a\n2,b\n3,c", second: "id,n\n1,a\n3,x\n4,d", want: (r) => { const s = Object.fromEntries(r.stats); assert.deepEqual([s.New, s.Gone, s["Rows changed"]].map(String), ["1", "1", "1"]); } },
    { in: "id,n\n1,a", second: "id,n\n1,a", want: (r) => /same/i.test(JSON.stringify(r)) },
  ],
  "transpose-table": [
    { in: "m,a,b\nJan,1,2\nFeb,3,4", want: (r) => { assert.deepEqual(r.table.head, ["m", "Jan", "Feb"]); assert.deepEqual(r.table.rows, [["a", "1", "3"], ["b", "2", "4"]]); } },
  ],
  "csv-delimiter": [
    { in: 'a,b\n"x;y",1.5\n"say ""hi""",2', want: 'a;b\n"x;y";1.5\n"say ""hi""";2' },
    { in: "a;b\n1.5;x", with: { sep: "\t", comma: true }, want: "a\tb\n1,5\tx" },
    { in: "a,b\n1,2", with: { sep: "|", always: true, end: true }, want: '"a"|"b"\r\n"1"|"2"' },
  ],
  "merge-csv": [
    // two columns of one table with nearly the same name both stay
    { do: async (page, { assert, save }) => {
      await page.locator(".tl-page input[type=file]").first().setInputFiles([{ name: "a.csv", mimeType: "", buffer: Buffer.from("First name,first_name\nAda,ada1\n") }, { name: "b.csv", mimeType: "", buffer: Buffer.from("first name\nBob\n") }]);
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first());
      assert.equal(String(f.bytes), "First name,first_name\nAda,ada1\nBob,");
    } },
    { do: async (page) => {
      const input = page.locator(".tl-page input[type=file]").first(), book = Buffer.from(writeXlsx([{ name: "One", rows: [["a"], ["1"]] }, { name: "Two", rows: [["a"], ["2"]] }]));
      await input.setInputFiles([{ name: "P.csv", mimeType: "", buffer: Buffer.from("PKW,a\nVW,3") }, { name: "b.xlsx", mimeType: "", buffer: book }]);
      await page.getByText("Only the sheet One of b.xlsx was read, it has 2").waitFor(); await page.getByText("2 rows, 2 columns").waitFor();
    } },
    { files: ["table.csv", "data.json"], with: { from: "1" }, check: (out) => /^[^\n]*,File\n/.test(String(out[0].bytes)) && String(out[0].bytes).includes("data.json") },
    { do: async (page, { assert, save }) => {
      const input = page.locator(".tl-page input[type=file]").first();
      await input.setInputFiles([{ name: "a.csv", mimeType: "text/csv", buffer: Buffer.from("id,City\n1,London\n") }, { name: "b.csv", mimeType: "text/csv", buffer: Buffer.from("city;id;x\nParis;2;q\n") }]);
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first());
      assert.equal(String(f.bytes), "id,City,x\n1,London,\n2,Paris,q");
    } },
  ],
  "split-csv": [
    // four files are four, also of nine rows; a/b and a-b, and an empty cell and the word empty, stay apart
    { do: async (page, { assert, save, zip }) => {
      await drop(page, "t.csv", "k,id\na/b,1\na-b,2\n,3\nempty,4\n5,5\n6,6\n7,7\n8,8\n9,9"); await page.getByText("All 9 rows fit into one file").waitFor();
      await page.getByRole("radio", { name: "Number of files" }).click(); await page.getByText("t-4.csv").waitFor();
      let all = Object.values(zip((await save(page.getByRole("button", { name: "Download all as ZIP" }))).bytes)); assert.equal(all.length, 4); assert.equal(all.reduce((n, b) => n + String(Buffer.from(b)).split("\n").length - 1, 0), 9);
      await page.getByRole("radio", { name: "A column" }).click(); await page.getByText("t-a-b-2.csv").waitFor();
      all = zip((await save(page.getByRole("button", { name: "Download all as ZIP" }))).bytes); assert.deepEqual(Object.keys(all).filter((n) => /b|empty/.test(n.slice(2, -4))).sort(), ["t-a-b-2.csv", "t-a-b.csv", "t-empty-2.csv", "t-empty.csv"]);
    } },
    { do: async (page) => {
      await drop(page, "t.csv", "a\n1\n2\n3"); await page.getByLabel("Rows in each file").fill("1.5");
      await page.locator(".tl-note[data-kind=error]", { hasText: "for example 1000" }).waitFor();
    } },
    { files: ["table.csv"], with: { rows: "1" }, check: (out) => out.length > 1 && out.every((f) => String(f.bytes).split("\n").length === 2) },
    { do: async (page, { assert, save, zip }) => {
      await drop(page, "t.csv", "id,city\n1,London\n2,Paris\n3,London");
      await page.getByRole("radio", { name: "A column" }).click();
      await page.getByLabel("Name of the column").fill("city");
      await page.getByText("t-Paris.csv").waitFor();
      const files = zip((await save(page.getByRole("button", { name: "Download all as ZIP" }))).bytes);
      assert.deepEqual(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Buffer.from(v).toString()])), { "t-London.csv": "id,city\n1,London\n3,London", "t-Paris.csv": "id,city\n2,Paris" });
    } },
    { files: ["table.csv"], with: { by: "column", column: "nothing" }, error: /There is no column nothing/ },
  ],

  "fake-data": [
    { do: async (page, { assert, save }) => {
      const f = await save(page.getByRole("button", { name: "Download CSV" }));
      const lines = String(f.bytes).split("\n");
      assert.equal(lines.length, 101);
      assert.equal(lines[0], "id,name,email,city,country,born");
      assert.ok(lines.slice(1).every((l, i) => l.startsWith(`${i + 1},`) && /@example\.(com|org|net),/.test(l) && /,\d{4}-\d\d-\d\d$/.test(l)));
      // the preview is the beginning of the file, and the same seed gives the same file
      assert.equal(await page.locator('.dt-grid [aria-rowindex="2"] [role=cell]').nth(1).innerText(), lines[1].split(",")[1]);
      await page.getByRole("button", { name: "Other rows" }).click();
      await page.getByLabel("Seed").fill("tea");
      assert.equal(String((await save(page.getByRole("button", { name: "Download CSV" }))).bytes), String(f.bytes));
    } },
    { do: async (page) => { await page.getByRole("button", { name: "Orders" }).click(); await page.getByLabel("Smallest").first().fill("9"); await page.locator(".tl-note[data-kind=error]", { hasText: "below the smallest" }).waitFor(); } },
  ],
  "geojson-viewer": [
    { do: async (page, { assert }) => {
      // one square degree at the equator: 12,364 km2 on a round Earth
      await type(page, '{"type":"Feature","properties":{"name":"Square"},"geometry":{"type":"Polygon","coordinates":[[[0,0],[1,0],[1,1],[0,1],[0,0]]]}}');
      await page.getByText("12,364 km² of areas").waitFor();
      await page.waitForTimeout(400);
      await page.locator(".dt-map canvas").click();
      await page.locator(".dt-record h2", { hasText: "Square" }).waitFor();
      assert.match(await page.locator(".dt-record").innerText(), /Polygon/);
    } },
    // sides are straight in degrees, also in a large shape: worked out a second time by adding up 100,000 strips
    { do: async (page) => { await type(page, '{"type":"Polygon","coordinates":[[[0,0],[40,0],[40,60],[0,0]]]}'); await page.getByText("13,529,918 km² of areas").waitFor(); await page.getByText("at most one percent off").waitFor(); } },
    { do: async (page) => { await type(page, '{"type":"Point","coordinates":[10,120]}'); await page.locator(".tl-note[data-kind=error]", { hasText: "swapped" }).waitFor(); } },
  ],
  "gpx-viewer": [
    { do: async (page, { assert }) => {
      // 0.01 degrees along the equator are 1,112 m; 20 m up; 6 minutes
      await type(page, '<gpx><trk><trkseg><trkpt lat="0" lon="0"><ele>10</ele><time>2024-01-01T00:00:00Z</time></trkpt><trkpt lat="0" lon="0.01"><ele>30</ele><time>2024-01-01T00:06:00Z</time></trkpt></trkseg></trk></gpx>');
      await page.locator(".dt-source", { hasText: "2 points" }).waitFor();
      const s = (await page.locator('[aria-label="Track"] .tl-stats').innerText()).replace(/\n+/g, " ");
      assert.match(s, /Distance 1\.11 km Up 20 m Down 0 m Highest 30 m Time 6 min 00 s Moving 6 min 00 s Average, moving 11\.1 km\/h/);
    } },
    { do: async (page) => { await type(page, "<kml></kml>"); await page.locator(".tl-note[data-kind=error]", { hasText: "KML" }).waitFor(); } },
  ],
  "log-viewer": [
    { do: async (page, { assert, save }) => {
      await type(page, "2024-05-27 10:00:00 ERROR one\n    at x.js:1\n2024-05-27 10:00:05 INFO two\n2024-05-27 10:01:00 WARN three error");
      await page.getByRole("button", { name: /^Info/ }).click(); await page.getByRole("button", { name: /^Warnings/ }).click();
      await page.getByText("2 of 4 lines").waitFor();
      const f = await save(page.getByRole("button", { name: "Download these lines" }));
      assert.equal(String(f.bytes), "2024-05-27 10:00:00 ERROR one\n    at x.js:1");
    } },
    { do: async (page) => {
      // a pattern that would run for ever is stopped, and the page stays awake
      await type(page, `x ${"a".repeat(40)}!`);
      await page.locator(".tl-switch", { hasText: "Regular expression" }).click();
      await page.getByLabel("Lines with").fill("(a+)+$");
      await page.locator(".tl-note[data-kind=error]", { hasText: /stopped it|gave up/ }).waitFor();
    } },
  ],

  // ── Formats ────────────────────────────────────────────────────
  "csv-to-excel": [
    // 12,50 and 1.234,5 are numbers where the comma is the decimal point, and the page says that it read them so
    { do: async (page, { assert, save, zip }) => {
      await drop(page, "de.csv", "Ware;Preis;St\u00fcck\nTee;12,50;1.200\nKanne;1.234,5;3\nx;;");
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first()), sheet = Buffer.from(zip(f.bytes)["xl/worksheets/sheet1.xml"]).toString();
      assert.ok(sheet.includes("<v>12.5</v>") && sheet.includes("<v>1234.5</v>") && sheet.includes("<v>1200</v>") && !sheet.includes("NaN"), sheet);
      await page.getByText("The comma in Preis was read as the decimal point.").waitFor();
    } },
    { files: ["table.csv", "data.json"], check: (out, { zip }) => Buffer.from(zip(out[0].bytes)["xl/workbook.xml"]).toString().match(/<sheet /g).length === 2 },
    { do: async (page, { assert, save, zip }) => {
      await drop(page, "t.csv", "code,n,day\n00123,1.5,2024-05-27");
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first());
      assert.equal(f.name, "t.xlsx");
      const sheet = Buffer.from(zip(f.bytes)["xl/worksheets/sheet1.xml"]).toString();
      // 27 May 2024 is day 45439 of Excel
      assert.ok(sheet.includes(">00123</t>") && sheet.includes("<v>1.5</v>") && sheet.includes("<v>45439</v>"), sheet);
    } },
  ],
  "excel-to-csv": [
    { files: ["broken.xlsx"], error: /not an Excel workbook/ },
    { do: async (page, { assert, save }) => {
      // a workbook written by another program would do as well; see scripts of the kit for that check
      const { writeXlsx } = await import("../../src/tools/kits/data/xlsx.js");
      await drop(page, "book.xlsx", writeXlsx([{ name: "One", rows: [["a", "day"], ["00123", "2024-02-29"]] }]));
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first());
      assert.equal(String(f.bytes), "a,day\n00123,2024-02-29");
    } },
    // no value is not a 0
    { do: async (page, { assert, save }) => {
      await drop(page, "sums.xlsx", unsaved()); await page.getByText("2 formulas in sums.xlsx have no saved value").waitFor();
      assert.equal(String((await save(page.getByRole("button", { name: "Download", exact: true }).first())).bytes), "a,b,sum\n1,2,\n3,4,");
    } },
    { do: async (page) => { await drop(page, "old.xlsx", "not a workbook"); await page.locator(".tl-note[data-kind=error]", { hasText: "not an Excel workbook" }).waitFor(); } },
  ],
  "json-to-csv": [
    { in: '[{"a":1,"b":{"c":"x,y"}},{"a":2,"d":["p","q"]}]', want: 'a,b.c,d\n1,"x,y",\n2,,"p, q"' },
    { in: '[{"id":12345678901234567890}]', want: "id\n12345678901234567890" },
    { in: '{"a":', error: /line 1/i },
  ],
  "csv-to-json": [
    // a table saved by an old Windows program: ü is one byte there
    { do: async (page, { assert }) => {
      await page.locator(".tl-in input[type=file]").setInputFiles({ name: "alt.csv", mimeType: "text/csv", buffer: Buffer.from("Stadt,n\nZ\u00fcrich,1\n", "latin1") });
      await page.locator(".tl-answer textarea").waitFor(); assert.match(await page.locator(".tl-answer textarea").inputValue(), /Z\u00fcrich/); await page.getByText("alt.csv is an old Windows text").waitFor();
      await page.locator(".tl-in input[type=file]").setInputFiles({ name: "b.xlsx", mimeType: "", buffer: Buffer.from(writeXlsx([{ name: "One", rows: [["a"], ["1"]] }])) }); await page.getByText("Excel to CSV opens it").waitFor();
    } },
    { in: "a,b,zip\n1.5,true,00123", want: json([{ a: 1.5, b: true, zip: "00123" }]) },
    { in: 'a;b\n"x\ny";', with: { empty: "null" }, want: json([{ a: "x\ny", b: null }]) },
    { in: "id,address.city\n1,Rome", with: { nested: true }, want: json([{ id: 1, address: { city: "Rome" } }]) },
    { in: "a,b\n1,2", with: { shape: "lists" }, want: json([["a", "b"], [1, 2]]) },
  ],
  "csv-to-sql": [
    { in: "lat\n51.50735091\n-0.5", with: { db: "mysql" }, want: (r) => /`lat` decimal\(10,8\)/.test(r.text) }, { in: "n\n1.5", with: { db: "mssql" }, want: (r) => r.text.includes("[n] decimal(18,6)") }, { in: "n\n12\n", with: { db: "sqlite" }, want: (r) => r.text.includes('"n" integer') },
    { in: "id,name\n1,O'Neil\n2,", want: (r) => has("INSERT INTO", "'O''Neil'", "NULL")(r) },
    { in: "id,name\n1,a\\b", with: { db: "mysql" }, want: has("`name`", "'a\\\\b'") },
  ],
  "csv-to-markdown": [
    { in: "a,b\nx|y,1", with: { even: false, right: false }, want: /\| ?a ?\| ?b ?\|\n\|[ -]+\|[ -]+\|\n\| ?x\\\|y ?\| ?1 ?\|/ },
  ],
  "csv-to-html": [
    { in: "a\n<b>&", with: { style: false }, want: (r) => r.text.includes("<td>&lt;b&gt;&amp;</td>") && r.text.includes('<th scope="col">a</th>') },
  ],
  "html-table-to-csv": [
    { in: "<p>x</p><table><tr><th>A<th>B<tr><td colspan=2>both</table>", want: 'A,B\nboth,both' },
    { in: "<table><tr><td>1 &amp; 2</td><td>a<br>b</td></tr></table>", want: '1 & 2,"a\nb"' },
    { in: "<p>nothing here</p>", error: /table/i },
  ],
  "yaml-to-json": [
    { in: "a: 1\nb: [x, 'yes']\nc:\n  - d: ~\n  - 2024-05-27", want: json({ a: 1, b: ["x", "yes"], c: [{ d: null }, "2024-05-27"] }) },
    { in: "base: &b {x: 1}\nuse: {<<: *b, y: 2}", want: json({ base: { x: 1 }, use: { x: 1, y: 2 } }) },
    { in: "a: 1\n b: 2", error: /line 2/i },
  ],
  "json-to-yaml": [
    { in: '{"a":"yes","b":"1.0","c":[1,2],"d":null}', want: (r) => /a: ["']yes["']/.test(r.text) && /b: ["']1\.0["']/.test(r.text) && /c: \[1, 2\]/.test(r.text) },
  ],
  "toml-to-json": [
    { in: 'title = "x"\n[a.b]\nn = 1_000\nd = 2024-05-27T07:32:00Z\n[[p]]\nk = 0xff\n[[p]]', want: json({ title: "x", a: { b: { n: 1000, d: "2024-05-27T07:32:00Z" } }, p: [{ k: 255 }, {}] }) },
    { in: "a = 1\na = 2", error: /line 2/i },
  ],
  "json-to-toml": [
    { in: '{"t":"x","o":{"n":1.5,"l":[1,2]},"d":"2024-05-27"}', want: (r) => /^t = "x"$/m.test(r.text) && /^\[o\]$/m.test(r.text) && /^n = 1\.5$/m.test(r.text) && /^d = 2024-05-27$/m.test(r.text) },
    { in: "[1,2]", error: /object/i },
  ],
  "xml-to-json": [
    { in: '<a x="1"><b>t</b><b/><c>&lt;&#65;</c></a>', want: (r) => { const a = JSON.parse(r.text).a; assert.equal(a["@x"], "1"); assert.equal(a.b.length, 2); assert.equal(a.b[0], "t"); assert.equal(a.c, "<A"); } },
    { in: "<a><b></a>", error: /b/ },
  ],
  "json-to-xml": [
    { in: '{"a":1,"b":["x","<y>"]}', with: { root: "r", head: false }, want: (r) => r.text.replace(/\s*\n\s*/g, "") === "<r><a>1</a><b>x</b><b>&lt;y&gt;</b></r>" },
  ],
  "convert-encoding": [
    { files: ["notes.txt"], with: { bom: "1" }, check: (out) => out[0].bytes[0] === 0xef && out[0].bytes[1] === 0xbb },
    { do: async (page, { assert, save }) => {
      await drop(page, "alt.csv", Buffer.from([0x4d, 0xfc, 0x6e, 0x63, 0x68, 0x65, 0x6e, 0x3b, 0x80]));
      const f = await save(page.getByRole("button", { name: "Download", exact: true }).first());
      assert.equal(Buffer.from(f.bytes).toString("utf8"), "München;€");
    } },
  ],
  "repair-garbled-text": [
    { in: "ZÃ¼rich â‚¬5 itâ€™s", want: "Zürich €5 it’s" },
    { in: "Zürich ist schön", want: "Zürich ist schön" },
    { in: "ÃƒÂ¼", want: "ü" },
  ],
};

for (const list of Object.values(CASES)) for (const c of list) if (typeof c.want === "function") { const f = c.want; c.want = (r) => f(r) !== false; }
export default CASES;
