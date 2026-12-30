// JSONPath in a worker, so that a heavy path can be stopped.
import { problem } from "../../problem.js";
import { asker } from "./ask.js";
import { count, digitsLost, plural, show } from "./common.js";
import { askJson } from "./jsonpath-run.js";

let ask = null;
const run = (data) => {
  if (typeof Worker === "undefined" || typeof document === "undefined") return askJson(data.text, data.path); // the tests in node
  ask ??= asker(() => new Worker(new URL("./jsonpath.worker.js", import.meta.url), { type: "module" }));
  return ask(data, 3000);
};
const SHOP = { shop: { name: "Leaf and Cup", teas: [{ name: "Assam", kind: "black", price: 6.5, stock: 12 }, { name: "Sencha", kind: "green", price: 9.2, stock: 0 }, { name: "Earl Grey", kind: "black", price: 7.8, stock: 30, tags: ["bergamot"] }], cups: { colour: "white", price: 4 } } };
const HELP = [["$.shop.name", "one value by its names"], ["$.shop.teas[0]", "the first of a list, [-1] is the last"], ["$.shop.teas[*].name", "a name in all of them"], ["$..price", "every price, however deep"], ["$.shop.teas[0:2]", "the first two"], ["$.shop.teas[?@.price < 8]", "only those that pass a test"], ["$.shop.teas[?@.kind == 'black' && @.stock > 0]", "two tests"], ["$.shop.teas[?search(@.name, 'gr')]", "a pattern in a text"]];

export const jsonpathTester = {
  kind: "text", fieldsAt: "first",
  input: { label: "JSON", demo: true, mono: true, accept: ".json,application/json", sample: JSON.stringify(SHOP, null, 2) },
  fields: [{ id: "path", label: "Path", type: "text", wide: true, default: "$.shop.teas[?@.price < 8].name", hint: "As the standard RFC 9535 has it." }],
  output: { label: "The values", file: "found.json", lang: "json" },
  async run(text, { path }) {
    if (!path.trim()) problem("Write a path, for example $.shop.name.");
    const r = await run({ text, path: path.trim().slice(0, 2000) });
    if (r.late) problem("This took longer than three seconds and was stopped. Leave out one of the .. or a complicated pattern.");
    if (r.json) problem(`The JSON has a mistake, so there is nothing to search yet: ${r.json.replace(/^JSON\.parse: /, "").replace(/ in JSON at position.*$/, "").slice(0, 120)}. The JSON formatter names the line.`);
    if (r.slip) problem(`${r.slip} The place is character ${count(r.at + 1)} of the path.`);
    return { lead: show("Places", { list: r.places, title: r.count ? `${plural(r.count, "value")} found` : "Nothing found", more: r.count - r.places.length }), text: r.count ? r.values : "[]", note: digitsLost(text), node: show("Table", { title: "How paths are written", rows: HELP }) };
  },
};
