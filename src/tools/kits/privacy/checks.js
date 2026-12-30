// Numbers with a check digit: cards, bank accounts, books, goods, cars.
import { problem } from "../../problem.js";

const digits = (s) => s.replace(/[\s.\-–‑]+/g, "");
const spaced = (s, ...at) => { let out = "", i = 0; for (const n of at) { out += (out ? " " : "") + s.slice(i, i + n); i += n; } return out + (i < s.length ? (out ? " " : "") + s.slice(i) : ""); };
const fours = (s) => s.replace(/.{4}(?=.)/g, "$& ");

// ── Cards ──────────────────────────────────────────────────────
export const luhn = (s) => [...s].reverse().reduce((n, c, i) => { const d = Number(c) * (i % 2 ? 2 : 1); return n + (d > 9 ? d - 9 : d); }, 0) % 10;
const NETS = [
  ["American Express", /^3[47]/, [15]], ["Diners Club", /^3(?:0[0-5]|095|[689])/, [14, 16, 19]], ["JCB", /^35(?:2[89]|[3-8])/, [16, 17, 18, 19]],
  ["Mastercard", /^(?:5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/, [16]], ["Visa", /^4/, [13, 16, 19]], ["RuPay or Discover", /^65(?:2[12])/, [16]], ["RuPay", /^(?:508[5-9]|60(?:69|[78])|81|82)/, [16]],
  ["Discover", /^(?:6011|64[4-9]|65)/, [16, 17, 18, 19]], ["UnionPay", /^62/, [16, 17, 18, 19]], ["Maestro", /^(?:50|5[6-9]|6)/, [12, 13, 14, 15, 16, 17, 18, 19]], ["Mir", /^220[0-4]/, [16, 17, 18, 19]],
];
export const cardNumberCheck = {
  kind: "form",
  fields: [{ id: "number", label: "Card number", type: "text", default: "4111 1111 1111 1111", mono: true, wide: true }],
  about: "Whether the number is written correctly, nothing more. Nobody can see here whether the card exists. Never type the three digits of the back anywhere but in a shop you trust.",
  compute({ number }) {
    const s = digits(number);
    if (!s) problem("Type the number of a card.");
    if (/\D/.test(s)) problem(`A card number has only digits. "${/\D/.exec(s)[0]}" is not one.`);
    if (s.length < 12 || s.length > 19) problem(`A card number has 12 to 19 digits. This one has ${s.length}.`);
    const net = NETS.find(([, r]) => r.test(s)), last = luhn(s), right = (10 - luhn(`${s.slice(0, -1)}0`)) % 10, fits = !net || net[2].includes(s.length), good = !last && fits;
    return {
      big: { value: good ? "Written correctly" : "There is a mistake in it", note: last ? "One digit is wrong, or two next to each other are swapped." : fits ? undefined : `${net[0]} numbers have ${net[2].join(" or ")} digits, this one has ${s.length}.`, copy: false },
      rows: [["Kind of card", net?.[0] ?? "not known to me"], ["Written with spaces", /^3[47]/.test(s) ? spaced(s, 4, 6) : /^3[0689]/.test(s) && s.length === 14 ? spaced(s, 4, 6) : fours(s)], ["Digits", String(s.length)], ["Check digit", s[s.length - 1], last ? `the other digits ask for ${right}` : "fits the other digits"], ["Bank number", s.slice(0, 6), "the first digits tell which bank gave out the card"]],
    };
  },
};

// ── IBAN ───────────────────────────────────────────────────────
// Country: name, then how the part after the check digits is built: n digits,
// a capital letters, c both. As the registry of the standard ISO 13616 has it.
export const IBANS = {
  AD: ["Andorra", "8n12c"], AE: ["United Arab Emirates", "19n"], AL: ["Albania", "8n16c"], AT: ["Austria", "16n"], AZ: ["Azerbaijan", "4a20c"], BA: ["Bosnia and Herzegovina", "16n"], BE: ["Belgium", "12n"], BG: ["Bulgaria", "4a6n8c"], BH: ["Bahrain", "4a14c"], BI: ["Burundi", "23n"],
  BR: ["Brazil", "23n1a1c"], BY: ["Belarus", "4c4n16c"], CH: ["Switzerland", "5n12c"], CR: ["Costa Rica", "18n"], CY: ["Cyprus", "8n16c"], CZ: ["Czechia", "20n"], DE: ["Germany", "18n"], DJ: ["Djibouti", "23n"], DK: ["Denmark", "14n"], DO: ["Dominican Republic", "4c20n"],
  EE: ["Estonia", "16n"], EG: ["Egypt", "25n"], ES: ["Spain", "20n"], FI: ["Finland", "14n"], FK: ["Falkland Islands", "2a12n"], FO: ["Faroe Islands", "14n"], FR: ["France", "10n11c2n"], GB: ["United Kingdom", "4a14n"], GE: ["Georgia", "2a16n"], GI: ["Gibraltar", "4a15c"],
  GL: ["Greenland", "14n"], GR: ["Greece", "7n16c"], GT: ["Guatemala", "24c"], HN: ["Honduras", "4a20n"], HR: ["Croatia", "17n"], HU: ["Hungary", "24n"], IE: ["Ireland", "4a14n"], IL: ["Israel", "19n"], IQ: ["Iraq", "4a15n"], IS: ["Iceland", "22n"], IT: ["Italy", "1a10n12c"],
  JO: ["Jordan", "4a4n18c"], KW: ["Kuwait", "4a22c"], KZ: ["Kazakhstan", "3n13c"], LB: ["Lebanon", "4n20c"], LC: ["Saint Lucia", "4a24c"], LI: ["Liechtenstein", "5n12c"], LT: ["Lithuania", "16n"], LU: ["Luxembourg", "3n13c"], LV: ["Latvia", "4a13c"], LY: ["Libya", "21n"],
  MC: ["Monaco", "10n11c2n"], MD: ["Moldova", "20c"], ME: ["Montenegro", "18n"], MK: ["North Macedonia", "3n10c2n"], MN: ["Mongolia", "16n"], MR: ["Mauritania", "23n"], MT: ["Malta", "4a5n18c"], MU: ["Mauritius", "4a19n3a"], NI: ["Nicaragua", "4a20n"], NL: ["Netherlands", "4a10n"],
  NO: ["Norway", "11n"], OM: ["Oman", "3n16c"], PK: ["Pakistan", "4a16c"], PL: ["Poland", "24n"], PS: ["Palestine", "4a21c"], PT: ["Portugal", "21n"], QA: ["Qatar", "4a21c"], RO: ["Romania", "4a16c"], RS: ["Serbia", "18n"], RU: ["Russia", "14n15c"], SA: ["Saudi Arabia", "2n18c"],
  SC: ["Seychelles", "4a20n3a"], SD: ["Sudan", "14n"], SE: ["Sweden", "20n"], SI: ["Slovenia", "15n"], SK: ["Slovakia", "20n"], SM: ["San Marino", "1a10n12c"], SO: ["Somalia", "19n"], ST: ["Sao Tome and Principe", "21n"], SV: ["El Salvador", "4a20n"], TL: ["Timor-Leste", "19n"], TN: ["Tunisia", "20n"],
  TR: ["Turkey", "6n16c"], UA: ["Ukraine", "6n19c"], VA: ["Vatican City", "18n"], VG: ["British Virgin Islands", "4a16n"], XK: ["Kosovo", "16n"], YE: ["Yemen", "4a4n18c"],
};
const partsOf = (built) => [...built.matchAll(/(\d+)([nac])/g)].map((m) => [Number(m[1]), m[2]]);
export const lengthOfIban = (code) => 4 + partsOf(IBANS[code][1]).reduce((n, [k]) => n + k, 0);
export const mod97 = (s) => { let r = 0; for (const c of s) { const v = parseInt(c, 36); r = (v > 9 ? r * 100 + v : r * 10 + v) % 97; } return r; };
const checkOf = (code, rest) => String(98 - mod97(`${rest}${code}00`)).padStart(2, "0");
export const ibanCheck = {
  kind: "form",
  fields: [{ id: "iban", label: "IBAN", type: "text", default: "GB33 BUKB 2020 1555 5555 55", mono: true, wide: true }],
  about: "Whether the number is written correctly, nothing more. Compare the name of the owner in your bank before you pay.",
  compute({ iban }) {
    const s = iban.replace(/^\s*iban[:\s]*/i, "").replace(/[\s.\-–]+/g, "").toUpperCase();
    if (!s) problem("Type an IBAN. It begins with two letters for the country.");
    const odd = /[^A-Z0-9]/.exec(s); if (odd) problem(`An IBAN has only letters and digits. "${odd[0]}" is not one.`);
    const code = s.slice(0, 2), land = IBANS[code];
    if (!/^[A-Z]{2}\d{2}/.test(s)) problem("An IBAN begins with two letters for the country and two digits, such as GB33.");
    if (!land) problem(`No country with IBANs begins with ${code}. India, the United States, Canada and Australia have none, they use other numbers.`);
    const long = lengthOfIban(code), rest = s.slice(4);
    if (s.length !== long) problem(`An IBAN from ${land[0]} has ${long} signs. This one has ${s.length}, so ${Math.abs(long - s.length)} ${s.length < long ? "missing" : "too many"}.`);
    let at = 0, wrong = "";
    for (const [n, kind] of partsOf(land[1])) { const part = rest.slice(at, at + n), bad = { n: /\D/, a: /[^A-Z]/, c: /[^A-Z0-9]/ }[kind].exec(part); if (bad && !wrong) wrong = `Sign ${at + bad.index + 5} should be a ${kind === "n" ? "digit" : "letter"}, and is ${bad[0]}. ${{ O: "Is it a zero?", I: "Is it a one?", 0: "Is it the letter O?", 1: "Is it the letter I?" }[bad[0]] ?? ""}`.trim(); at += n; }
    const good = !wrong && mod97(rest + s.slice(0, 4)) === 1;
    return { big: { value: good ? "Written correctly" : "There is a mistake in it", note: wrong || (good ? undefined : "The check digits don't fit the rest: a sign is wrong, or two are swapped."), copy: false }, rows: [["Country", land[0]], ["Written with spaces", fours(s)], ["For a computer", s], ["Check digits", s.slice(2, 4), good ? "fit the rest" : wrong ? undefined : `the rest asks for ${checkOf(code, rest)}`], ["Account in the country", rest], ["Signs", String(s.length)]] };
  },
};

// ── Books ──────────────────────────────────────────────────────
export const ean = (s) => (10 - ([...s].reverse().reduce((n, c, i) => n + Number(c) * (i % 2 ? 1 : 3), 0) % 10)) % 10; // for a number without its check digit
const ten = (s) => { const r = (11 - ([...s].reduce((n, c, i) => n + Number(c) * (10 - i), 0) % 11)) % 11; return r === 10 ? "X" : String(r); };
const GROUPS = [["978", [["0", "English"], ["1", "English"], ["2", "French"], ["3", "German"], ["4", "Japan"], ["5", "Russia and neighbours"], ["600", "Iran"], ["601", "Kazakhstan"], ["602", "Indonesia"], ["603", "Saudi Arabia"], ["604", "Vietnam"], ["605", "Turkey"], ["606", "Romania"], ["607", "Mexico"], ["612", "Peru"], ["614", "Lebanon"], ["615", "Hungary"], ["617", "Ukraine"], ["618", "Greece"], ["65", "Brazil"], ["7", "China"], ["80", "Czechia and Slovakia"], ["81", "India"], ["82", "Norway"], ["83", "Poland"], ["84", "Spain"], ["85", "Brazil"], ["86", "Balkans"], ["87", "Denmark"], ["88", "Italy"], ["89", "Korea"], ["90", "Netherlands"], ["91", "Sweden"], ["92", "international organisations"], ["93", "India"], ["94", "Netherlands"], ["950", "Argentina"], ["951", "Finland"], ["952", "Finland"], ["953", "Croatia"], ["954", "Bulgaria"], ["955", "Sri Lanka"], ["957", "Taiwan"], ["960", "Greece"], ["961", "Slovenia"], ["962", "Hong Kong"], ["963", "Hungary"], ["964", "Iran"], ["965", "Israel"], ["966", "Ukraine"], ["967", "Malaysia"], ["968", "Mexico"], ["969", "Pakistan"], ["970", "Mexico"], ["971", "Philippines"], ["972", "Portugal"], ["973", "Romania"], ["974", "Thailand"], ["975", "Turkey"], ["977", "Egypt"], ["978", "Nigeria"], ["979", "Indonesia"], ["981", "Singapore"], ["983", "Malaysia"], ["984", "Bangladesh"], ["986", "Taiwan"], ["987", "Argentina"], ["988", "Hong Kong"], ["989", "Portugal"]]], ["979", [["8", "United States"], ["10", "France"], ["11", "Korea"], ["12", "Italy"], ["13", "Spain"]]]];
export const isbnCheck = {
  kind: "form",
  fields: [{ id: "isbn", label: "ISBN", type: "text", default: "0-306-40615-2", mono: true, wide: true, hint: "The one with 10 or with 13 signs. The last one may be missing." }],
  compute({ isbn }) {
    const s = digits(isbn.replace(/^\s*isbn(?:-1[03])?[:\s]*/i, "")).toUpperCase();
    if (!s) problem("Type the ISBN from the back of a book.");
    if (!/^\d+X?$/.test(s)) problem("An ISBN has only digits, and an X at the end when it is an old one.");
    if (![9, 10, 12, 13].includes(s.length) || (s.endsWith("X") && s.length !== 10)) problem(`An ISBN has 10 or 13 signs. This one has ${s.length}.`);
    const old = s.length < 11, body = old ? s.slice(0, 9) : s.slice(0, 12);
    if (!old && !/^97[89]/.test(body)) problem("An ISBN with 13 digits begins with 978 or 979. This may be the number of something else: try the barcode check.");
    const right = old ? ten(body) : String(ean(body)), given = s.length === 10 || s.length === 13 ? s[s.length - 1] : null, good = given === null || given === right;
    const core = old ? body : body.slice(3), long = `${old ? `978${core}` : body}`, prefix = long.slice(0, 3), group = GROUPS.find(([p]) => p === prefix)[1].filter(([g]) => core.startsWith(g)).pop();
    return {
      big: { value: given === null ? body + right : good ? "Written correctly" : "There is a mistake in it", note: given === null ? `The last sign is ${right}.` : good ? undefined : `The last sign should be ${right}, and is ${given}. One of the others can be wrong as well.`, copy: given === null },
      rows: [...(good ? [["ISBN with 13 digits", long + ean(long)], ["ISBN with 10 signs", prefix === "978" ? core + ten(core) : "there is none for numbers that begin with 979"]] : []), ...(group ? [["Language or country", group[1], "of the publisher"]] : [])],
    };
  },
};

// ── Goods ──────────────────────────────────────────────────────
const LANDS = [[0, 19, "United States and Canada"], [20, 29, "numbers for use inside one shop"], [30, 39, "United States"], [40, 49, "numbers for use inside one shop"], [50, 59, "coupons"], [60, 139, "United States and Canada"], [200, 299, "numbers for use inside one shop"], [300, 379, "France and Monaco"], [380, 380, "Bulgaria"], [383, 383, "Slovenia"], [385, 385, "Croatia"], [387, 387, "Bosnia and Herzegovina"], [389, 389, "Montenegro"], [400, 440, "Germany"], [450, 459, "Japan"], [460, 469, "Russia"], [470, 470, "Kyrgyzstan"], [471, 471, "Taiwan"], [474, 474, "Estonia"], [475, 475, "Latvia"], [476, 476, "Azerbaijan"], [477, 477, "Lithuania"], [478, 478, "Uzbekistan"], [479, 479, "Sri Lanka"], [480, 480, "Philippines"], [481, 481, "Belarus"], [482, 482, "Ukraine"], [484, 484, "Moldova"], [485, 485, "Armenia"], [486, 486, "Georgia"], [487, 487, "Kazakhstan"], [489, 489, "Hong Kong"], [490, 499, "Japan"], [500, 509, "United Kingdom"], [520, 521, "Greece"], [528, 528, "Lebanon"], [529, 529, "Cyprus"], [530, 530, "Albania"], [531, 531, "North Macedonia"], [535, 535, "Malta"], [539, 539, "Ireland"], [540, 549, "Belgium and Luxembourg"], [560, 560, "Portugal"], [569, 569, "Iceland"], [570, 579, "Denmark"], [590, 590, "Poland"], [594, 594, "Romania"], [599, 599, "Hungary"], [600, 601, "South Africa"], [603, 603, "Ghana"], [604, 604, "Senegal"], [608, 608, "Bahrain"], [609, 609, "Mauritius"], [611, 611, "Morocco"], [613, 613, "Algeria"], [615, 615, "Nigeria"], [616, 616, "Kenya"], [618, 618, "Ivory Coast"], [619, 619, "Tunisia"], [620, 620, "Tanzania"], [621, 621, "Syria"], [622, 622, "Egypt"], [624, 624, "Libya"], [625, 625, "Jordan"], [626, 626, "Iran"], [627, 627, "Kuwait"], [628, 628, "Saudi Arabia"], [629, 629, "United Arab Emirates"], [640, 649, "Finland"], [690, 699, "China"], [700, 709, "Norway"], [729, 729, "Israel"], [730, 739, "Sweden"], [740, 740, "Guatemala"], [741, 741, "El Salvador"], [742, 742, "Honduras"], [743, 743, "Nicaragua"], [744, 744, "Costa Rica"], [745, 745, "Panama"], [746, 746, "Dominican Republic"], [750, 750, "Mexico"], [754, 755, "Canada"], [759, 759, "Venezuela"], [760, 769, "Switzerland and Liechtenstein"], [770, 771, "Colombia"], [773, 773, "Uruguay"], [775, 775, "Peru"], [777, 777, "Bolivia"], [778, 779, "Argentina"], [780, 780, "Chile"], [784, 784, "Paraguay"], [786, 786, "Ecuador"], [789, 790, "Brazil"], [800, 839, "Italy, San Marino and the Vatican"], [840, 849, "Spain and Andorra"], [850, 850, "Cuba"], [858, 858, "Slovakia"], [859, 859, "Czechia"], [860, 860, "Serbia"], [865, 865, "Mongolia"], [867, 867, "North Korea"], [868, 869, "Turkey"], [870, 879, "Netherlands"], [880, 881, "South Korea"], [884, 884, "Cambodia"], [885, 885, "Thailand"], [888, 888, "Singapore"], [890, 890, "India"], [893, 893, "Vietnam"], [896, 896, "Pakistan"], [899, 899, "Indonesia"], [900, 919, "Austria"], [930, 939, "Australia"], [940, 949, "New Zealand"], [955, 955, "Malaysia"], [958, 958, "Macau"], [977, 977, "magazines"], [978, 979, "books"], [990, 999, "coupons"]];
/** UPC-E, the short one of small packs, back to its 12 digits. */
export const longUpc = (s) => { const [n, a, b, c, d, e, f] = s.slice(0, 7); return f < "3" ? `${n}${a}${b}${f}0000${c}${d}${e}` : f === "3" ? `${n}${a}${b}${c}00000${d}${e}` : f === "4" ? `${n}${a}${b}${c}${d}00000${e}` : `${n}${a}${b}${c}${d}${e}0000${f}`; };
const KINDS = { 8: "EAN-8", 12: "UPC-A", 13: "EAN-13", 14: "GTIN-14, for boxes" };
export const eanCheck = {
  kind: "form",
  fields: [
    { id: "code", label: "Number under the barcode", type: "text", default: "4006381333931", mono: true, wide: true },
    { id: "short", label: "It is a short UPC-E", type: "switch", default: false, when: (v) => /^[01]\d{7}$/.test(digits(v.code)), hint: "The narrow barcode on small packs from the United States." },
    { id: "missing", label: "The last digit is missing", type: "switch", default: false, hint: "Then I work it out." },
  ],
  compute({ code, short, missing }) {
    const s = digits(code);
    if (!s) problem("Type the number under a barcode.");
    if (/\D/.test(s)) problem("There are only digits under a barcode of goods.");
    const long = missing ? s.length + 1 : s.length;
    if (!KINDS[long]) problem(`These numbers have 8, 12, 13 or 14 digits${missing ? " with the last one" : ""}. This one has ${long}.`);
    const upce = short && long === 8 && /^[01]/.test(s), given = missing ? null : s[s.length - 1], body = upce ? longUpc(s) : missing ? s : s.slice(0, -1), right = String(ean(body)), good = given === null || given === right, all = body + right;
    const full = all.padStart(13, "0"), three = Number(all.length === 14 ? all.slice(1, 4) : all.length === 8 ? all.slice(0, 3) : full.slice(0, 3)), land = LANDS.find(([a, b]) => three >= a && three <= b);
    return {
      big: { value: missing ? (upce ? s + right : all) : good ? "Written correctly" : "There is a mistake in it", note: missing ? `The last digit is ${right}.` : good ? undefined : `The last digit should be ${right}, and is ${given}. One of the others can be wrong as well.`, copy: missing },
      rows: [["Kind", upce ? "UPC-E" : KINDS[long]], ...(good && upce ? [["As UPC-A", all]] : []), ...(good ? [["With 14 digits", all.padStart(14, "0")]] : []), ...(land && !(all.length === 8 && three < 100) ? [["Number given out in", land[2], "where the company is registered, not where it was made"]] : [])],
    };
  },
};

// ── Cars ───────────────────────────────────────────────────────
const VALUE = Object.fromEntries([..."0123456789"].map((c) => [c, +c]).concat([..."ABCDEFGH"].map((c, i) => [c, i + 1]), [..."JKLMN"].map((c, i) => [c, i + 1]), [["P", 7], ["R", 9]], [..."STUVWXYZ"].map((c, i) => [c, i + 2])));
const WEIGHT = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2], YEARS = "ABCDEFGHJKLMNPRSTVWXY123456789";
export const vinDigit = (s) => { const r = [...s].reduce((n, c, i) => n + VALUE[c] * WEIGHT[i], 0) % 11; return r === 10 ? "X" : String(r); };
const REGIONS = [[/^[1457]/, "United States"], [/^2/, "Canada"], [/^3[A-W]/, "Mexico"], [/^J/, "Japan"], [/^K[L-R]/, "South Korea"], [/^L/, "China"], [/^M[A-E]/, "India"], [/^MZ/, "India"], [/^M[F-K]/, "Indonesia"], [/^M[L-R]/, "Thailand"], [/^P[L-R]/, "Malaysia"], [/^RF/, "Taiwan"], [/^S[A-M]/, "United Kingdom"], [/^S[N-T]/, "Germany"], [/^SU/, "Poland"], [/^TM/, "Czechia"], [/^TR/, "Hungary"], [/^UU/, "Romania"], [/^U5/, "Slovakia"], [/^VA|^V[B-E]/, "Austria"], [/^VF|^VR|^VN/, "France"], [/^V[S-W]/, "Spain"], [/^W/, "Germany"], [/^X[L-R]/, "Netherlands"], [/^X[4T]/, "Russia"], [/^YS|^YV/, "Sweden"], [/^Y[A-E]/, "Belgium"], [/^Z[A-R]/, "Italy"], [/^9[A-E3-9]/, "Brazil"], [/^8[A-E]/, "Argentina"], [/^NM|^NL/, "Turkey"], [/^AA|^A[B-H]/, "South Africa"], [/^6/, "Australia"]];
export const vinCheck = {
  kind: "form",
  fields: [{ id: "vin", label: "Vehicle number (VIN)", type: "text", default: "1M8GDM9AXKP042788", mono: true, wide: true, hint: "17 signs, on the papers, behind the windscreen or in the door frame." }],
  about: "It says whether the number can be right. Whether a car was stolen or in an accident is only known to the authorities and paid services.",
  compute({ vin }) {
    const s = vin.replace(/[\s-]+/g, "").toUpperCase();
    if (!s) problem("Type the 17 signs of the vehicle number.");
    const odd = /[^A-HJ-NPR-Z0-9]/.exec(s);
    if (odd) problem(/[IOQ]/.test(odd[0]) ? `The letter ${odd[0]} is never used in these numbers. It is probably a ${odd[0] === "I" ? 1 : 0}.` : `"${odd[0]}" can't be in a vehicle number.`);
    if (s.length !== 17) problem(`A vehicle number has 17 signs. This one has ${s.length}.${s.length < 17 ? " Cars from before 1981 can have shorter ones." : ""}`);
    const right = vinDigit(s), good = s[8] === right, must = /^[1-5]|^L|^7/.test(s), i = YEARS.indexOf(s[9]), now = new Date().getFullYear() + 1, years = i < 0 ? [] : [1980 + i, 2010 + i, 2040 + i].filter((y) => y <= now), first = /^[1-5]/.test(s) && /\d/.test(s[6]) ? years.slice(0, 1) : years.length > 1 && /^[1-5]/.test(s) ? years.slice(1) : years, land = REGIONS.find(([r]) => r.test(s));
    return {
      big: { value: good ? "Written correctly" : must ? "There is a mistake in it" : "Can't be checked", note: good ? undefined : must ? `Sign 9 should be ${right}, and is ${s[8]}. Another sign can be wrong as well.` : "Sign 9 is a check digit only in North America and China. Here it is not used, so read the number twice.", copy: false },
      rows: [["Built in", land?.[1] ?? "not known to me"], ["Company", s.slice(0, 3), "a code of the maker"], ["Model year", first.length ? first.join(" or ") : "not in the number", first.length && !must ? "many makers in Europe leave it out" : undefined], ["Factory", s[10]], ["Number of the car", s.slice(11)], ["Check digit", s[8], good ? "fits the rest" : undefined]],
    };
  },
};

