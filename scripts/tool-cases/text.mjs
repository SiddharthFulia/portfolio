import assert from 'node:assert/strict'

const of = (list, name) => list?.find(([k]) => k === name)?.[1]
const style = (name) => (r) => of(r.styles, name)
const near = (a, b, by = 0.06) => Math.abs(Number(a) - b) <= by
const sorted = (l) => [...l].sort().join()

// ── In the browser ─────────────────────────────────────────────
const textIn = async (page, name, value) => page.getByLabel(name, { exact: true }).fill(value)
const frame = (page) => page.frameLocator('.tx-sheet iframe[data-front]')

export default {
  // ── Counting and measuring ──
  "word-counter": [
    { in: "Don't panic. It's 3.5 km to Rio-Town!", want: "7" },
    { in: "", with: {}, want: "0" },
    { in: "今日は天気がいい。", want: (r) => Number(r.big.value) >= 4 && of(r.stats, "Characters") === "9" },
    { in: "One. Two three!\n\nFour?", want: (r) => of(r.stats, "Sentences") === "3" && of(r.stats, "Paragraphs") === "2" && of(r.stats, "Lines") === "3" },
    { in: Array(480).fill("word").join(" "), want: (r) => /^2 min/.test(r.big.note) },
    { in: "The price is Rs. 500. Buy it now. Dr. A. Rao of the U.S. Army said so at 5 p.m. yesterday.", want: (r) => of(r.stats, "Sentences") === "3" },
    { in: "No. That is wrong. See No. 5.", want: (r) => of(r.stats, "Sentences") === "3" },
    { in: "डॉ. शर्मा आए। रु. ५०० दिए।", want: (r) => of(r.stats, "Sentences") === "2" && r.big.value === "6" },
    { do: async (page) => { const f = page.locator("input[type=file]").first(), field = page.locator(".tl-in-text"); await f.setInputFiles({ name: "excel.txt", mimeType: "text/plain", buffer: Buffer.from("\ufeffTea \u0939\u093f\u0928\u094d\u0926\u0940", "utf16le") }); await page.waitForFunction(() => document.querySelector(".tl-in-text").value === "Tea \u0939\u093f\u0928\u094d\u0926\u0940"); await f.setInputFiles({ name: "old.txt", mimeType: "text/plain", buffer: Buffer.from("caf\xe9 \x80 5", "latin1") }); await page.waitForFunction(() => document.querySelector(".tl-in-text").value === "caf\u00e9 \u20ac 5"); await f.setInputFiles({ name: "letter.docx", mimeType: "", buffer: Buffer.from("PK\x03\x04\x14\x00", "latin1") }); await page.getByText("letter.docx holds no plain text").waitFor(); assert.equal(await field.inputValue(), "caf\u00e9 \u20ac 5") } },
  ],
  "character-counter": [
    { in: "👨‍👩‍👧 é", want: "3" },
    { in: "e\u0301", want: (r) => r.big.value === "1" && of(r.rows, "Bytes as UTF-8") === "3" && of(r.rows, "Code points") === "2" },
    { in: "hello world", with: { most: "8" }, want: (r) => r.big.note === "3 over the limit of 8" },
    { in: "hello", with: { most: "ten" }, error: /whole number/ },
    { in: "🇮🇳👍🏽", want: (r) => r.big.value === "2" && of(r.rows, "Units as UTF-16") === "8" },
  ],
  "keyword-density": [
    { in: "The cat and the dog and the cat", want: (r) => r.table.rows[0].join() === "cat,2,25.0%" && r.table.rows.length === 2 },
    { in: "red car, red car, blue car", with: { size: "2", skip: false }, want: (r) => r.table.rows[0].slice(0, 2).join() === "red car,2" },
  ],
  "letter-frequency": [
    { in: "Banana, É!", want: (r) => r.table.rows.map((x) => x.slice(0, 2).join("")).join() === "a3,b1,e1,n2" },
    { in: "zzy", with: { order: "often" }, want: (r) => r.table.rows[0].join() === "z,2,66.7%" },
    { in: "Йога", want: (r) => r.table.rows.some((x) => x[0] === "й") },
    { in: "한국", want: (r) => r.table.rows.length === 2 },
    { in: "किताब", want: (r) => r.table.rows.map((x) => x[0]).sort().join() === ["कि", "ता", "ब"].sort().join() },
  ],
  "word-list": [
    { in: "The cat and THE dog", want: "and\ncat\ndog\nthe" },
    { in: "b a b", with: { order: "often" }, want: "b\na" },
  ],
  readability: [
    { in: "The cat sat on the mat.", want: (r) => near(r.big.value, 116.1) && near(of(r.rows, "Flesch-Kincaid"), -1.45, 0.1) },
    { in: "This is a sentence. This one is too.", want: (r) => of(r.stats, "Words in a sentence") === "4.0" },
  ],
  "syllable-counter": [
    { in: "An old silent pond\nA frog jumps into the pond\nSplash! Silence again.", want: "17" },
    { in: "beautiful table asked wanted", want: "8" },
  ],
  // ── Comparing ──
  "compare-texts": [
    { in: "a\nb\nc", second: "a\nc", want: (r) => of(r.stats, "Removed") === "1" && of(r.stats, "The same") === "2" },
    { in: "same", second: "same", want: "The same" },
    { in: "Hello  World", second: "hello world", with: { caps: true, space: true }, want: "The same" },
    { in: "caf\u00e9", second: "cafe\u0301", want: (r) => r.big.value === "The same" && /stored in another way/.test(r.big.note) },
  ],
  "compare-lists": [
    { in: "a\nb\nc", second: "C\nb\nd", want: "b\nc" },
    { in: "a\nb\nc", second: "C\nb\nd", with: { want: "first" }, want: "a" },
    { in: "a\nb\nc", second: "C\nb\nd", with: { want: "apart", caps: true }, want: (r) => sorted(r.text.split("\n")) === "C,a,c,d" },
    { in: "x\nx\ny", second: "y\nz", with: { want: "all" }, want: "x\ny\nz" },
  ],
  "merge-lists": [
    { in: "a\nb", second: "1\n2\n3", want: "a\nb\n1\n2\n3" },
    { in: "a\nb", second: "1\n2\n3", with: { how: "turns" }, want: "a\n1\nb\n2\n3" },
    { in: "a\nb", second: "1\n2", with: { how: "beside", glue: ";" }, want: "a;1\nb;2" },
  ],
  // ── Finding and replacing ──
  "find-replace": [
    { in: "The cat, the Cat, concatenate", with: { find: "cat", to: "dog", alone: true }, want: "The dog, the dog, concatenate" },
    { in: "a.b.c", with: { find: ".", to: "$&-" }, want: "a$&-b$&-c" },
    { in: "2027-03-09", with: { how: "pattern", pattern: "(\\d+)-(\\d+)-(\\d+)", to: "$3.$2.$1" }, want: "09.03.2027" },
    { in: "x", with: { how: "pattern", pattern: "(" }, error: /./ },
    { in: "one two", with: { how: "many", pairs: "one => two\ntwo => one" }, want: "two one" },
    { in: "caf\u00e9 and cafe\u0301", with: { find: "caf\u00e9", to: "bar" }, want: "bar and bar" },
  ],
  "filter-lines": [
    { in: "error 1\nfine\nERROR 2", with: { words: "error" }, want: "error 1\nERROR 2" },
    { in: "error 1\nfine", with: { words: "error", keep: "no" }, want: "fine" },
    { in: "a 10%\nb", with: { how: "pattern", pattern: "\\d+%" }, want: "a 10%" },
    { in: "ab\nba\nabba", with: { how: "starts", words: "ab" }, want: "ab\nabba" },
  ],
  // ── Cleaning ──
  "clean-text": [
    { in: "a\u200bb  c \n\n\n\nd", want: "ab c\n\nd" },
    { in: "“Hi” ’tis", with: { quotes: true }, want: "\"Hi\" 'tis" },
    { in: "👨‍👩‍👧 stays", want: "👨‍👩‍👧 stays" },
  ],
  "hidden-characters": [
    { in: "a\u200bb\u00a0c", want: (r) => r.big.value === "2" && r.text === "ab c" },
    { in: "plain", want: (r) => r.big.value === "0" },
    { in: "می‌خواهم 👩‍🚀", want: (r) => r.big.value === "0" && r.text === "می‌خواهم 👩‍🚀" },
  ],
  "remove-line-breaks": [
    { in: "one\ntwo\n\nthree\nfour", want: "one two\n\nthree four" },
    { in: "inter-\nnational", want: "international" },
    { in: "a\nb\n\nc", with: { keep: false }, want: "a b c" },
    { in: "今天天气很好，\n我们去公园。\n\n오늘은\n좋아요", want: "今天天气很好，我们去公园。\n\n오늘은 좋아요" },
  ],
  "remove-extra-spaces": [
    { in: "  a   b\t c  \n d", want: "a b c\nd" },
    { in: "a b c", with: { all: true }, want: "abc" },
  ],
  "remove-empty-lines": [
    { in: "a\n\n \nb\n\nc", want: "a\nb\nc" },
    { in: "a\n\n\n\nb\nc", with: { most: "1" }, want: "a\n\nb\nc" },
  ],
  "remove-duplicate-lines": [
    { in: "a\nb\nA\na", want: "a\nb" },
    { in: "a\nb\nA\na", with: { caps: true }, want: "a\nb\nA" },
    { in: "a\nb\na", with: { keep: "once" }, want: "b" },
    { in: "a\nb\na", with: { keep: "twice" }, want: "a" },
  ],
  "remove-punctuation": [
    { in: "Hi, don't! (3.5)", want: "Hi don't 3.5" },
    { in: "Hi, don't! (3.5)", with: { keep: false }, want: "Hi dont 35" },
    { in: "a + b = $5 👍", with: { signs: true }, want: /^a\s+b\s+5 👍$/ },
  ],
  "remove-numbers": [
    { in: "Room 12b costs 1,499.50 a night", want: "Room 12b costs a night" },
    { in: "a1b22", with: { what: "digits" }, want: "ab" },
    { in: "1. Buy 2 eggs\n2) Eat", with: { what: "list" }, want: "Buy 2 eggs\nEat" },
    { in: "Due 30/12/2026 or 2026-12-30, pages 3-5, A4 paper", want: "Due or, pages, A4 paper" },
  ],
  "remove-emojis": [
    { in: "Hi 👋🏽 there 👨‍👩‍👧", want: "Hi there" },
    { in: "Room #1 © 2027", want: "Room #1 © 2027" },
    { in: "Hi 👋🏽 there 🇮🇳", with: { put: "only" }, want: (r) => r.text.replace(/\s/g, "") === "👋🏽🇮🇳" },
  ],
  "remove-accents": [
    { in: "Crème brûlée, Łódź, smørrebrød, Straße", want: "Creme brulee, Lodz, smorrebrod, Strasse" },
    { in: "Müller Öl", with: { german: true }, want: "Mueller Oel" },
    { in: "हिन्दी", want: "हिन्दी" },
  ],
  "remove-html-tags": [
    { in: "<p>One &amp; two</p><script>alert(1)</script><p>Three<br>four</p>", want: "One & two\n\nThree\nfour" },
    { in: "<ul><li>a</li><li>b</li></ul>", want: "- a\n- b" },
    { in: '<a href="https://example.com">here</a>', with: { links: true }, want: "here (https://example.com)" },
  ],
  "smart-quotes": [
    { in: "\"It's 'fine',\" she said in the '90s.", want: "“It’s ‘fine’,” she said in the ’90s." },
    { in: "\"Ja\"", with: { lang: "de" }, want: "„Ja“" },
    { in: "“It’s”", with: { to: "straight" }, want: "\"It's\"" },
  ],
  // ── Letters and names ──
  "change-case": [
    { in: "straße", want: "STRASSE" },
    { in: "HELLO WORLD. how ARE you?", with: { to: "sentence", keep: false }, want: "Hello world. How are you?" },
    { in: "ask mr. LEE, e.g. ON monday. ok? yes", with: { to: "sentence", keep: false }, want: "Ask mr. lee, e.g. on monday. Ok? Yes" },
    { in: "istanbul", with: { lang: "tr" }, want: "İSTANBUL" },
    { in: "the quick fox", with: { to: "words" }, want: "The Quick Fox" },
    { in: "გამარჯობა მსოფლიო", with: { to: "words" }, want: "გამარჯობა მსოფლიო" },
  ],
  "title-case": [
    { in: "the lord of the rings", want: "The Lord of the Rings" },
    { in: "a walk through the park", want: "A Walk Through the Park" },
    { in: "a walk through the park", with: { style: "chicago" }, want: /^A Walk (through|Through) the Park$/ },
  ],
  "name-styles": [
    { in: "XMLHttpRequest id2", want: (r) => of(r.rows, "snake_case") === "xml_http_request_id2" || of(r.rows, "snake_case") === "xml_http_request_id_2" },
    { in: "first-name", want: (r) => of(r.rows, "camelCase") === "firstName" && of(r.rows, "CONSTANT_CASE") === "FIRST_NAME" },
    { in: "user id\nuser name", want: (r) => r.table.head.includes("CONSTANT_CASE") },
  ],
  "slug-maker": [
    { in: "Crème Brûlée: 10 Tips & Tricks!", want: /^creme-brulee-10-tips-(and-)?tricks$/ },
    { in: "Öl für Müller", with: { german: true }, want: "oel-fuer-mueller" },
    { in: "Привет мир", want: "privet-mir" },
    { in: "Καλημέρα Ελλάδα", want: "kalimera-ellada" },
    { in: "漢字 book", want: (r) => r.text === "book" && /left out/.test(r.note) },
    { in: "नमस्ते दुनिया: भारत के १० शहर", want: "namaste-duniya-bharat-ke-10-shahar" },
    { in: "नमस्\u200dते दुनिया", with: { letters: "all" }, want: "नमस्ते-दुनिया" },
    { in: "你好", want: (r) => r.text === "" && /Every alphabet/.test(r.note) },
  ],
  // ── Lines and lists ──
  "sort-lines": [
    { in: "pear\napple\n\nBanana", want: "apple\nBanana\npear" },
    { in: "file10\nfile9\nfile1", want: "file1\nfile9\nfile10" },
    { in: "10 a\n9 b\n-3 c\nno number", with: { by: "num" }, want: "-3 c\n9 b\n10 a\nno number" },
    { in: "ccc\na\nbb", with: { by: "len", down: true }, want: "ccc\nbb\na" },
    { in: "a\nB", with: { caps: true }, want: "B\na" },
    { in: "a\r\nb\r\nc", with: { by: "mix" }, want: (r) => r.text.split("\n").sort().join("") === "abc" },
    { in: "₹1,20,000 car\n₹1,200 bike\n₹950 shoes\nno price", with: { by: "num" }, want: "₹950 shoes\n₹1,200 bike\n₹1,20,000 car\nno price" },
    { in: "item-5\nitem-3\n-2 degrees\nनंबर ४\n12,5 kg", with: { by: "num" }, want: "-2 degrees\nitem-3\nनंबर ४\nitem-5\n12,5 kg" },
    { in: "9\nx\n10", with: { by: "num", down: true }, want: "10\n9\nx" },
    { in: "👨‍👩‍👧‍👦\nabc\nनमस्ते\nab", with: { by: "len" }, want: "👨‍👩‍👧‍👦\nab\nabc\nनमस्ते" },
    { do: async (page) => { await page.getByRole("radio", { name: "Shuffle" }).click(); await textIn(page, "Your lines", Array.from({ length: 30 }, (_, i) => `line ${i}`).join("\n")); const out = page.locator(".tl-out-text"); await page.waitForFunction(() => document.querySelector(".tl-out-text")?.value.includes("line 29")); const one = await out.inputValue(); await page.getByRole("button", { name: "Shuffle again" }).click(); await page.waitForTimeout(150); const two = await out.inputValue(); assert.notEqual(one, two); assert.equal(sorted(one.split("\n")), sorted(two.split("\n"))) } },
  ],
  "list-marks": [
    { in: "one\ntwo", want: "1. one\n2. two" },
    { in: "- one\n- two", with: { mark: "a", after: ")" }, want: "a) one\nb) two" },
    { in: Array(4).fill("x").join("\n"), with: { mark: "i" }, want: "i. x\nii. x\niii. x\niv. x" },
    { in: "1. one\n[ ] two\n• three", with: { mark: "off" }, want: "one\ntwo\nthree" },
    { in: "one", with: { from: "two" }, error: /number/ },
  ],
  "prefix-suffix": [
    { in: "a\n\nb", with: { before: "<", after: ">" }, want: "<a>\n\n<b>" },
    { in: "<a>\n<b>", with: { before: "<", after: ">", off: true }, want: "a\nb" },
  ],
  "wrap-text": [
    { in: "The quick brown fox", with: { at: 10 }, want: "The quick\nbrown fox" },
    { in: "漢字漢字漢字", with: { at: 10, cut: true }, want: /^漢字漢字漢\n字$/ },
  ],
  "list-to-commas": [
    { in: "a\nb\na\nc", want: "a, b, c" },
    { in: "it's\nb", with: { around: "'", wrap: "()" }, want: "('it''s', 'b')" },
    { in: "a\nb\nc", with: { end: "and" }, want: /^a, b,? and c$/ },
  ],
  "commas-to-list": [
    { in: "a, \"b, c\", d", want: "a\nb, c\nd" },
    { in: "a;b;c", want: "a\nb\nc" },
    { in: "苹果，梨、桃；杏", want: "苹果\n梨\n桃\n杏" },
    { in: "تفاح، موز؛ تمر", want: "تفاح\nموز\nتمر" },
  ],
  "text-to-columns": [
    { in: "a,b,c\n1,2,3", with: { at: "comma", pick: "3,1" }, want: (r) => JSON.stringify(r.table.rows) === '[["c","a"],["3","1"]]' },
    { in: "a,b", with: { at: "comma", pick: "9" }, error: /column/ },
  ],
  "split-text": [
    { in: "One two. Three four. Five six.", with: { n: "20" }, want: (r) => r.rows.map((x) => x[1]).join("|") === "One two. Three four.|Five six." },
    { in: "a b c d", with: { by: "words", n: "2" }, want: (r) => r.rows.map((x) => x[1]).join("|") === "a b|c d" },
    { in: "text", with: { n: "0" }, error: /characters/ },
    { in: "a b c d e f g h i j", with: { by: "parts", k: "4" }, want: (r) => r.rows.map((x) => x[1].split(" ").length).sort().join("") === "2233" },
    { in: "a b c", with: { by: "parts", k: "7" }, want: (r) => r.rows.length === 3 && /only 3 words/.test(r.note) },
    { in: Array(60).fill("word").join(" "), with: { n: "30", mark: true }, want: (r) => r.rows.every((x) => x[1].length <= 30) && r.rows[0][1].startsWith(`1/${r.rows.length} `) },
  ],
  "reverse-text": [
    { in: "ab👨‍👩‍👧é", want: "é👨‍👩‍👧ba" },
    { in: "one two three", with: { what: "words" }, want: "three two one" },
    { in: "a\nb\nc", with: { what: "lines" }, want: "c\nb\na" },
  ],
  "repeat-text": [
    { in: "ab", with: { times: "3", between: "" }, want: "ababab" },
    { in: "ab", with: { times: "3", between: "\n" }, want: "ab\nab\nab" },
    { in: "ab", with: { times: "-1" }, error: /number/ },
  ],
  // ── Picking things out ──
  "extract-emails": [
    { in: "Write to Ada.L@Example.com, ada.l@example.com or <x+y@mail.co.uk>.", want: "ada.l@example.com\nx+y@mail.co.uk" },
    { in: "info [at] example [dot] org", want: "info@example.org" },
    { in: "a@b, @name, 10@ night", want: (r) => !r.text },
    { in: "लिखें राम@उदाहरण.भारत पर।", want: "राम@उदाहरण.भारत" },
  ],
  "extract-links": [
    { in: "See https://example.com/a_(b), http://x.org. and www.test.de!", want: "https://example.com/a_(b)\nhttp://x.org\nhttps://www.test.de" },
    { in: "https://www.example.com/a?b=1 https://example.org/c", with: { site: true }, want: /example\.com\n.*example\.org/ },
    { in: "Form: forms.gle/abc, देखें https://example.com/क। और उदाहरण.भारत", want: "https://forms.gle/abc\nhttps://example.com/क\nhttps://उदाहरण.भारत" },
  ],
  "extract-phone-numbers": [
    { in: "Call +44 20 7946 0958 or (555) 010-9999, not 2027-01-05.", want: (r) => /\+44/.test(r.text) && !/2027/.test(r.text) },
    { in: "On 30/12/2026 10:30, 2026-12-30 14:05 or 30.12.26 call 98765 43210", want: "98765 43210" },
    { in: "91 98765 43210, 098765 43210, 919876543210, 98765-43210", with: { code: "91", once: true }, want: "+919876543210" },
    { in: "The plot costs 1,20,00,000 rupees", want: (r) => r.text === "" },
  ],
  "extract-numbers": [
    { in: "3 apples, -2.5 degrees, 1,250 people", want: (r) => r.text === "3\n-2.5\n1250" && of(r.stats, "Sum") === "1,250.5" },
    { in: "1.250,50 Euro", with: { marks: "eu" }, want: "1250.5" },
    { in: "Paid ₹1,20,000 and 1,00,00,000.50, then ५०० more", want: "120000\n10000000.5\n500" },
  ],
  "extract-hashtags": [
    { in: "Hi #Sea #sea @anna! C# and mail a@b.de #über_2027", want: "#Sea\n#über_2027" },
    { in: "Hi #Sea @anna", with: { what: "@", bare: true }, want: "anna" },
  ],
  // ── Markdown ──
  "markdown-preview": [
    { do: async (page) => { await textIn(page, "Your Markdown", "# Hi\n\nA **bold** <u>word</u>"); await frame(page).locator("h1").filter({ hasText: "Hi" }).waitFor(); assert.equal(await frame(page).locator("strong").innerText(), "bold"); assert.equal(await page.locator(".tx-sheet iframe").first().getAttribute("sandbox"), "") } },
    { do: async (page) => { const box = page.getByLabel("Your Markdown", { exact: true }); await box.fill("word"); await box.selectText(); await page.getByRole("button", { name: "Bold" }).click(); assert.equal(await box.inputValue(), "**word**"); await page.getByRole("button", { name: "Bold" }).click(); assert.equal(await box.inputValue(), "word"); await page.keyboard.press("Control+z"); assert.equal(await box.inputValue(), "**word**"); await box.fill("a\nb"); await box.selectText(); await page.getByRole("button", { name: "Numbered list" }).click(); assert.equal(await box.inputValue(), "1. a\n2. b") } },
    { do: async (page) => { const box = page.getByLabel("Your Markdown", { exact: true }); await box.fill(Array.from({ length: 80 }, (_, i) => `Paragraph ${i + 1} of a long text.`).join("\n\n")); await box.press("Control+End"); await box.pressSequentially(" End"); await frame(page).getByText("80 of a long text. End").waitFor(); await page.waitForTimeout(300); const f = page.frames().filter((x) => x.parentFrame() && x !== page.mainFrame()); const y = await Promise.all(f.map((x) => x.evaluate(() => scrollY))); assert(Math.max(...y) > 500, `the preview stays at the top (${y})`) } },
    { do: async (page) => { // a page the preview had a moment ago comes back as well, by Ctrl+Z and by hand
      const box = page.getByLabel("Your Markdown", { exact: true }), sees = (html) => page.waitForFunction((html) => document.querySelector(".tx-sheet iframe[data-front]")?.srcdoc.includes(`</i>${html}\n`), html, { timeout: 5000 })
      await box.fill("word"); await sees("<p>word</p>"); await box.selectText(); await page.getByRole("button", { name: "Bold" }).click(); await sees("<p><strong>word</strong></p>"); await page.keyboard.press("Control+z"); await sees("<p>word</p>")
      for (const t of ["tea", "coffee", "tea"]) { await box.fill(t); await sees(`<p>${t}</p>`) } await frame(page).getByText("tea", { exact: true }).waitFor()
      await box.fill("milk"); await page.waitForTimeout(125); await box.fill("tea"); await page.waitForTimeout(900); await sees("<p>tea</p>") } },
    { do: async (page, help) => { await textIn(page, "Your Markdown", "# Tea & <b>cake</b>"); const f = await help.save(page.getByRole("button", { name: "Download as a page" })); assert.match(f.bytes.toString(), /<h1 id="tea--cake">Tea &amp; <b>cake<\/b><\/h1>/) } },
    { do: async (page) => { // whatever a text brings along sleeps in the preview, a link that runs code is none, and the page says so
    await textIn(page, "Your Markdown", 'Tea\n\n<script>parent.PWN=1</script><img src=x onerror="parent.PWN=2">\n\n<meta http-equiv="refresh" content="0;url=https://example.com/">\n\n<form action="https://example.com/"><button>Send</button></form>\n\n[one](javascript:parent.PWN=3)');
    await frame(page).getByText("Tea").waitFor(); await page.getByText("They sleep in this preview").waitFor(); await frame(page).getByRole("button", { name: "Send" }).click(); await frame(page).getByText("one", { exact: true }).click(); assert.equal(await frame(page).getByRole("link").count(), 0); await page.getByText("One link that would run code when pressed is now plain text.").waitFor(); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.PWN), undefined); await frame(page).getByText("Tea").waitFor(); assert.equal(await page.locator(".tx-sheet iframe[data-front]").getAttribute("sandbox"), "")
    await textIn(page, "Your Markdown", "A `<script>` in words."); await frame(page).getByText("in words").waitFor(); assert.equal(await page.getByText("They sleep in this preview").count(), 0) } },
  ],
  "markdown-table": [
    { do: async (page) => { await textIn(page, "Bring a table along", "Name;Age\nAnna;31\nBo | x;4"); await page.getByRole("button", { name: "Put it into the table" }).click(); await page.getByLabel("Heading, column 2").focus(); await page.getByRole("button", { name: "Text on the right" }).click(); assert.equal(await page.getByLabel("Markdown", { exact: true }).inputValue(), "| Name    | Age |\n| ------- | --: |\n| Anna    |  31 |\n| Bo \\| x |   4 |") } },
    { do: async (page) => { await page.getByLabel("Row 1, column 1").focus(); await page.getByRole("button", { name: "Remove the row" }).click(); await page.getByRole("button", { name: "Column", exact: true }).click(); const v = await page.getByLabel("Markdown", { exact: true }).inputValue(); assert(!v.includes("Apples") && v.split("\n")[0].split("|").length === 6, v) } },
    { do: async (page) => { await page.getByRole("button", { name: "Put it into the table" }).click(); await page.getByText("Paste a table first").waitFor() } },
  ],
  "markdown-to-html": [
    { in: "# Hi\n\n*a* **b**", want: "<h1>Hi</h1>\n<p><em>a</em> <strong>b</strong></p>" },
    { in: "- [x] a\n- b", want: '<ul>\n<li><input type="checkbox" disabled checked> a</li>\n<li>b</li>\n</ul>' },
    { in: "`<b>` & 2 < 3", want: "<p><code>&lt;b&gt;</code> &amp; 2 &lt; 3</p>" },
    { in: "| a | b |\n|---|--:|\n| 1 | 2 |", want: (r) => r.text.includes('<td align="right">2</td>') },
    { in: "## Tea time!", with: { ids: true }, want: '<h2 id="tea-time">Tea time!</h2>' },
    { in: "[a *b*](javascript:alert(1)) [c](<java&#10;script:x>) ![d](data:text/html,x) ![e](data:image/gif;base64,AA) [f](/g)", want: (r) => r.text === '<p>a <em>b</em> c d <img src="data:image/gif;base64,AA" alt="e"> <a href="/g">f</a></p>' && r.note === "3 links that would run code when pressed are now plain text." },
    { in: "<p onclick=x>a</p>\n\n[b](JavaScript:x)", want: (r) => r.text === "<p onclick=x>a</p>\n<p>b</p>" && /^One link .* is now plain text\. Your Markdown has HTML in it that can run code/.test(r.note) },
  ],
  "html-to-markdown": [
    { in: "<h1>A</h1><p>b <b>c</b> <i>d</i> <code>e</code></p>", want: "# A\n\nb **c** *d* `e`" },
    { in: "<ol><li>a<ul><li>b</li></ul></li><li>c</li></ol>", want: "1. a\n   - b\n2. c" },
    { in: "<p>2 * 3 [x]</p>", want: "2 \\* 3 \\[x\\]" },
    { in: '<a href="/x">y</a><script>z</script>', want: "[y](/x)" },
  ],
  "markdown-to-text": [
    { in: "# Hi\n\n**b** and [l](https://example.com)\n\n1. x\n2. y", want: "Hi\n\nb and l\n\n1. x\n2. y" },
    { in: "[l](https://example.com)", with: { links: true }, want: "l (https://example.com)" },
  ],
  "markdown-contents": [
    { in: "# A\n## B b!\n## B b\n```\n# not\n```", want: "- [A](#a)\n  - [B b!](#b-b)\n  - [B b](#b-b-1)" },
    { in: "no headings", error: /# and a space/ },
  ],
  // ── Writing ──
  "placeholder-text": [
    { with: { n: "2", kind: "latin" }, want: (r) => r.text.split("\n\n").length === 2 && r.text.startsWith("Lorem ipsum dolor sit amet, consectetur") },
    { with: { unit: "w", n: "37" }, want: (r) => r.text.split(/\s+/).length === 37 },
    { with: { unit: "s", n: "7" }, want: (r) => r.text.match(/\.(?=\s|$)/g).length === 7 },
    { with: { n: "many" }, error: /whole number/ },
  ],
  notepad: [
    { do: async (page) => {
      await textIn(page, "Your note", "Milk\nand eggs"); await page.getByRole("button", { name: "New note" }).click(); await textIn(page, "Your note", "Second thing");
      const list = (...want) => page.waitForFunction((w) => [...document.querySelectorAll(".tx-notes li b")].map((b) => b.innerText).join("|") === w, want.join("|"));
      await list("Second thing", "Milk");
      await textIn(page, "Search your notes", "EGGS"); await list("Milk"); await textIn(page, "Search your notes", "");
      await page.waitForTimeout(900); await page.reload(); await page.getByText("Milk", { exact: true }).click(); assert.equal(await page.getByLabel("Your note", { exact: true }).inputValue(), "Milk\nand eggs");
      await page.getByRole("button", { name: "Remove" }).click(); await list("Second thing"); await page.getByRole("button", { name: "Bring the removed note back" }).click(); await page.waitForFunction(() => document.querySelectorAll(".tx-notes li").length === 2); } },
  ],
  "word-cloud": [
    { do: async (page, help) => { await textIn(page, "Your words", "sea sea sea boat boat the the the the wind Sea's"); await page.waitForFunction(() => document.querySelectorAll(".tx-cloud text").length === 3); const t = await page.locator(".tx-cloud text").evaluateAll((l) => l.map((e) => [e.lastChild.data, Number(e.getAttribute("font-size"))])); assert.deepEqual(t.map((x) => x[0]), ["sea", "boat", "wind"]); assert(t[0][1] > t[1][1] && t[1][1] > t[2][1]);
      await page.waitForFunction(() => !document.querySelector('[aria-label="Download as PNG"]').disabled); const p = await help.image((await help.save(page.getByRole("button", { name: "Download as PNG" }))).bytes); assert.deepEqual([p.width, p.height], [2400, 1520]); assert.deepEqual(p.at(3, 3).slice(0, 3), [243, 248, 251]);
      const s = (await help.save(page.getByRole("button", { name: "Download as SVG" }))).bytes.toString(); assert.match(s, />sea<\/text>/) } },
    { do: async (page) => { await page.locator(".tx-cloud text").first().waitFor(); const b = await page.locator(".tx-cloud text").evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom] })); const box = await page.locator(".tx-cloud").evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom] }); assert(b.length > 25, `only ${b.length} words`); assert(b.every((r) => r[0] >= box[0] - 2 && r[2] <= box[2] + 2), "a word leaves the picture") } },
    { do: async (page) => { await page.getByRole("radio", { name: "A list with numbers" }).click(); await textIn(page, "Your words", "Tea 1,20,000\nMilk 60,000\n\u091a\u0940\u0928\u0940: \u0966\u0967\u0968\u0969\nSalt 4\nSalt 5\nCovid19"); await page.waitForFunction(() => document.querySelectorAll(".tx-cloud text").length === 5); const t = await page.locator(".tx-cloud text title").evaluateAll((l) => l.map((e) => e.textContent.replace(/\. Click.*/, ""))); assert.deepEqual(t, ["Tea: 120,000", "Milk: 60,000", "\u091a\u0940\u0928\u0940: 123", "Salt: 9", "Covid19: 1"]) } },
  ],
  "typing-test": [
    { do: async (page) => { await page.getByRole("radio", { name: "15 s" }).click(); const f = page.locator(".tx-typing textarea"), want = (await f.getAttribute("aria-label")).replace("Type this: ", ""); await f.focus(); await f.pressSequentially(want.slice(0, 59)); await f.pressSequentially("\u00a4"); await page.getByText("words a minute", { exact: false }).last().waitFor({ timeout: 20_000 }); await page.locator(".tl-big-value").waitFor({ timeout: 20_000 });
      // 59 right letters in 15 seconds: 59 / 5 / 0.25 = 47.2 words a minute, 59 of 60 are right
      assert.equal(await page.locator(".tl-big-value").innerText(), "47 words a minute"); assert.match(await page.locator(".tl-stats").innerText(), /98%/) } },
    { do: async (page) => { await page.getByRole("radio", { name: "15 s" }).click(); await page.getByRole("radio", { name: "Your text" }).click(); await textIn(page, "Your text", "\u0915\u093f\u0924\u093e\u092c \u0915\u0940 \u0926\u0941\u0915\u093e\u0928"); const f = page.locator(".tx-typing textarea"); await f.focus(); await f.pressSequentially("\u0915\u093f\u0924\u093e\u092c \u0915\u0940 \u0926\u0941\u0915\u093e\u0928", { delay: 40 }); await page.locator(".tl-stats").waitFor({ timeout: 20_000 }); assert.match(await page.locator(".tl-stats").innerText(), /100%/) } },
  ],
  // ── Reading and listening ──
  "read-aloud": [
    { do: async (page) => {
      await page.addInitScript(() => { const said = window.said = [], v = [["Ada", "en-GB", true], ["Cloudy", "en-US", false], ["Lena", "de-DE", true]].map(([name, lang, localService]) => ({ name, lang, localService, voiceURI: name })); Object.defineProperty(window, "SpeechSynthesisUtterance", { value: class { constructor(t) { this.text = t } } }); Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => v, cancel() {}, pause() {}, resume() {}, speak(u) { said.push([u.voice.name, u.text]); setTimeout(() => u.onboundary({ name: "word", charIndex: 0, charLength: 3 }), 100); setTimeout(() => u.onend({}), 1800) } } }) });
      await page.reload(); await textIn(page, "Your text", "Der Tee ist kalt. Das ist schade."); assert.deepEqual(await page.locator("#tx-voice option").evaluateAll((l) => l.map((o) => o.value)), ["Ada", "Lena"]);
      await page.getByRole("button", { name: "Read it out" }).click(); await page.locator(".tx-aloud mark", { hasText: "Der" }).waitFor(); await page.locator(".tx-aloud mark", { hasText: "Das" }).waitFor(); await page.getByRole("button", { name: "Read it out" }).waitFor(); assert.deepEqual((await page.evaluate(() => window.said)).map(([v, t]) => [v, t.trim()]), [["Lena", "Der Tee ist kalt."], ["Lena", "Das ist schade."]]) } },
    { do: async (page) => {
    await page.addInitScript(() => { const v = [{ name: "Ada", lang: "en-GB", localService: true, voiceURI: "Ada" }]; Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => v, cancel() {}, speak() {} } }) });
    await page.reload(); await textIn(page, "Your text", "The tea is cold."); assert.equal(await page.locator(".tl-note").count(), 0); await textIn(page, "Your text", "\u091a\u093e\u092f \u0920\u0902\u0921\u0940 \u0939\u0948\u0964"); await page.getByText("Your text looks like Hindi, and there is no voice for it on this device").waitFor() } },
  ],
  "speed-reader": [
    { do: async (page) => { await textIn(page, "Your text", "One two three. Four five."); const flash = page.locator(".tx-flash"); const word = async () => (await flash.innerText()).replace(/\s/g, ""); assert.equal(await word(), "One"); await page.getByRole("button", { name: "Next sentence" }).click(); assert.equal(await word(), "Four"); await page.getByRole("button", { name: "Sentence back" }).click(); await flash.press(" "); await page.getByText("Word 5 of 5").waitFor({ timeout: 5000 }); assert.equal(await word(), "five.") } },
    { do: async (page) => { await textIn(page, "Your text", "..."); await page.getByText("There is no word in your text yet.").waitFor(); await page.getByRole("button", { name: "Next sentence" }).click(); await page.locator(".tx-flash").press("ArrowLeft"); await page.getByText("There is no word in your text yet.").waitFor() } },
  ],
  // ── Letters to play with ──
  "fancy-letters": [
    { in: "Az 09", want: (r) => style("Bold")(r) === "𝐀𝐳 𝟎𝟗" && style("Double lines")(r) === "𝔸𝕫 𝟘𝟡" && style("Script")(r) === "𝒜𝓏 09" && style("In circles")(r) === "Ⓐⓩ ⓪⑨" },
    { in: "h C é", want: (r) => style("Italic")(r).startsWith("ℎ") && style("Old German")(r).includes("ℭ") && style("Bold")(r).normalize("NFD").endsWith("𝐞\u0301") },
    { in: "𝐇𝐢 🅷🅸", want: (r) => style("Plain again")(r) === "Hi HI" },
  ],
  "upside-down": [
    { in: "hey?", want: (r) => style("Upside down")(r) === "¿ʎǝɥ" && style("Backwards")(r) === "?yeh" },
    { in: "a\nb", want: (r) => style("Upside down")(r) === "q\nɐ" },
  ],
  "small-letters": [
    { in: "H2SO4", want: (r) => style("As a formula")(r) === "H₂SO₄" },
    { in: "x^2 + a_1", want: (r) => style("As a formula")(r) === "x² + a₁" && style("Raised")(r).startsWith("ˣ") },
    { in: "abc", want: (r) => style("Small capitals")(r) === "ᴀʙᴄ" },
  ],
  "glitch-text": [
    { in: "Hi", want: (r) => r.text.replace(/\p{M}/gu, "") === "Hi" && r.text.length > 5 },
    { in: "H\u0300\u0301\u0302i\u0316\u0334", with: { off: true }, want: "Hi" },
    { in: "Hi", with: { where: "up", how: 12 }, want: (r) => !/[\u0316-\u0338]/.test(r.text) },
  ],
  "letter-banner": [
    { in: "I", with: { look: "own", sign: "*" }, want: (r) => r.art === "***\n *\n *\n *\n***" },
    { in: "漢", want: (r) => /no drawing for 漢/.test(r.note) },
    { in: "L", with: { look: "half", front: "//" }, want: (r) => r.art.split("\n").length === 3 && r.art.startsWith("// █") },
  ],
  // ── Codes ──
  "morse-code": [
    { in: "SOS", want: "... --- ..." },
    { in: "PARIS 5?", want: ".--. .- .-. .. ... / ..... ..--.." },
    { in: ".... .. / - .... . .-. .", want: "HI THERE" },
    { in: "\u2212 \u2022", want: "TE" },
    { in: "..--..--", want: (r) => /Not a Morse letter/.test(r.note) },
    { in: "नमस्ते SOS", want: (r) => r.text === "... --- ..." && /न म स्ते/.test(r.note) },
  ],
  "braille-translator": [
    { in: "abc", want: "⠁⠃⠉" },
    { in: "Hi 42", want: "⠠⠓⠊ ⠼⠙⠃" },
    { in: "⠠⠓⠊ ⠼⠙⠃", want: "Hi 42" },
    { in: "UN", want: "⠠⠠⠥⠝" },
  ],
  "spelling-alphabet": [
    { in: "Ab9", want: "Alfa Bravo Nine" },
    { in: "tango echo alpha", want: "TEA" },
    { in: "Öl", with: { set: "din" }, want: "Umlaut Offenbach Leipzig" },
  ],
  "caesar-cipher": [
    { in: "Hello, xyz!", want: "Khoor, abc!" },
    { in: "Khoor, abc!", with: { way: "from" }, want: "Hello, xyz!" },
    { in: "Wkh txlfn eurzq ira mxpsv ryhu wkh odcb grj", with: { way: "find" }, want: "The quick brown fox jumps over the lazy dog" },
    { in: "9", with: { digits: true }, want: "9" },
    { in: "a9", with: { digits: true }, want: "d2" },
  ],
  rot13: [{ in: "Hello", want: "Uryyb" }, { in: "Uryyb", want: "Hello" }],
  "letter-numbers": [
    { in: "Abz", want: (r) => r.text === "1-2-26" && of(r.stats, "Sum") === "29" },
    { in: "8-9 / 20", want: "HI T" },
    { in: "A", with: { from: "0" }, want: "0" },
    { in: "27", want: (r) => /No letter/.test(r.note) },
    { in: "!!", with: { way: "to" }, error: /letters from A to Z/ },
  ],
  "pig-latin": [
    { in: "Pig Latin is the best, string!", want: "Igpay Atinlay isway ethay estbay, ingstray!" },
    { in: "quiet rhythm", want: "ietquay ythmrhay" },
  ],
  // ── Numbers in words ──
  "numbers-to-words": [
    { with: { n: "1234.56" }, want: (r) => r.big.value === "One thousand two hundred thirty-four point five six" && of(r.rows, "On a cheque") === "Rupees one thousand two hundred thirty-four and fifty-six paise only" },
    { with: { n: "1001", and: true, big: false }, want: "one thousand and one" },
    { with: { n: "12345678", indian: true }, want: "One crore twenty-three lakh forty-five thousand six hundred seventy-eight" },
    { with: { n: "1.234,50" }, want: "One thousand two hundred thirty-four point five zero" },
    { with: { n: "-0" }, want: "Zero" },
    { with: { n: "1999" }, want: (r) => of(r.rows, "As a year") === "Nineteen ninety-nine" && of(r.rows, "In a row") === "One thousand nine hundred ninety-ninth" },
    { with: { n: "99.999" }, want: (r) => of(r.rows, "On a cheque") === "Rupees one hundred only" && /rounded/.test(r.note) },
    { with: { n: "₹12,34,567.01" }, want: (r) => of(r.rows, "On a cheque") === "Rupees twelve lakh thirty-four thousand five hundred sixty-seven and one paisa only" },
    { with: { n: "1201.5", cur: "GBP" }, want: (r) => of(r.rows, "On a cheque") === "One thousand two hundred and one pounds and fifty pence only" },
    { with: { n: "1", cur: "USD" }, want: (r) => of(r.rows, "On a cheque") === "One and 00/100 dollars" },
    { with: { n: "1.234.567" }, want: "One million two hundred thirty-four thousand five hundred sixty-seven" }, { with: { n: "१२३" }, want: "One hundred twenty-three" },
    { with: { n: "1.234" }, want: (r) => /without the dot/.test(r.note) },
    { with: { n: "twelve" }, error: /digits/ },
  ],
  "roman-numerals": [
    { with: { n: "1994" }, want: "MCMXCIV" }, { with: { n: "mmxxvi" }, want: "2,026" }, { with: { n: "3999" }, want: "MMMCMXCIX" },
    { with: { n: "4000" }, want: "I\u0305V\u0305" },
    { with: { n: "IIII" }, want: (r) => r.big.value === "4" && /IV/.test(r.note) },
    { with: { n: "0" }, error: /zero/ }, { with: { n: "ABC" }, error: /A does not fit/ },
    { with: { n: "30/12/2026" }, want: "XXX · XII · MMXXVI" }, { with: { n: "2026-12-30" }, want: "XXX · XII · MMXXVI" }, { with: { n: "31.31.2026" }, error: /no date/ },
    { with: { n: "IIX" }, error: /two ways/ }, { with: { n: "MCMXCIX" }, want: "1,999" },
  ],
  // ── Word games and chance ──
  "palindrome-check": [
    { in: "Never odd or even", want: "Yes" }, { in: "Été", want: "Yes" },
    { in: "bananas", want: (r) => r.big.value === "No" && of(r.rows, "Longest piece that does") === "anana" },
    { in: "...", error: /at least one letter/ },
  ],
  "anagram-check": [
    { in: "Listen", second: "Silent", want: (r) => r.big.value === "Yes" && r.rows[0][1] === "720" },
    { in: "apple", second: "pale", want: (r) => r.big.value === "No" && /first: P/.test(r.big.note) },
  ],
  "name-wheel": [
    { do: async (page) => { await textIn(page, "Names, one on each line", "Ada\nBo"); await page.getByText("Each name only once").click(); await page.getByRole("button", { name: "Turn the wheel" }).click(); const won = await page.locator(".tx-won b").innerText(); assert(["Ada", "Bo"].includes(won)); await page.getByText("1", { exact: true }).waitFor(); assert.equal(await page.locator(".tx-log li").count(), 1) } },
    { do: async (page) => { await textIn(page, "Names, one on each line", "Ada\nBo\nCy\nDee\nEva\nFinn\nGus"); await page.getByText("Each name only once").click(); const go = page.getByRole("button", { name: "Turn the wheel" }), won = []; for (let i = 1; i < 7; i++) { await go.click(); await page.waitForFunction((n) => document.querySelectorAll(".tx-log li").length === n, i); won.push(await page.locator(".tx-won b").innerText()); } assert.equal(new Set(won).size, 6, `twice in ${won}`); assert(await go.isDisabled()); await page.getByText("1 name on the wheel, 6 already drawn").waitFor(); await page.getByRole("button", { name: "Put everybody back" }).click(); await page.getByText("7 names on the wheel").waitFor() } },
    { do: async (page) => { await textIn(page, "Names, one on each line", "Ada"); assert(await page.getByRole("button", { name: "Turn the wheel" }).isDisabled()); await page.getByText("Write at least two names").waitFor() } },
  ],
  "make-teams": [
    { with: { names: "a\nb\nc\nd\ne", n: "2" }, want: (r) => r.teams.map((t) => t.length).join() === "3,2" && sorted(r.teams.flat()) === "a,b,c,d,e" },
    { with: { names: "a\nb\nc\nd", n: "2", apart: "a, b\nc, d" }, want: (r) => r.teams.every((t) => !(t.includes("a") && t.includes("b")) && !(t.includes("c") && t.includes("d"))) },
    { with: { names: "a\nb\nc", n: "2", apart: "a, b, c" }, error: /wishes/ },
    { with: { names: "a\nb", n: "3" }, error: /cannot fill/ },
    { with: { names: "a\nb", n: "2", apart: "a, x" }, error: /x is not among/ },
  ],
  "secret-santa": [
    { with: { names: "a\nb\nc\nd", apart: "a, b" }, want: (r) => sorted(r.pairs.map((p) => p[1])) === "a,b,c,d" && r.pairs.every(([x, y]) => x !== y && !["ab", "ba"].includes(x + y)) },
    { with: { names: "a\nb\nc", apart: "a, b" }, error: /apart/ },
    { with: { names: "a\nb" }, error: /three/ },
    { with: { names: "Ann\nann\nBo" }, error: /twice/ },
  ],
};
