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
    { with: { ask: "share", part: "1", all: "3" }, want: (r) => r.big.value === "33.333333%" && /rounded$/.test(r.big.note) },
    { with: { ask: "of", p: "10", all: "0.3" }, want: (r) => r.big.value === "0.03" && !/rounded/.test(r.big.note) },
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
    { want: "55.93" },                                                    // 79.90 x 0.7
    { with: { more: "10" }, want: both("50.34", { "You save": "29.56" }) }, // x 0.9 = 50.337
    { with: { price: "1.299,00", off: "12,5", more: "" }, want: "1,136.63" }, // 1299 x 0.875 = 1136.625
    { with: { off: "130" }, error: /discount/ },
    { with: { pieces: "1.5" }, error: /whole number/ },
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

  // ── Fractions and whole numbers
  "fraction-calculator": [
    { with: { a: "0,5", b: "1/4", op: "add" }, want: "3/4" },
    { with: { a: "१/२", b: "−1/4", op: "add" }, want: "1/4" },
    { want: "2 1/6" },
    { with: { op: "sub" }, want: "5/6" },
    { with: { op: "mul" }, want: "1" },
    { with: { op: "div" }, want: "2 1/4" },
    { with: { a: "-5/6", b: "0.25" }, want: "-7/12" },
    { with: { a: "12345678901234567890/7", op: "sub", b: "1/3" }, want: "1763668414462081126 17/21" },
    { with: { op: "div", b: "0" }, error: /zero/ },
    { with: { a: "3/0" }, error: /fraction/ },
  ],
  "decimal-to-fraction": [
    { want: "3/8" },
    { with: { a: "0.(3)" }, want: "1/3" },
    { with: { a: "0.(857142)" }, want: "6/7" },
    { with: { a: "0.1(6)" }, want: "1/6" },
    { with: { a: "2.5" }, want: both("5/2", { "Mixed number": "2 1/2", Percent: "250%" }) },
    { with: { a: "1/7" }, want: rows({ Decimal: "0.(142857)" }) },
    { with: { a: "1/12" }, want: rows({ Decimal: "0.08(3)" }) },
    { with: { a: "half" }, error: /for example/ },
  ],
  "prime-factors": [
    { with: { n: "1,00,000" }, want: "2⁵ × 5⁵" },
    { with: { n: "1,5" }, error: /whole number/ },
    { want: both("2³ × 3² × 5", { "Sum of its divisors": "1,170", "Prime before": "359", "Prime after": "367" }) },
    { with: { n: "18446744073709551557" }, want: "A prime number" },       // the largest prime below 2^64
    { with: { n: "10000000016000000063" }, want: "19 × 17837 × 29506968117721" },
    { with: { n: "99999999999999999999" }, want: "3² × 11 × 41 × 101 × 271 × 3541 × 9091 × 27961" },
    { with: { n: "99999998960000002343" }, want: "9999999929 × 9999999967" },
    { with: { n: "561" }, want: "3 × 11 × 17" },                            // fools the simple test
    { with: { n: "2" }, want: "A prime number" },
    { with: { n: "1" }, want: "Not prime" },
    { with: { n: "3.5" }, error: /whole number/ },
  ],
  "gcd-and-lcm": [
    { with: { list: "84, 1,200" }, want: "12" },
    { with: { list: "84,120,300" }, want: "12" },
    { want: both("12", { "Smallest common multiple": "840" }) },
    { with: { list: "1071 462 21" }, want: "21" },
    { with: { list: Array.from({ length: 20 }, (_, i) => i + 1).join(",") }, want: rows({ "Smallest common multiple": "232,792,560" }) },
    { with: { list: "17, 0" }, error: /Zero/ },
    { with: { list: "12" }, error: /two or more/ },
  ],

  // ── Numbers
  "round-numbers": [
    { with: { x: "0,125", places: 2 }, want: "0.13" },
    { with: { x: "₹1,20,000.456/-", places: 1 }, want: "120,000.5" },
    { want: "1,234.57" },
    { with: { x: "2.5", places: 0 }, want: both("3", { "To even": "2", Up: "3", Down: "2", "Cut off": "2" }) },
    { with: { x: "-2.5", places: 0 }, want: both("-3", { "To even": "-2", Up: "-2", Down: "-3", "Cut off": "-2" }) },
    { with: { x: "1.005", places: 2 }, want: "1.01" },                    // binary numbers would give 1.00
    { with: { x: "0.00123456", to: "figures", figures: 3 }, want: "0.00123" },
    { with: { x: "7.43", to: "step", step: "0.05" }, want: "7.45" },
    { with: { x: "abc" }, error: /number to round/ },
  ],
  "scientific-notation": [
    { with: { x: "0,125" }, want: "1.25 × 10⁻¹" },
    { with: { x: "1.234.567,8" }, want: "1.2345678 × 10⁶" },
    { want: "4.56 × 10⁻⁵" },
    { with: { x: "299792458" }, want: both("2.99792458 × 10⁸", { "E notation": "2.99792458e8" }) },
    { with: { x: "6.022 x 10^23" }, want: rows({ "As it is written out": "602,200,000,000,000,000,000,000" }) },
    { with: { x: "hello" }, error: /number/ },
  ],
  "powers-and-roots": [
    { want: "5,184" },
    { with: { x: "2", n: "100" }, want: "1267650600228229401496703205376" },
    { with: { x: "2", n: "-3" }, want: "0.125" },
    { with: { what: "root", x: "10", n: "3" }, want: /^2\.15443469/ },
    { with: { what: "root", x: "-8", n: "3" }, want: "-2" },
    { with: { what: "root", x: "-4", n: "2" }, want: (r) => r.big.value === "No real number" && /2i/.test(r.big.note) },
    { with: { x: "" }, error: /number/ },
  ],
  "logarithm-calculator": [
    { want: both("3", { "Base e, ln": /^6\.907755278/, "Base 2, lb": /^9\.96578428/ }) },
    { with: { base: "own", own: "5" }, want: /^4\.29202967/ },
    { with: { x: "2" }, want: /^0\.301029995/ },
    { with: { x: "-1" }, error: /above zero/ },
  ],
  "permutations-and-combinations": [
    { want: "10" },
    { with: { n: "52", k: "5" }, want: "2,598,960" },                     // hands of poker
    { with: { n: "20", k: "10", order: true }, want: "670,442,572,800" },
    { with: { n: "10", k: "4", order: true, again: true }, want: "10,000" },
    { with: { n: "3", k: "5" }, want: both("0", { "Order matters, repeats": "243" }) },
    { with: { n: "2.5" }, error: /whole number/ },
  ],
  "number-sequences": [
    { with: { n: 13 }, want: (r) => r.big.value === "144" && /F\(12\)/.test(r.big.note) },
    { want: (r) => r.text.endsWith("34, 55, 89") && row(r, "Sum of them all") === "232" },
    { with: { n: 100 }, want: (r) => r.text.endsWith(", 218922995834555169026") },
    { with: { kind: "add", start: "x" }, error: /number/ },
  ],

  // ── Algebra
  "solve-equation": [
    { with: { eq: "(x - 2)(x - 23/12)(x - 31/12) = 0" }, want: "x = 23/12, x = 2, x = 31/12" }, { with: { eq: "3x^3 = 0.5x" }, want: "x = -0.4082482905, x = 0, x = 0.4082482905" },
    { with: { eq: "x² = 1,5x" }, want: "x = 0, x = 3/2" },
    { want: (r) => /1\. |x² \u2212 2x \u2212 3 = 0/.test(JSON.stringify(r.node)) },
    { want: "x = -1, x = 3" },
    { with: { eq: "3x + 5 = 20" }, want: "x = 5" },
    { with: { eq: "x^3 - 6x^2 + 11x - 6 = 0" }, want: "x = 1, x = 2, x = 3" },
    { with: { eq: "x/3 + x/4 = 1" }, want: /12\/7|1\.71428571/ },
    { with: { eq: "x + 1 = x" }, want: /[Nn]o/ },
    { with: { eq: "2x + = 4" }, error: /.+/ },
    { with: { eq: "" }, error: /.+/ },
  ],
  "quadratic-equation": [
    // a whole solution and one that begins with the same number were taken for one and the same
    { with: { a: "1", b: "-2.3", c: "1.3" }, want: "x = 1, x = 13/10" }, { with: { a: "1", b: "0.1", c: "0" }, want: "x = -1/10, x = 0" },
    { want: both(/0\.3819660113.*2\.618033989/, { Discriminant: "5" }) },
    { with: { a: "1", b: "2", c: "5" }, want: rows({ "x₁": "-1 + 2i", "x₂": "-1 - 2i", Discriminant: "-16" }) },
    { with: { a: "4", b: "-4", c: "1" }, want: /1\/2|0\.5/ },
    { with: { a: "0" }, error: /.+/ },
  ],
  "system-of-equations": [
    { want: both(/x = 2, y = 1/, { x: "2", y: "1" }) },
    { with: { eqs: "x + y + z = 6\n2y + 5z = -4\n2x + 5y - z = 27" }, want: rows({ x: "5", y: "3", z: "-2" }) },
    { with: { eqs: "x + y = 1\nx + y = 2" }, want: /[Nn]o/ },
    { with: { eqs: "x + y" }, error: /.+/ },
  ],
  "matrix-calculator": [
    { with: { op: "eigen", a: "1 5\n0 1.3" }, want: "1, 13/10" },
    { with: { op: "inv", a: "2 0\n0 3" }, want: both("1/2 0\n0 1/3", { "As decimals": "0.5 0\n0 0.333333" }) },
    { with: { op: "det", a: "1,5 2,5\n1 3" }, want: "2" },
    { with: { op: "det", a: "1,2\n3,4" }, want: "-2" },
    { want: /0\s+4\s*\n\s*-1\s+12/ },
    { with: { op: "det" }, want: "1" },
    { with: { op: "inv", a: "2 1\n5 3" }, want: /3\s+-1\s*\n\s*-5\s+2/ },
    { with: { op: "inv", a: "1 2\n2 4" }, error: /.+/ },
    { with: { a: "1 2 3", b: "1 2" }, error: /.+/ },
  ],
  "complex-numbers": [
    { with: { a: "1,5+2i", b: "−1" }, want: "0.5 + 2i" },
    { want: "4 + 2i" },
    { with: { op: "mul" }, want: "11 - 2i" },
    { with: { op: "div" }, want: "-1 + 2i" },
    { with: { op: "pow", a: "i", b: "i" }, want: /0\.207879576/ },        // e^(-pi/2)
    { with: { op: "div", b: "0" }, error: /zero/ },
  ],

  // ── Shapes and points
  "triangle-calculator": [
    { want: (r) => r.rows[0].join() === "Side c,6.244998" && row(r, "Angle A") === "76.1021°" && row(r, "Angle C") === undefined },
    { with: { a: "13", b: "14", c: "15", angleC: "" }, want: "84" },      // Heron: sqrt(21 x 8 x 7 x 6)
    { with: { a: "3", b: "4", c: "5", angleC: "" }, want: both("6", { "Angle C": "90°" }) },
    { with: { a: "1", b: "2", c: "9", angleC: "" }, error: /.+/ },
    { with: { a: "6", b: "8", c: "", angleA: "40", angleC: "" }, want: (r) => /first of two/.test(r.big.label) && r.big.value === "23.705373" },
    { with: { a: "", b: "", c: "", angleA: "60", angleB: "60", angleC: "60" }, error: /side/ },
  ],
  "pythagoras-calculator": [
    { want: "5" },
    { with: { a: "5", b: "", c: "13" }, want: "12" },
    { with: { a: "13", b: "", c: "5" }, error: /long/ },
  ],
  "circle-calculator": [
    { want: both("78.53981634", { "All around": "31.41592654", "Slice of 60°, area": "13.08996939" }) },
    { with: { know: "a", x: "78.53981634" }, want: "5" },
    { with: { x: "0" }, error: /.+/ },
  ],
  "area-calculator": [
    { want: both("40", { "All around": "26" }) },
    { with: { shape: "polygon", a: "8", n: 6 }, want: /^166\.27687/ },
    { with: { shape: "trapezoid", a: "8", b: "5", ht: "4" }, want: "26" },
    { with: { a: "-3" }, error: /.+/ },
  ],
  "volume-calculator": [
    { want: both("30,000 cm³", { Litres: "30", Surface: "5,900 cm²" }) },
    { with: { shape: "cylinder", d: "20", ht: "30" }, want: rows({ Litres: /^9\.42477796/ }) },
    { with: { shape: "sphere", d: "20" }, want: rows({ Litres: /^4\.18879020/ }) },
    { with: { a: "" }, error: /.+/ },
  ],
  "distance-and-slope": [
    { want: both("5", { Slope: "0.75", Angle: "36.8699°", "The line": "y = 0.75x + 1.25" }) },
    { with: { x1: "2", y1: "1", x2: "2", y2: "9" }, want: both("8", { "The line": "x = 2" }) },
    { with: { x1: "1", y1: "1", x2: "1", y2: "1" }, error: /same/ },
  ],
  "vector-calculator": [
    { with: { a: "1,5; 2,5", b: "2; 4" }, want: rows({ "Dot product": "13" }) },
    { want: both("(5, 4)", { "Dot product": "7", "Cross product": "11", "Angle between them": "57.5288°" }) },
    { with: { a: "1 2 3", b: "4 5 6" }, want: rows({ "Dot product": "32", "Cross product": "(-3, 6, -3)" }) },
    { with: { a: "1 2 3", b: "4 5" }, error: /.+/ },
  ],

  // ── Statistics: python statistics and mpmath
  "average-calculator": [
    { with: { list: "100,200,300" }, want: "200" },
    { with: { list: "1.234,50 2.345,50" }, want: "1,790" },
    { with: { list: "0,25; 0,125" }, want: "0.1875" },
    { with: { list: "1,200\n1,400" }, want: "1,300" },
    { with: { list: "१० २० ३०" }, want: "20" },
    { want: both("16.57142857", { "Median, the one in the middle": "15", "Lower and upper quarter": "8 and 19.5", "Geometric mean": "12.89703154" }) },
    { with: { list: "1\n2\n3\n4" }, want: both("2.5", { "Median, the one in the middle": "2.5" }) },
    { with: { list: "no numbers" }, error: /number/ },
  ],
  "standard-deviation": [
    { want: /^2\.13808993/ },
    { with: { of: "all" }, want: "2" },
    { with: { list: "5" }, error: /.+/ },
  ],
  "normal-distribution": [
    { want: /^84\.1344/ },
    { with: { ask: "above", a: "145" }, want: /^0\.13498/ },
    { with: { ask: "between", a: "85", b: "115" }, want: /^68\.2689/ },
    { with: { ask: "value", p: "95" }, want: /^124\.672/ },
    { with: { sd: "0" }, error: /.+/ },
  ],
  "confidence-interval": [
    { want: "50.13 and 54.47" },
    { with: { of: "share", k: "42", n: "60" }, want: /57\.49.*80\.1/ },   // Wilson
    { with: { of: "share", k: "0", n: "10" }, want: /27\.75/ },
    { with: { of: "share", k: "11", n: "10" }, error: /.+/ },
  ],
  "sample-size": [
    { want: "385 people" },
    { with: { margin: 3 }, want: "1,068 people" },
    { with: { all: "500" }, want: "218 people" },
    { with: { all: "-4" }, error: /.+/ },
  ],
  "correlation-and-regression": [
    { want: /0\.99889/ },
    { with: { pairs: "1 2\n2 4\n3 6" }, want: "1" },
    { with: { pairs: "1 2" }, error: /.+/ },
    { with: { pairs: "1 0.1\n2 0.1\n3 0.1" }, want: (r) => r.big.value === "None" && row(r, "At x = 8") === "0.1" && r.rows.length === 2 },
  ],

  // ── Chance
  "chance-calculator": [
    { want: both("64.151%", { "Never at all": "35.849%", "Tries for an even chance of one": "14", "Tries to be 95% sure of one": "59" }) },
    { with: { p: "50", n: "10", how: "exact", k: "5" }, want: "24.609%" },
    { with: { p: "120" }, error: /0 to 100/ },
  ],
  "dice-odds": [
    { want: "27.778%" },
    { with: { dice: 3, how: "exact", sum: "10" }, want: "12.5%" },
    { with: { sum: "40" }, want: "0%" },
    { with: { sum: "nine" }, error: /.+/ },
  ],
  "card-draw-odds": [
    { want: both("34.116%", { "None of them": "65.884%" }) },
    { with: { deck: "60", good: "4", draw: "7", how: "exact", k: "0" }, want: /60\.05/ },
    { with: { good: "60" }, error: /.+/ },
  ],
  "lottery-odds": [
    { want: both("1 in 13,983,816", { "5 right": "1 in 54,201" }) },
    { with: { pool: "69", drawn: "5", extra: "26" }, want: "1 in 292,201,338" },
    { with: { pool: "3" }, error: /.+/ },
  ],
  "random-number-generator": [
    { want: (r) => { const n = Number(r.big?.value ?? r.text); return Number.isInteger(n) && n >= 1 && n <= 100; } },
    { with: { from: "1", to: "10", n: "10" }, want: (r) => r.text.split(/\D+/).map(Number).filter(Boolean).sort((a, b) => a - b).join() === "1,2,3,4,5,6,7,8,9,10" },
    { with: { from: "1", to: "3", n: "9" }, error: /.+/ },
  ],

  // ── Dates: python datetime
  "days-between-dates": [
    { with: { from: "2024-01-31", to: "2024-03-01" }, want: "30 days" },
    { with: { from: "2024-02-29", to: "2025-02-28", both: true }, want: "366 days" },
    { with: { from: "2026-03-10", to: "2026-03-01" }, want: both("9 days", { "Monday to Friday": "7" }) },
    { with: { from: "1500-01-01", to: "2000-01-01" }, want: "182,621 days" },
    { with: { from: "2025-02-30", to: "2026-01-01" }, error: /28 days/ },
    { with: { from: "" }, error: /first date/ },
  ],
  "add-days-to-date": [
    { with: { from: "2026-12-30", n: "90" }, want: "Tuesday, 30 March 2027" },
    { with: { from: "2026-01-31", n: "1", unit: "m" }, want: "Saturday, 28 February 2026" },
    { with: { from: "2024-02-29", n: "1", unit: "y" }, want: "Friday, 28 February 2025" },
    { with: { from: "2026-12-25", n: "5", unit: "b" }, want: "Friday, 1 January 2027" },
    { with: { from: "2026-12-26", n: "5", unit: "b", way: "back" }, want: "Monday, 21 December 2026" },
    { with: { n: "1.5" }, error: /whole/ },
  ],
  "working-days": [
    // counted by hand on the calendars of gov.uk and opm.gov
    { with: { from: "2026-12-01", to: "2026-12-31", land: "uk" }, want: (r) => r.big.value === "21" && r.table.rows.map((x) => x[1]).join() === "Fri, 25 Dec 2026,Mon, 28 Dec 2026" },
    { with: { from: "2027-01-01", to: "2027-12-31", land: "us" }, want: both("249", { "Holidays on working days": "12" }) }, // 261 days, New Year's Day of 2028 is free on 31 December 2027
    { with: { from: "2026-08-01", to: "2026-08-31", land: "in" }, want: (r) => r.big.value === "21" && r.table.rows[0][2] === "on a weekend" },
    { with: { from: "2027-01-01", to: "2027-01-31", holidays: "26/01/2027", hours: "7,5" }, want: (r) => r.big.value === "20" && r.big.note === "150 hours" && r.table.rows[0][1] === "Tue, 26 Jan 2027" },
    { with: { from: "2026-12-01", to: "2026-12-31", holidays: "25 December 2026\n2026-12-26" }, want: both("22", { "Holidays on working days": "1" }) },
    { with: { from: "2026-12-01", to: "2026-12-31", off: "fri" }, want: "23" },
    { with: { holidays: "xmas" }, error: /2026-12-25/ },
  ],
  "age-calculator": [
    { with: { born: "1995-06-15", at: "2026-12-30" }, want: both("31 years, 6 months and 15 days", { "In days": "11,521", "Born on a": "Thursday" }) },
    { with: { born: "2004-02-29", at: "2025-02-28" }, want: "21 years" },
    { with: { born: "2000-01-31", at: "2026-03-01" }, want: "26 years, 1 month and 1 day" },
    { with: { born: "2030-01-01", at: "2026-01-01" }, error: /later/ },
  ],
  "birthday-facts": [
    { want: both("Thursday", { "Star sign": "Gemini", "Chinese year of the": "Pig" }) },
    { with: { born: "1990-01-20" }, want: rows({ "Chinese year of the": "Snake" }) },  // the year of the horse began on 27 January 1990
    { with: { born: "" }, error: /birth/ },
  ],
  "week-number": [
    { with: { date: "2027-01-01" }, want: both("Week 53", { "By the American count": "week 1", "Written as": "2026-W53" }) },
    { with: { date: "2024-12-30" }, want: rows({ "Written as": "2025-W01" }) },
    { with: { way: "week", week: "1", year: "2026" }, want: "29 Dec 2025 to 4 Jan 2026" },
    { with: { way: "week", week: "53", year: "2025" }, error: /only 52/ },
  ],
  "day-of-the-week": [
    { want: "Sunday" },                                                   // 20 July 1969, the first people on the moon
    { with: { date: "2000-02-29" }, want: "Tuesday" },
    { with: { date: "1900-02-29" }, error: /28 days/ },
  ],
  "leap-years": [
    { with: { year: "1900" }, want: (r) => r.big.value === "Not a leap year" },
    { with: { year: "2000", to: "2020" }, want: (r) => r.big.value === "A leap year" && r.text === "2000, 2004, 2008, 2012, 2016, 2020" },
    { with: { year: "x" }, error: /year/ },
  ],

  // ── Units: from the legal definitions, with python fractions
  "unit-converter": [
    { do: async (page, help) => {
      const field = (n) => page.getByLabel(n, { exact: true }), sum = () => field("To").inputValue();
      help.assert((await sum()) === "39.3700787", `100 cm are ${await sum()} inches`);
      await field("From").fill("2.54"); help.assert((await sum()) === "1", "2.54 cm are an inch");
      await field("To").fill("12"); help.assert((await field("From").inputValue()) === "30.48", "12 inches are 30.48 cm");
      await page.getByRole("radio", { name: "Temperature", exact: true }).click(); await field("From").fill("-40"); help.assert((await sum()) === "-40", "-40 is the same on both");
      await field("From").fill("-300"); help.assert(await page.getByText("absolute zero").isVisible(), "says that it is too cold");
      await page.getByRole("radio", { name: "Fuel use", exact: true }).click(); await field("From").fill("8"); help.assert((await sum()) === "29.4018229", `8 l are ${await sum()} mpg`);
      await page.getByRole("radio", { name: "Area", exact: true }).click(); await field("To, unit").selectOption("ac"); await field("From").fill("4046.8564224"); help.assert((await sum()) === "1", "an acre");
      await page.getByRole("button", { name: "Swap" }).click(); help.assert((await page.getByLabel("From, unit").inputValue()) === "ac", "swapped");
      await field("From").fill("abc"); help.assert(await page.getByText("Write a number").isVisible(), "asks for a number");
    } },
  ],
  "kg-to-lb": [
    { want: both("154.3236 lb", { "Stones and pounds": "11 st 0.3 lb" }) },
    { with: { way: "back", x: "1" }, want: "0.4535924 kg" },
    { with: { x: "1" }, want: (r) => r.big.label === "1 kilogram is" && r.big.value === "2.204623 lb" },
    { with: { x: "1e12" }, want: "2,204,622,621,848.8 lb" }, { with: { x: "१५.५" }, want: "34.17165 lb" },                       // Hindi digits
    { with: { x: "-2" }, error: /kilograms/ },
  ],
  "cm-to-feet": [
    { want: "5 ft 8.9 in" },
    { with: { cm: "182.88" }, want: "6 ft 0 in" },
    { with: { cm: "182.8" }, want: "6 ft 0 in" },                         // never 5 ft 12 in
    { with: { way: "back", ft: "5", inch: "9" }, want: "175.26 cm" },
    { with: { way: "back", ft: "5'11", inch: "9" }, want: (r) => r.big.value === "180.34 cm" && r.big.label === "5 ft 11 in are" },   // was read as 511 feet
    { with: { way: "back", ft: "5 ft 9 1/2 in", inch: "" }, want: "176.53 cm" },
    { with: { way: "back", ft: "six" }, error: /feet/ },
    { with: { cm: "tall" }, error: /centimetres/ },
  ],
  "celsius-to-fahrenheit": [
    { want: "68 °F" },
    { with: { x: "-40" }, want: "-40 °F" },
    { with: { x: "36.6" }, want: "97.88 °F" }, { with: { x: "\u221240" }, want: "-40 °F" }, { with: { x: "36,6" }, want: "97.88 °F" }, { with: { x: "-300" }, error: /colder than -273.15/ },
    { with: { way: "back", x: "98.6" }, want: "37 °C" },
  ],
  "km-to-miles": [
    { want: "6.213712 mi" }, { with: { x: "42.195" }, want: "26.21876 mi" }, { with: { way: "back", x: "1" }, want: "1.609344 km" },
    { with: { x: "far" }, error: /kilometres/ },
  ],
  "inches-to-cm": [
    { want: "68.58 cm" }, { with: { way: "back", x: "10" }, want: both("3.937008 in", { "On a ruler, to a sixteenth": "3 15/16 in" }) },
    { with: { x: "5 3/4" }, want: both("14.605 cm", { "On a ruler, to a sixteenth": "5 3/4 in", "Feet and inches": "0 ft 5.8 in" }) }, { with: { x: "½" }, want: "1.27 cm" },
    { with: { x: "" }, error: /inches/ },
  ],
  "litres-to-gallons": [
    { want: both("13.2086 gal", { "UK gallons": "10.99846 gal" }) }, { with: { way: "back", x: "1" }, want: "3.785412 l" }, { with: { x: "-1" }, error: /litres/ },
  ],
  "kmh-to-mph": [
    { want: both("62.13712 mph", { "One kilometre takes": "36 s", "Metres per second": "27.77778 m/s" }) }, { with: { way: "back", x: "70" }, want: "112.6541 km/h" }, { with: { x: "?" }, error: /kilometres/ },
  ],
  "square-metres-to-square-feet": [
    { want: both("807.2933 ft²", { "Square yards": "89.69925 yd²" }) }, { with: { way: "back", x: "1,200" }, want: "111.4836 m²" }, { with: { x: "" }, error: /square metres/ },
  ],
  "kw-to-hp": [
    { want: both("134.1022 hp", { "Metric horsepower (PS, CV)": "135.9622 PS" }) }, { with: { way: "back", x: "1" }, want: "0.7456999 kW" }, { with: { x: "x" }, error: /kilowatts/ },
  ],
  "mpg-to-litres-per-100-km": [
    { want: both("7.840486 l/100 km", { "Kilometres per litre": "12.7543 km/l" }) }, { with: { way: "back", x: "5" }, want: "47.04292 mpg (US)" }, { with: { x: "0" }, error: /miles/ },
  ],
  "cups-to-grams": [
    { want: "240 g" },
    { with: { food: "butter", x: "1 1/2" }, want: "341 g" },              // three US sticks, 113.4 g each
    { with: { food: "yeast", x: "7", unit: "g" }, want: "2 1/4 tsp" },    // a packet of dry yeast
    { with: { food: "sugar", x: "1", unit: "tbsp" }, want: "12.5 g" }, { with: { food: "sugar", x: "1½" }, want: "300 g" },
    { with: { x: "some" }, error: /how much/ },
  ],
  "shoe-sizes": [
    { with: { x: "42 2/3" }, want: (r) => /27.1 cm/.test(r.big.note) }, { with: { know: "uk", x: "8" }, want: "EU 41.5, US 9 or 10" },
    { with: { know: "cm", x: "26" }, want: both("EU 41, UK 7.5, US 8.5 or 9.5", { "US, men": "8.5", "US, women": "9.5" }) },  // ISO/TS 19407: 1.5 x 26 + 2 = 41
    { want: "UK 8.5, US 9.5 or 10.5" },
    { with: { know: "uk", x: "42" }, error: /country/ },
  ],
  "clothes-sizes": [
    { want: "US 8, UK 12, DE 38" },                                       // EN 13402 and the table of the encyclopedia
    { with: { what: "men", m: "chest", x: "100" }, want: "EU 50, UK 40, US 40" },
    { with: { what: "shirt", x: "15.5", s: "in" }, want: "39 or 15 1/2 inches" },
    { with: { x: "900" }, error: /.+/ },
  ],

  // ── Time: python zoneinfo, and the tables of the US Naval Observatory for the sky
  "time-zone-converter": [
    { do: async (page, help) => {
      const list = page.locator(".ma-rows li"), names = async () => (await list.locator(".ma-who b").allTextContents());
      for (const n of (await names()).slice(1)) await page.getByRole("button", { name: `Take ${n} away` }).click();
      const last = (await names())[0];
      const add = async (word, name) => { await page.getByLabel("Add a place").fill(word); await page.locator(".ma-hits button", { hasText: name }).first().click(); };
      await add("mumbai", "Mumbai"); await page.getByRole("button", { name: `Take ${last} away` }).or(page.getByRole("button", { name: `${last} is the first place` })).click();
      await add("london", "London"); await add("san fr", "San Francisco");
      await page.getByLabel("Day in Mumbai").fill("2026-07-15"); await page.getByLabel("Time in Mumbai", { exact: true }).fill("18:30");
      if (await page.getByRole("button", { name: "Show 24 hours" }).count()) await page.getByRole("button", { name: "Show 24 hours" }).click();
      const now = async () => (await list.locator(".ma-now b").allTextContents()).join();
      help.assert((await now()) === "18:30,14:00,06:00", `in summer it says ${await now()}`);
      await page.getByLabel("Day in Mumbai").fill("2026-12-30"); help.assert((await now()) === "18:30,13:00,05:00", `in winter it says ${await now()}`);
      // Europe's clocks go forward on 28 March 2027 at 1:00 UTC, America's have done so on the 14th (zoneinfo)
      await page.getByLabel("Day in Mumbai").fill("2027-03-28"); await page.getByLabel("Time in Mumbai", { exact: true }).fill("08:00"); help.assert((await now()) === "08:00,03:30,19:30", `on the day of the change it says ${await now()}`);
      help.assert(await page.getByText("The clocks in London go forward an hour at 01:00 on this day.").isVisible(), "says that the clocks change");
      await page.getByLabel("Day in Mumbai").fill("2026-12-30"); await page.getByLabel("Time in Mumbai", { exact: true }).fill("18:30");
      await page.getByRole("button", { name: "Take San Francisco away" }).click();
      help.assert(/from 14:30 to 18:00/.test(await page.locator(".ma-good").innerText()), `the overlap: ${await page.locator(".ma-good").innerText()}`);
      // a first place whose own day has 23 hours: 14:00 there is 14:00, and the working hours are its own
      await page.getByRole("button", { name: "Mumbai is the first place" }).click(); await page.getByLabel("Day in London").fill("2027-03-28"); await page.getByLabel("Time in London", { exact: true }).fill("14:00");
      help.assert((await now()) === "14:00", `14:00 on a day with 23 hours is ${await now()}`); help.assert(await page.getByText("It has 23 hours").isVisible(), "a day of 23 hours"); await add("berlin", "Berlin"); help.assert((await now()) === "14:00,15:00", `Berlin says ${await now()}`);
      help.assert(/from 09:00 to 17:00/.test(await page.locator(".ma-good").innerText()), `the overlap on that day: ${await page.locator(".ma-good").innerText()}`);
      await page.getByRole("button", { name: "Now", exact: true }).click(); const got = await now(); help.assert([0, 60000].some((off) => got.startsWith(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" }).format(Date.now() - off))), `now in London is ${got}`);
      await page.getByLabel("Add a place").fill("atlantis"); help.assert(await page.getByText("No place with that name").isVisible(), "says that it knows no such place");
    } },
  ],
  "world-clock": [
    { do: async (page, help) => {
      const word = page.getByLabel("Add a city"); await word.fill("kathmandu"); await word.press("Enter");
      const want = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit" });
      if (await page.getByRole("button", { name: "Show 24 hours" }).count()) await page.getByRole("button", { name: "Show 24 hours" }).click();
      const got = (await page.getByRole("timer", { name: "Time in Kathmandu" }).innerText()).trim();
      help.assert([0, 60000].some((off) => got.startsWith(want.format(Date.now() - off))), `Kathmandu shows ${got}`);
      const one = await page.getByRole("timer", { name: "Time in Kathmandu" }).innerText(); await page.waitForTimeout(1200); help.assert(one !== (await page.getByRole("timer", { name: "Time in Kathmandu" }).innerText()), "it runs");
      await page.getByRole("button", { name: "Take Kathmandu away" }).click(); help.assert((await page.getByRole("timer", { name: "Time in Kathmandu" }).count()) === 0, "gone again");
    } },
  ],
  "hours-between-times": [
    { want: "8 h" },
    { with: { from: "22:00", to: "06:00", rest: "", rate: "250" }, want: both("8 h", { "Pay for the day": "2,000.00" }) },
    { with: { from: "08:20", to: "16:05", rest: "45" }, want: (r) => r.big.value === "7 h" },
    { with: { rest: "900" }, error: /break/ },
    { with: { from: "22:00", to: "06:30", rest: "" }, want: (r) => r.big.note === "8.5 hours, over midnight" && /clocks change/.test(r.note) },
  ],
  "add-times": [
    { want: both("5 h 20 min", { "In minutes": "320" }) },
    { with: { list: "Mon 8:15\nTue 7h30\n-0:45\n1.5 h", rate: "20" }, want: both("16 h 30 min", { Pay: "330.00" }) },
    { with: { list: "0:59:59\n0:00:01" }, want: "1 h" }, { with: { list: "१:३०\n४५ min" }, want: "2 h 15 min" },
    { with: { list: "soon" }, error: /Line 1/ },
  ],
  "countdown-to-date": [
    { do: async (page, help) => {
      const d = new Date(Date.now() + 10 * 864e5), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      await page.getByLabel("Date", { exact: true }).fill(day); await page.getByLabel("Time", { exact: true }).fill(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
      const says = (await page.getByRole("timer").innerText()).replace(/\s+/g, " "); help.assert(/^(10 days 0 hours|9 days 23 hours 59 minutes)/.test(says), `ten days are ${says}`);
      await page.getByLabel("Date", { exact: true }).fill("2000-01-01"); help.assert(await page.getByRole("timer", { name: "Time since then" }).isVisible(), "a day that is over");
      await page.getByLabel("Date", { exact: true }).fill(""); help.assert(await page.getByText("Choose a date").isVisible(), "asks for a date");
    } },
  ],
  stopwatch: [
    { do: async (page, help) => {
      await page.getByRole("button", { name: "Start" }).click(); await page.waitForTimeout(300); await page.getByRole("button", { name: "Lap" }).click();
      await page.evaluate(() => { const o = Date.now.bind(Date); Date.now = () => o() + 3600000; });   // as after an hour in the background
      await page.waitForTimeout(200); await page.getByRole("button", { name: "Stop", exact: true }).click();
      const says = (await page.getByRole("timer").innerText()).trim(); help.assert(/^1:00:0[01]\.\d\d$/.test(says), `after an hour it says ${says}`);
      help.assert((await page.locator(".ma-laps li").count()) === 1, "one lap"); await page.getByRole("button", { name: "Reset" }).click(); help.assert(/^0:00\.00$/.test((await page.getByRole("timer").innerText()).trim()), "back to zero");
      // the keys: space starts and stops, Enter takes a lap, and a reload changes nothing
      await page.waitForTimeout(700); await page.reload(); await page.getByRole("button", { name: "Start", exact: true }).waitFor(); await page.keyboard.press("Space"); await page.waitForTimeout(200); await page.keyboard.press("Enter"); await page.waitForTimeout(200); await page.keyboard.press("Enter");
      help.assert((await page.locator(".ma-laps li").count()) === 2, "two laps by key"); await page.waitForTimeout(700); await page.reload(); await page.getByRole("button", { name: "Stop", exact: true }).waitFor();
      help.assert((await page.locator(".ma-laps li").count()) === 2 && /^0:0[1-9]/.test((await page.getByRole("timer").innerText()).trim()), `after a reload it says ${await page.getByRole("timer").innerText()}`);
    } },
    { do: async (page, help) => { // a clicked button must not take the keys, one reached with Tab has to
      const laps = () => page.locator(".ma-laps li").count(), runs = () => page.getByRole("button", { name: "Stop", exact: true }).count();
      await page.getByRole("button", { name: "Start" }).click(); await page.waitForTimeout(150); await page.keyboard.press("Enter"); await page.waitForTimeout(150); await page.keyboard.press("Enter"); help.assert((await laps()) === 2 && (await runs()) === 1, "Enter takes laps after a click");
      await page.getByRole("button", { name: "Lap", exact: true }).click(); await page.keyboard.press("Space"); help.assert((await laps()) === 3 && (await runs()) === 0, "space stops, and takes no lap");
      await page.locator(".ma-timer button").first().focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); help.assert((await laps()) === 0, "Enter on Reset, reached with Tab, resets");
    } },
  ],
  "online-timer": [
    { do: async (page, help) => {
      const left = async () => (await page.getByRole("timer").innerText()).trim();
      await page.getByRole("radio", { name: "10 min" }).click(); help.assert((await left()) === "10:00", `ten minutes: ${await left()}`);
      await page.getByRole("button", { name: "Start" }).click(); await page.evaluate(() => { const o = Date.now.bind(Date); Date.now = () => o() + 420000; }); await page.waitForTimeout(400);
      help.assert(/^(3:00|2:5\d)$/.test(await left()), `seven minutes later: ${await left()}`); help.assert(/^\d:\d\d/.test(await page.title()), `the tab says ${await page.title()}`);
      await page.getByRole("button", { name: "Pause" }).click(); const held = await left(); await page.waitForTimeout(1200); help.assert(held === (await left()), "it holds");
      await page.getByRole("button", { name: "Go on" }).click(); await page.evaluate(() => { const o = Date.now.bind(Date); Date.now = () => o() + 400000; }); await page.waitForTimeout(400); help.assert(await page.getByText("Time is up").first().isVisible(), "it is up");
      await page.getByRole("button", { name: "Reset" }).click(); await page.getByLabel("Minutes", { exact: true }).fill("0"); help.assert(await page.getByRole("button", { name: "Start", exact: true }).isDisabled(), "no time, no start");
      await page.waitForTimeout(700); await page.reload(); await page.getByRole("button", { name: "Start", exact: true }).waitFor();
      await page.getByLabel("Minutes", { exact: true }).fill("1.5"); help.assert((await left()) === "1:30", `one and a half minutes are ${await left()}`);
      await page.getByLabel("Minutes", { exact: true }).press("Enter"); await page.getByRole("button", { name: "+1 min" }).click(); await page.waitForTimeout(300); help.assert(/^2:(30|2\d)$/.test(await left()), `a minute longer: ${await left()}`);
      await page.waitForTimeout(700); await page.reload(); await page.getByRole("button", { name: "Pause" }).waitFor(); help.assert(/^2:(2\d|1\d)$/.test(await left()), `it goes on after a reload: ${await left()}`);
      await page.getByRole("button", { name: "Reset" }).click(); help.assert((await left()) === "1:30", `the extra minute is gone again: ${await left()}`);
    } },
    { do: async (page, help) => { await page.getByRole("radio", { name: "10 min" }).click(); await page.keyboard.press("Space"); help.assert(await page.getByRole("button", { name: "Pause" }).isVisible(), "space starts it after a click on 10 min"); await page.keyboard.press("Space"); help.assert(await page.getByRole("button", { name: "Go on" }).isVisible(), "and holds it"); } },
  ],
  "pomodoro-timer": [
    { do: async (page, help) => {
      const jump = async (min) => { await page.evaluate((m) => { const o = Date.now.bind(Date); Date.now = () => o() + m * 60000; }, min); await page.waitForTimeout(400); }, part = async () => (await page.locator(".ma-part").innerText()).trim();
      await page.getByRole("button", { name: "Start" }).click(); await jump(26); help.assert((await part()) === "Short break", `after 26 minutes: ${await part()}`);
      await jump(89); help.assert((await part()) === "Long break", `after 115 minutes: ${await part()}`);          // 4 x 25 and 3 x 5
      await jump(16); help.assert((await part()) === "All rounds done", `after 131 minutes: ${await part()}`);
    } },
  ],
  "interval-timer": [
    { do: async (page, help) => {
      help.assert(await page.getByText("7:50 altogether").isVisible(), "10 + 8 x 40 + 7 x 20 = 470 seconds");
      await page.getByRole("radio", { name: "Tabata" }).click(); help.assert(await page.getByText("4:00 altogether").isVisible(), "10 + 8 x 20 + 7 x 10 = 240 seconds");
      await page.getByRole("button", { name: "Start" }).click(); await page.getByRole("button", { name: "Next" }).click(); await page.waitForTimeout(300); help.assert(/Work, round 1/.test(await page.locator(".ma-part").innerText()), "the first round");
      await page.getByRole("button", { name: "Reset" }).click(); await page.getByLabel("Work", { exact: true }).fill("0"); help.assert(await page.getByText("Write the seconds of work").isVisible(), "asks for the work");
    } },
  ],
  metronome: [
    { do: async (page, help) => {
      await page.getByRole("button", { name: "One beat faster" }).click(); help.assert((await page.locator(".ma-bpm b").innerText()) === "101", "one faster");
      await page.getByRole("radio", { name: "3", exact: true }).click(); help.assert((await page.locator(".ma-beats li").count()) === 3, "three beats");
      await page.getByRole("button", { name: "Start", exact: true }).click(); await page.waitForFunction(() => document.querySelector(".ma-beats li[data-on]"), null, { timeout: 5000 }); await page.getByRole("button", { name: "Stop" }).click();
      await page.waitForTimeout(200); help.assert((await page.locator(".ma-beats li[data-on]").count()) === 0, "it stops");
      const tap = page.getByRole("button", { name: /Tap the tempo/ }); for (let i = 0; i < 6; i++) { await tap.click(); await page.waitForTimeout(460); }
      const bpm = Number(await page.locator(".ma-bpm b").innerText()); help.assert(bpm > 95 && bpm < 131, `taps half a second apart are ${bpm} beats a minute`);
      await page.getByRole("button", { name: "One beat faster" }).click(); await page.keyboard.press("Space"); help.assert(await page.getByRole("button", { name: "Stop", exact: true }).isVisible(), "space starts it after a click"); help.assert(Number(await page.locator(".ma-bpm b").innerText()) === bpm + 1, "and leaves the tempo"); await page.keyboard.press("Space"); help.assert(await page.getByRole("button", { name: "Start", exact: true }).isVisible(), "and stops it");
    } },
  ],
  "sunrise-sunset": [
    { with: { city: "Mumbai", date: "2026-12-30", half: false }, want: both("07:11 to 18:11", { "First light": "06:47", "Highest point": "12:41", "Last light": "18:35" }) },
    { with: { city: "Delhi", date: "2026-06-21", half: false }, want: "05:24 to 19:22" },
    { with: { city: "London", date: "2026-10-01", half: false }, want: "07:01 to 18:38" },
    { with: { city: "New York", date: "2024-12-21", half: true }, want: "7:17 am to 4:32 pm" },
    { with: { city: "Sydney", date: "2026-03-20", half: false }, want: "06:58 to 19:07" },
    { with: { city: "Tromsø", date: "2026-06-01" }, want: "The sun doesn't set" },
    { with: { city: "Tromsø", date: "2026-12-21" }, want: "The sun doesn't rise" },
    { with: { city: "own", lat: "99" }, error: /latitude/ },
  ],
  "moon-phase": [
    { with: { date: "2026-12-24" }, want: (r) => /full/i.test(r.big.value) && r.rows.some(([n]) => n === "Full moon") },   // full on 24 December 2026, 01:28 UTC
    { with: { date: "2024-04-08" }, want: (r) => /new/i.test(r.big.value) },                                               // the eclipse of 8 April 2024
    { with: { date: "2024-01-20" }, want: (r) => /Waxing gibbous/.test(r.big.value) && /^7\d%/.test(r.big.note) },
    { with: { date: "" }, error: /date/ },
  ],

  // Money: worked out in python with 40 digits, every month rounded to the cent
  "loan-calculator": [
    { with: { sum: "20000", rate: "7.5", years: "5", digits: "west" }, want: (r) => both("400.76", { "Interest altogether": "4,045.51", "Everything you pay": "24,045.51", "Last payment": "400.67" })(r) && r.table.rows.length === 60 && r.table.rows.at(-1)[4] === "0.00" },
    { with: { sum: "20000", rate: "7.5", years: "5", extra: "100", digits: "west" }, want: both("400.76", { "Interest altogether": "3,080.97", "Last payment": "46.01", "The extra saves": "964.54" }) },
    { with: { sum: "20000", rate: "0", years: "5", digits: "west" }, want: both("333.33", { "Interest altogether": "0.00", "Everything you pay": "20,000.00", "Last payment": "333.53" }) },
    { with: { sum: "5000", rate: "10", years: "0.1", digits: "west" }, want: "5,041.67" },
    { with: { sum: "" }, error: /how much you borrow/ }, { with: { years: "0" }, error: /years/ }, { with: { rate: "-3" }, error: /./ },
  ],
  "emi-calculator": [
    { with: { sum: "1000000", rate: "8.5", years: "20", digits: "india" }, want: both("8,678.23", { "Interest altogether": "10,82,776.63", "Everything you pay": "20,82,776.63" }) },
    { want: (r) => r.big.value === "20,516.53" }, { with: { sum: "10 lakh", rate: "8.5", years: "20", digits: "india" }, want: "8,678.23" }, { with: { sum: "0.1 crore", rate: "8,5", years: "20", digits: "india" }, want: "8,678.23" },
    { with: { rate: "abc" }, error: /interest/ },
  ],
  "mortgage-calculator": [
    { with: { price: "350000", down: "70000", rate: "4.5", years: "25", digits: "west" }, want: both("1,556.33", { "Interest altogether": "186,899.49" }) },
    { with: { price: "350000", down: "70000", rate: "4.5", years: "25", tax: "2400", care: "100", digits: "west" }, want: "1,856.33" },
    { with: { price: "100", down: "200" }, error: /no loan/ },
  ],
  "credit-card-payoff": [
    { with: { sum: "3000", rate: "24", pay: "150", digits: "west" }, want: both("2 years and 2 months", { "Interest altogether": "869.64", "In the first month": "60.00", "225.00 each month": "1 year and 4 months" }) },
    { with: { sum: "3000", rate: "24", how: "least", share: "5", floor: "25", digits: "west" }, want: both("6 years and 11 months", { "Interest altogether": "1,757.52" }) },
    { with: { sum: "3000", rate: "24", pay: "50", digits: "west" }, error: /costs 60\.00 of interest/ },
  ],
  "gst-calculator": [
    { want: both("1,180.00", { "CGST 9%": "90.00", "SGST 9%": "90.00" }) },
    { with: { way: "take", price: "1180" }, want: both("1,000.00", { Total: "1,180.00" }) },
    { with: { way: "take", price: "999", rate: "5" }, want: both("951.43", { "CGST 2.5%": "23.79", "SGST 2.5%": "23.78", Total: "999.00" }) },
    { with: { where: "out", price: "250000" }, want: both("2,95,000.00", { "IGST 18%": "45,000.00" }) },
    { with: { price: "" }, error: /price/ },
  ],
  "compound-interest": [
    { with: { start: "10000", each: "100", rate: "6", years: "20", times: "12", digits: "west" }, want: both("79,306.13", { "Paid in": "34,000.00", "Interest that counts": "6.168%" }) },
    { with: { start: "100000", each: "", rate: "7", years: "5", times: "4", digits: "india" }, want: both("1,41,477.82", { Interest: "41,477.82", "Interest that counts": "7.186%" }) },
    { with: { start: "", each: "" }, error: /begin with/ }, { with: { rate: "1000", years: "100" }, error: /larger than all/ },
  ],
  "sip-calculator": [
    { with: { each: "10000", rate: "12", years: 10, step: 0, prices: 6, digits: "india" }, want: both("23,23,391", { "Put in": "12,00,000", "In the money of today": "12,97,369" }) },
    { with: { each: "10000", rate: "12", years: 10, step: 10, digits: "india" }, want: both("33,74,326", { "Put in": "19,12,491" }) },
    { with: { each: "0" }, error: /each month|more than/ },
  ],
  "savings-goal": [
    { with: { ask: "each", goal: "15000", start: "2000", rate: "3", years: "3", digits: "west" }, want: "340.56" },
    { with: { ask: "time", goal: "15000", start: "2000", rate: "3", each: "300", digits: "west" }, want: both("3 years and 5 months", { "At the end": "15,151.06" }) },
    { with: { ask: "each", goal: "1200", start: "", rate: "0", years: "1", digits: "west" }, want: "100.00" },
    { with: { goal: "100", start: "500" }, want: (r) => /already/.test(r.big.label) }, { with: { ask: "time", start: "", each: "0" }, error: /never gets there/ },
  ],
  "inflation-calculator": [
    { with: { ask: "price", sum: "1000", rate: "4", years: 15, digits: "west" }, want: "1,800.94" },
    { with: { ask: "worth", sum: "1000", rate: "4", years: 15, digits: "west" }, want: both("555.26", { "Prices double in": "17.7 years" }) },
    { with: { sum: "x" }, error: /amount/ },
  ],
  "salary-converter": [
    { with: { pay: "25", per: "hour", hours: "40", digits: "west" }, want: both("52,000.00", { Day: "200.00", Month: "4,333.33", Week: "1,000.00" }) },
    { with: { pay: "1200000", per: "year", hours: "40", digits: "india" }, want: both("1,00,000.00", { Hour: "576.92" }) },
    { with: { hours: "200" }, error: /./ },
  ],
  "fuel-cost": [
    { with: { far: "250", use: "6.5", by: "l100", price: "1.75", digits: "west" }, want: "28.44" },
    { with: { far: "250", use: "16", by: "kml", price: "105", digits: "india" }, want: "1,640.63" },
    { with: { far: "100", in: "mi", use: "30", by: "mpg", price: "3.5", digits: "west" }, want: "11.67" },
    { with: { far: "250", use: "16", by: "kml", price: "105", people: 3, back: true, tolls: "300", digits: "india" }, want: "1,193.75" },
    { with: { use: "0" }, error: /car needs|more than/ },
  ],
  "electricity-cost": [
    { with: { list: "Fridge, 150 W, 8 h\nWashing machine, 500 W, 1 h\nLights, 9 W, 5 h, 10\nTelevision, 100 W, 4 h\nComputer, 60 W, 8 h", price: "0.3", digits: "west" }, want: both("27.65", { "Units a day": "3.03 kWh", "Needs the most": "Fridge" }) },
    { with: { list: "Heater, 2 kW, 30 min", price: "8", digits: "india" }, want: both("243.33", { "Units a day": "1 kWh" }) },
    { with: { list: "Heater, 1,500 W, 2 h", price: "8", digits: "india" }, want: both("730.00", { "Units a day": "3 kWh" }) }, { with: { list: "Heater" }, error: /Line 1/ }, { with: { list: "Lamp, 10 W, 25 h" }, error: /24 hours/ },
  ],
  "unit-price-comparison": [
    { with: { list: "Small, 45, 250 g\nLarge, 165, 1 kg\nThree, 126, 3 x 250 g", digits: "india" }, want: (r) => r.big.value === "Large" && r.table.rows.map((x) => x[3]).join() === "16.50,16.80,18.00" },
    { with: { list: "Cola, 1.99, 6 x 330 ml\nBig, 1.49, 1.5 l", digits: "west" }, want: "Big" }, { with: { list: "Half,3.29,1/2 kg\nFull,6.00,1 kg", digits: "west" }, want: "Full" },
    { with: { list: "a, 3, 2 kg\nb, 3, 2 l" }, error: /can't be compared/ }, { with: { list: "x" }, error: /Line 1/ },
  ],

  // Health: BMI by the WHO definition, Mifflin and St Jeor 1990, Hodgdon and Beckett 1984, Karvonen, Riegel 1981, Naegele
  "bmi-calculator": [
    { with: { kg: "70", cm: "172", by: "world" }, want: (r) => both("23.7", { "Healthy weight at this height": "54.7 kg to 74 kg" })(r) && r.big.note === "healthy" },
    { with: { kg: "70", cm: "172", by: "asia" }, want: (r) => r.big.note === "overweight" && row(r, "To get there") === "2 kg less" },
    { with: { how: "i", lb: "154", ft: "5", inch: "8", by: "world" }, want: "23.4" },
    { with: { cm: "1.72" }, error: /height|50/ },
    { with: { how: "i", lb: "154", ft: "5'8", inch: "8", by: "world" }, want: "23.4" }, { with: { kg: "73.9", cm: "172", by: "world" }, want: (r) => r.big.value === "25.0" && r.big.note === "overweight" },   // 24.98: the word has to fit the number that is shown
  ],
  "calorie-calculator": [
    { with: { sex: "m", kg: "80", cm: "180", age: "30", move: "1.55", goal: "keep" }, want: both("2,760 kcal", { "At complete rest": "1,780 kcal" }) },
    { with: { sex: "f", kg: "70", cm: "172", age: "30", move: "1.375", goal: "lose" }, want: both("1,510 kcal", { "With your days": "2,010 kcal" }) },
    { with: { sex: "f", kg: "45", cm: "172", goal: "lose" }, want: (r) => /low already/.test(r.note) },
    { with: { age: "12" }, error: /18/ },
  ],
  "body-fat-calculator": [
    // the metric form of the same method gives 19.8 and 27.6: they may differ by half a point
    { with: { sex: "m", cm: "180", neckc: "38", waistc: "90" }, want: (r) => Math.abs(parseFloat(r.big.value) - 19.8) < 0.5 },
    { with: { sex: "f", cm: "172", neckc: "34", waistc: "78", hipc: "98" }, want: (r) => Math.abs(parseFloat(r.big.value) - 27.6) < 0.5 },
    { with: { sex: "m", neckc: "90", waistc: "80" }, error: /wider/ },
  ],
  "heart-rate-zones": [
    { with: { age: "30", rest: "60" }, want: both("136 to 149", { "Very light": "124 to 136", Hard: "162 to 174", Maximum: "174 to 187" }) },
    { with: { rest: "60", top: "200" }, want: "144 to 158" }, { with: { age: "3" }, error: /10/ },
  ],
  "pace-calculator": [
    { with: { ask: "time", race: "10", time: "55:00" }, want: both("5:30 per km", { "5 km, if you train for it": "26:23", "Marathon, if you train for it": "4:13:01" }) },
    { with: { ask: "pace", race: "42.195", pace: "5:30" }, want: "3:52:04" },
    { with: { ask: "time", race: "21.0975", time: "1:45:00" }, want: "4:59 per km" }, { with: { time: "fast" }, error: /time/ },
    { with: { ask: "time", race: "42.195", time: "3:45" }, want: (r) => r.big.value === "5:20 per km" && /3 h 45 min/.test(r.note) }, { with: { ask: "time", race: "5", time: "20:00", in: "mi" }, want: "6:26 per mi" }, { with: { ask: "pace", race: "own", own: "10", pace: "8:00", in: "mi" }, want: "1:20:00" },
  ],
  "one-rep-max": [
    { with: { w: "80", n: 5 }, want: both("91.7 kg", { Epley: "93.3 kg", Brzycki: "90 kg" }) }, { with: { w: "100", n: 1 }, want: "100 kg" }, { with: { w: "" }, error: /weight/ },
  ],
  "sleep-calculator": [
    { with: { ask: "wake", at: "07:00", half: false }, want: both("21:45", { "5 cycles": "23:15", "4 cycles": "00:45" }) },
    { with: { ask: "bed", at: "23:00", half: false }, want: both("08:15", { "5 cycles": "06:45" }) }, { with: { at: "" }, error: /time/ },
  ],
  "due-date-calculator": [
    { with: { from: "period", date: "2026-10-01", cycle: 28 }, want: "Thursday, 8 July 2027" },
    { with: { from: "ivf5", date: "2026-10-01" }, want: "Saturday, 19 June 2027" },
    { with: { from: "ivf3", date: "2026-10-01" }, want: /21 June 2027/ }, { with: { from: "made", date: "2026-10-01" }, want: /24 June 2027/ },
    { with: { from: "period", date: "2026-10-01", cycle: 32 }, want: /12 July 2027/ }, { with: { date: "" }, error: /date/ },
  ],
  "ovulation-calculator": [
    { with: { date: "2126-12-20", cycle: 28 }, error: /not long ago/ },
    { with: { date: "2027-06-01", cycle: 30, days: 5 }, want: (r) => /17 June 2027/.test(r.big.value) || /not long/.test(r.big.value) },
    { with: { date: "" }, error: /first day/ },
  ],

  // Home and school: volumes and areas by hand, the mix after the usual rule (1.54 for dry material, 1,440 kg a cubic metre of cement)
  "recipe-scaler": [
    { with: { from: "4", to: "6", list: "500 g flour\n1 1/2 cups milk\n3 eggs\n2-3 tbsp sugar\nsalt" }, want: (r) => r.text === "750 g flour\n2 1/4 cups milk\n4 1/2 eggs\n3 to 4 1/2 tbsp sugar\nsalt" },
    { with: { from: "4", to: "2", list: "½ tsp salt\n1,5 l water\n1,000 g rice\n1/3 cup oil" }, want: (r) => r.text === "1/4 tsp salt\n0.75 l water\n500 g rice\n1/8 cup oil" || r.text.startsWith("1/4 tsp salt\n0.75 l water\n500 g rice\n") },
    { with: { by: "tin", a: "26", b: "20", list: "300 g flour" }, want: (r) => r.text === "178 g flour" },
    { with: { from: "4", to: "8", list: "Flour 500 g\nMaida - 2 cups\nEggs: 3\nMilk 200-250 ml\nFlour type 405\nOven 180 C\nदूध २०० ml" }, want: (r) => r.text === "Flour 1000 g\nMaida - 4 cups\nEggs: 6\nMilk 400 to 500 ml\nFlour type 405\nOven 180 C\nदूध 400 ml" && r.rows[0][1] === "Flour type 405, Oven 180 C" },
    { with: { list: "salt" }, error: /amount/ }, { with: { list: "" }, error: /ingredients/ }, { with: { from: "0" }, error: /people/ },
  ],
  "paint-calculator": [
    { with: { in: "m", l: "5", w: "4", h: "2.6", doors: "1", windows: "2", coats: 2, far: "10" }, want: both("8.3 litres", { Walls: "46.8 m²" }) },
    { with: { in: "ft", l: "14", w: "12", h: "10", doors: "0", windows: "0", top: true, coats: 1 }, want: (r) => row(r, "Walls") === "520 sq ft" && row(r, "Ceiling") === "168 sq ft" && r.big.value === "6.3 litres" && row(r, "In US gallons") === "1.7 gal" },   // 688 sq ft / 110
    { with: { doors: "500" }, error: /larger than the walls/ },
  ],
  "tile-calculator": [
    { with: { in: "m", l: "4", w: "3", tin: "cm", a: "60", b: "60", gap: 0, more: 0, box: "4" }, want: both("34 tiles", { Boxes: "9", "Tiles you see on the floor": "7 × 5 = 35" }) },
    { with: { in: "m", l: "4", w: "3", tin: "cm", a: "60", b: "30", gap: 3, more: 10 }, want: "73 tiles" },
    { with: { in: "ft", l: "10", w: "10", tin: "in", a: "12", b: "12", gap: 0, more: 10 }, want: "110 tiles" }, { with: { a: "0" }, error: /tile/ },
  ],
  "concrete-calculator": [
    { with: { form: "slab", in: "m", l: "4", w: "3", t: "10", n: "1", more: 0, bag: "50", mix: "1.5,3" }, want: both("1.2 m³", { Cement: "484 kg", Sand: "0.504 m³", "Stones or gravel": "1.008 m³" }) },
    { with: { form: "round", in: "m", d: "30", h: "1", n: "1", more: 0 }, want: "0.0707 m³" }, { with: { t: "" }, error: /thickness/ },
  ],
  "tv-distance": [
    { with: { ask: "size", size: "55", in: "m" }, want: both("1.67 m to 2.27 m", { "The screen is": "121.8 × 68.5 cm" }) }, { with: { ask: "far", in: "m", far: "2.27" }, want: (r) => / 55 for television/.test(r.big.note) }, { with: { size: "big" }, error: /inches/ },
  ],
  "gpa-calculator": [
    { with: { scale: "four", list: "Maths, A, 4\nPhysics, B+, 4\nHistory, A, 3\nCode, A+, 3\nEnglish, B, 2" }, want: both("3.7", { Credits: "16", Points: "59.2" }) },
    { with: { scale: "ten", list: "Maths, A, 4\nPhysics, B+, 4\nHistory, A, 3\nCode, A+, 3\nEnglish, B, 2", before: "8", had: "20" }, want: both("7.86", { "As a percentage": "74.68%" }) },
    { with: { scale: "own", list: "a, 80\nb, 90" }, want: "85" }, { with: { scale: "four", list: "Maths, Z, 4" }, error: /Line 1/ },
  ],
  "needed-grade": [
    { with: { now: "72", part: 40, goal: "75" }, want: both("79.5%", { "With 100% you end at": "83.2%" }) }, { with: { now: "72", part: 40, goal: "95" }, want: (r) => /Not possible/.test(r.big.label) }, { with: { now: "72", part: 40, goal: "20" }, want: (r) => /already/.test(r.big.label) }, { with: { now: "120" }, error: /percent/ },
  ],
  "attendance-calculator": [
    { with: { was: "42", of: "60", must: 75, left: "30" }, want: (r) => both("12 classes", { "Of those to come": "26 of 30" })(r) && /Attend/.test(r.big.label) }, { with: { was: "55", of: "60", must: 75 }, want: (r) => r.big.value === "13 classes" && /miss/.test(r.big.label) },
    { with: { was: "45", of: "60", must: 75 }, want: (r) => /Exactly/.test(r.big.label) }, { with: { was: "61", of: "60" }, error: /more classes/ },
  ],

  // Pages: used as a visitor would
  "scientific-calculator": [
    { do: async (page, help) => {
      const line = page.getByLabel("What to work out"), out = page.locator(".ma-screen p"), sum = async (t, want) => { await line.fill(t); await line.press("Enter"); help.assert((await out.innerText()).trim() === want, `${t} is ${want}`); };
      await sum("2+3*4", "= 14"); await sum("0.1+0.2", "= 0.3"); await sum("sin(30)", "= 0.5"); await sum("200+10%", "= 220"); await sum("1/3+1/4", "= 0.5833333333333"); await sum("√(2", "= 1.414213562373"); await sum("1,5*2+max(1,200)", "= 203"); await sum("2^10-24", "= 1,000");
      await page.getByRole("button", { name: "Divided by" }).click(); await page.getByRole("button", { name: "8", exact: true }).click(); await page.getByRole("button", { name: "Work it out" }).click(); help.assert((await out.innerText()).trim() === "= 125", "goes on with the last answer");
      await line.fill("1/0"); await line.press("Enter"); help.assert(/no answer/.test(await out.innerText()), "dividing by zero is said in words");
      await page.getByRole("button", { name: "Clear the line" }).click(); for (const n of ["Square root", "9", "Close bracket", "Work it out"]) await page.getByRole("button", { name: n, exact: true }).click(); help.assert((await out.innerText()).trim() === "= 3", "with the keys");
    } },
  ],
  "function-plotter": [
    { do: async (page, help) => {
      const one = page.getByLabel("Function 1", { exact: true }), points = page.locator(".ma-points");
      await one.fill("x² - 4"); await page.getByRole("button", { name: "Remove function 2" }).click(); await points.waitFor(); await page.waitForTimeout(400);
      const said = await points.innerText(); help.assert(/-2, 0/.test(said) && /\n2, 0/.test(said) && /0, -4/.test(said), "zeros at -2 and 2, lowest at -4");
      await page.getByRole("button", { name: "Another function" }).click(); await page.getByLabel("Function 2", { exact: true }).fill("3x"); await page.waitForTimeout(400); help.assert(/-1, -3/.test(await points.innerText()), "they meet at -1, -3");
      await one.fill("2a"); await page.getByText("Only x can change here").waitFor();
      const before = await page.locator(".ma-plot-stage svg title").textContent(), box = await page.locator(".ma-plot-stage").boundingBox(); await page.mouse.move(box.x + 100, box.y + 100); await page.mouse.down(); await page.mouse.move(box.x + 200, box.y + 100, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(400);
      help.assert((await page.locator(".ma-plot-stage svg title").textContent()) !== before, "dragging moves it"); await page.getByRole("button", { name: "Back to the start" }).click(); await page.waitForTimeout(400); help.assert((await page.locator(".ma-plot-stage svg title").textContent()) === before, "and back");
    } },
  ],
  "roll-dice": [
    { do: async (page, help) => {
      const sum = page.locator(".ma-luck-sum b"); await page.getByRole("button", { name: "Roll", exact: true }).click(); for (let i = 0; i < 30; i++) { await page.keyboard.press("Enter"); const n = Number(await sum.innerText()); help.assert(n >= 2 && n <= 12, `2 to 12, not ${n}`); }
      help.assert(/31 rolls/.test(await page.locator(".ma-luck-log").innerText()), "all are counted"); await page.getByRole("radio", { name: "20", exact: true }).click(); help.assert((await sum.innerText()) === "Ready", "a new kind of die starts anew");
    } },
  ],
  "flip-a-coin": [
    { do: async (page, help) => {
      await page.getByLabel("One side").fill("Pizza"); await page.getByLabel("The other side").fill("Pasta"); await page.getByRole("button", { name: "Flip", exact: true }).click(); await page.waitForFunction(() => /^(Pizza|Pasta)$/.test(document.querySelector(".ma-luck-sum b").innerText), null, { timeout: 4000 });
      await page.getByRole("button", { name: "Flip 100 times" }).click(); await page.waitForTimeout(200); help.assert(/101 flips/.test(await page.locator(".ma-luck-log").innerText()), "101 in all"); const [a, b] = (await page.locator(".ma-luck-sum b").innerText()).split(" to ").map(Number); help.assert(a + b === 100, "100 together");
    } },
  ],
};