// ── For testing ────────────────────────────────────────────────
// The numbers that payment companies and standards publish for tests. No card
// or account stands behind any of them.
const TESTS = {
  cards: [["Visa", "4111 1111 1111 1111"], ["Visa", "4242 4242 4242 4242"], ["Visa, 13 digits", "4222 2222 2222 2"], ["Mastercard", "5555 5555 5555 4444"], ["Mastercard, 2 series", "2223 0031 2200 3222"], ["Mastercard, debit", "5200 8282 8282 8210"], ["American Express", "3782 822463 10005"], ["American Express", "3714 496353 98431"], ["Discover", "6011 1111 1111 1117"], ["Diners Club", "3056 930902 5904"], ["JCB", "3530 1113 3330 0000"], ["UnionPay", "6200 0000 0000 0005"], ["Wrong check digit", "4242 4242 4242 4241"]],
  ibans: [["Germany", "DE89 3704 0044 0532 0130 00"], ["United Kingdom", "GB29 NWBK 6016 1331 9268 19"], ["France", "FR14 2004 1010 0505 0001 3M02 606"], ["Spain", "ES91 2100 0418 4502 0005 1332"], ["Italy", "IT60 X054 2811 1010 0000 0123 456"], ["Netherlands", "NL91 ABNA 0417 1643 00"], ["Switzerland", "CH93 0076 2011 6238 5295 7"], ["Austria", "AT61 1904 3002 3457 3201"], ["Belgium", "BE68 5390 0754 7034"], ["Poland", "PL61 1090 1014 0000 0712 1981 2874"], ["Sweden", "SE45 5000 0000 0583 9825 7466"], ["Norway", "NO93 8601 1117 947"], ["Denmark", "DK50 0040 0440 1162 43"], ["Finland", "FI21 1234 5600 0007 85"], ["Ireland", "IE29 AIBK 9311 5212 3456 78"], ["Portugal", "PT50 0002 0123 1234 5678 9015 4"], ["Turkey", "TR33 0006 1005 1978 6457 8413 26"], ["United Arab Emirates", "AE07 0331 2345 6789 0123 456"], ["Saudi Arabia", "SA03 8000 0000 6080 1016 7519"], ["Wrong check digits", "DE88 3704 0044 0532 0130 00"]],
  goods: [["ISBN, 10 signs", "0-306-40615-2"], ["ISBN with an X", "0-8044-2957-X"], ["ISBN, 13 digits", "978-0-306-40615-7"], ["EAN-13", "4006381333931"], ["EAN-8", "73513537"], ["UPC-A", "036000291452"], ["UPC-E", "04252614"], ["Vehicle number", "1M8GDM9AXKP042788"], ["Vehicle number", "11111111111111111"]],
};
export const testCardNumbers = {
  kind: "form",
  fields: [{ id: "what", label: "Numbers for", type: "choice", options: [["cards", "Cards"], ["ibans", "Bank accounts"], ["goods", "Books, goods, cars"]], wide: true }],
  compute({ what }) {
    return { rows: TESTS[what].map(([k, v]) => [k, v]), note: { cards: "Payment companies publish these for trying out a shop. They pass the check of the digits and never pay anything. Any date in the future and any three digits go with them.", ibans: "The examples from the registry of the standard. They pass the check, and no account of a customer stands behind them.", goods: "Known examples from the standards, all correct." }[what] };
  },
};
export const TEST_NUMBERS = TESTS;
