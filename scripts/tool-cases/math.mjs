// Known answers of the calculators. Worked out by hand, with python (decimal,
// fractions, statistics, sympy, zoneinfo) or taken from a published table; where
// it matters the source is named beside the case.
const row = (r, name) => r.rows?.find(([k]) => k === name)?.[1];
const rows = (want) => (r) => Object.entries(want).every(([k, v]) => { const got = row(r, k); const good = v instanceof RegExp ? v.test(got) : got === v; if (!good) console.error(`      row “${k}” is ${got}, not ${v}`); return good; });
const both = (big, more) => (r) => { const good = big instanceof RegExp ? big.test(r.big.value) : r.big.value === big; if (!good) console.error(`      it says ${r.big.value}, not ${big}`); return rows(more)(r) && good; };

export default {
  "split-bill": [
    { with: { bill: "100", people: 4, tip: 0 }, want: "25.00" },
    { with: { bill: "86.40", people: 4, tip: 10 }, want: "23.76" },
    { with: { bill: "100", people: 3, tip: 0 }, want: "33.34" },
    { with: { bill: "100", people: 3, tip: 0, round: true }, want: "34.00" },
    { with: { bill: "1.234,50", people: 1, tip: 0 }, want: "1,234.50" },
    { with: { bill: "nothing" }, error: /amount/ },
  ],

  // ── Percentages and proportions
  "percentage-calculator": [
    { want: "36" },
    { with: { ask: "of", p: "0.1", all: "0.3" }, want: "0.0003" },
    { with: { ask: "share", part: "36", all: "240" }, want: "15%" },
    { with: { ask: "whole", part: "36", p: "15" }, want: "240" },
    { with: { ask: "change", from: "200", to: "250" }, want: both("25%", { "Way back": "-20%" }) },
    { with: { ask: "change", from: "-50", to: "-25" }, want: (r) => r.big.value === "50%" && r.big.label === "An increase of" },
    { with: { ask: "more", all: "240", p: "15" }, want: "276" },
    { with: { ask: "less", all: "1,000", p: "7,5" }, want: "925" },
    { with: { ask: "change", from: "0", to: "5" }, error: /zero/ },
    { with: { p: "" }, error: /percentage/ },
  ],
  "discount-calculator": [
    { want: "50.34" },                                                    // 79.90 x 0.7 = 55.93, x 0.9 = 50.337
    { with: { price: "100", off: 20, more: 20 }, want: (r) => r.big.value === "64.00" && /36%/.test(r.note) },
    { with: { price: "19.99", off: 0, more: 0, pieces: 3 }, want: "59.97" },
    { with: { price: "0" }, error: /price/ },
  ],
  "add-or-remove-tax": [
    { want: "141.61" },                                                   // 119 x 1.19
    { with: { way: "take" }, want: both("100.00", { Tax: "19.00" }) },
    { with: { way: "take", price: "59.99", rate: "20" }, want: both("49.99", { Tax: "10.00" }) },
    { with: { price: "1.005", rate: "0" }, want: "1.01" },
    { with: { rate: "x" }, error: /rate/ },
  ],
  "rule-of-three": [
    { want: "17.5" },
    { with: { how: "less", a: "4", b: "10", c: "5" }, want: "8" },
    { with: { c: "0" }, error: /above zero/ },
  ],
  "ratio-calculator": [
    { want: "16 : 9" },
    { with: { first: "1280" }, want: rows({ "With 1,280 first": "1,280 : 720" }) },
    { with: { ratio: "1.5 : 2 : 4", total: "150" }, want: (r) => r.big.value === "3 : 4 : 8" && r.chart.data.map((d) => d[1]).join() === "30,40,80" },
    { with: { ratio: "1/2:1/3" }, want: "3 : 2" },
    { with: { ratio: "16" }, error: /colon/ },
  ],
};
