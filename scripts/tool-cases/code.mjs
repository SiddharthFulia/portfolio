// Known answers for the developer shelf. Where they come from is said next to them.
const B = "\\";
const has = (...parts) => (r) => parts.every((p) => (p instanceof RegExp ? p.test(r.text) : r.text.includes(p)));

/** The findings shown with an answer: [state, title, sentence]. */
const found = (r) => { const p = (r.lead ?? r.node).props.children.props; return p.findings ?? p.list; };
const finds = (state, text) => (r) => found(r).some(([s, title, more]) => s === state && text.test(`${title} ${more ?? ""}`));

// Clicks and reads, for the pages of their own kind
const press = (page, name) => page.getByRole("button", { name, exact: true }).first().click();

export default {
  // ── Encode and decode ────────────────────────────────────────
  "base64": [
    { in: "foobar", want: "Zm9vYmFy" }, // RFC 4648, 10
    { in: "f", want: "Zg==" },
    { in: "✓ à la mode", want: "4pyTIMOgIGxhIG1vZGU=" }, // MDN, Base64 of Unicode
    { in: "Zm9v\nYmFy", with: { way: "decode" }, want: "foobar" },
    { in: "4pyTIMOgIGxhIG1vZGU", with: { way: "decode" }, want: "✓ à la mode" },
    { in: "data:text/plain;base64,SGk=", with: { way: "decode" }, want: "Hi" },
    { in: "subjects?_d=1&x=>>>", with: { safe: true }, want: "c3ViamVjdHM_X2Q9MSZ4PT4-Pg" },
    { in: "a".repeat(60), with: { wrap: true }, want: (r) => r.text.split("\n").map((l) => l.length).join() === "76,4" },
    { in: "iVBORw0KGgo=", with: { way: "decode" }, want: (r) => r.text === "89 50 4e 47 0d 0a 1a 0a" && /PNG/.test(r.note) },
    { in: "abc$", with: { way: "decode" }, error: /\$.*number 4/ },
    { in: "abcde", with: { way: "decode" }, error: /cut off/ },
  ],
  "base32": [ // RFC 4648, 10
    { in: "f", want: "MY======" }, { in: "foob", want: "MZXW6YQ=" }, { in: "foobar", want: "MZXW6YTBOI======" },
    { in: "foobar", with: { kind: "hex" }, want: "CPNMUOJ1E8======" },
    { in: "mzxw6ytboi", with: { way: "decode" }, want: "foobar" },
    { in: "foobar", with: { kind: "crock" }, want: "CSQPYRK1E8" },
    { in: "csqp-yrkie8", with: { kind: "crock", way: "decode" }, want: "foobar" },
    { in: "MZXW1", with: { way: "decode" }, error: /1.*alphabet/ },
  ],
  "base58": [ // draft-msporny-base58, 5
    { in: "Hello World!", want: "2NEpo7TZRRrLZSi2U" },
    { in: "The quick brown fox jumps over the lazy dog.", want: "USm3fpXnKG5EUBx2ndxBDMPVciP5hGey2Jh4NDv6gmeo1LkMeiKrLJUUBk6Z" },
    { in: "0000287fb4cd", with: { as: "hex" }, want: "11233QC4" },
    { in: "11233QC4", with: { as: "hex", way: "decode" }, want: "0000287fb4cd" },
    { in: "2NEpo7TZRRrLZSi2U", with: { way: "decode" }, want: "Hello World!" },
    { in: "O0", with: { way: "decode" }, error: /look alike/ },
  ],
  "hex-encode": [
    { in: "Hi ✓", want: "48 69 20 e2 9c 93" },
    { in: "Hi", with: { base: "bin" }, want: "01001000 01101001" },
    { in: "Hi", with: { base: "oct" }, want: "110 151" },
    { in: "Hi", with: { between: "slash" }, want: "\\x48\\x69" },
    { in: "0x48, 0x69 e29c93", with: { way: "decode" }, want: "Hi✓" },
    { in: "0100100001101001", with: { way: "decode", base: "bin" }, want: "Hi" },
    { in: "72 105", with: { way: "decode", base: "dec" }, want: "Hi" },
    { in: "4g", with: { way: "decode" }, error: /“g”/ },
    { in: "72 300", with: { way: "decode", base: "dec" }, error: /larger than a byte/ },
  ],
  "url-encode": [
    { in: "coffee & cake / Zürich", want: "coffee%20%26%20cake%20%2F%20Z%C3%BCrich" },
    { in: "it's (50%)*!", want: "it%27s%20%2850%25%29%2A%21" }, // RFC 3986, 2.2: these are reserved
    { in: "a b*c", with: { what: "form" }, want: "a+b*c" }, // the form format of the URL standard
    { in: "https://a.b/ü?q=1 2&x=%20", with: { what: "all" }, want: "https://a.b/%C3%BC?q=1%202&x=%20" },
    { in: "%E2%82%AC+1", with: { way: "decode" }, want: "€+1" },
    { in: "%E2%82%AC+1", with: { way: "decode", plus: true }, want: "€ 1" },
    { in: "caf%E9", with: { way: "decode" }, want: (r) => r.text === "café" && /1252/.test(r.note) },
    { in: "100% sure", with: { way: "decode" }, error: /character 4/ },
  ],
  "html-entities": [
    { in: '<a href="x">Fish & \'chips\'</a>', want: "&lt;a href=&quot;x&quot;&gt;Fish &amp; &#39;chips&#39;&lt;/a&gt;" },
    { in: "café 5 € ☃", with: { scope: "names" }, want: "caf&eacute; 5 &euro; ☃" },
    { in: "é😀", with: { scope: "numbers" }, want: "&#233;&#128512;" },
    { in: "&lt;b&gt; &eacute; &#x20ac; &#8364; &#128; &nope;", with: { way: "decode" }, want: (r) => r.text === "<b> é € € € &nope;" && /&nope;/.test(r.note) },
    { in: "&#0;&#xD800;", with: { way: "decode" }, want: "\ufffd\ufffd" },
  ],
  "unicode-escape": [
    { in: "a☕🚀", want: `a${B}u2615${B}ud83d${B}ude80` },
    { in: "☕🚀", with: { style: "es6" }, want: `${B}u{2615}${B}u{1f680}` },
    { in: "☕🚀", with: { style: "python" }, want: `${B}u2615${B}U0001f680` },
    { in: "☕", with: { style: "html" }, want: "&#x2615;" },
    { in: "A☕", with: { style: "code", all: true }, want: "U+0041 U+2615" },
    { in: `${B}u2615 ${B}ud83d${B}ude80 ${B}u{1f680} ${B}U0001f680 &#x2615; U+2615`, with: { way: "decode" }, want: "☕ 🚀 🚀 🚀 ☕ ☕" },
  ],
  "quoted-printable": [
    { in: "Grüße = 1", want: "Gr=C3=BC=C3=9Fe =3D 1" },
    { in: "ends with a space ", want: "ends with a space=20" },
    { in: "x".repeat(100), want: (r) => r.text === `${"x".repeat(75)}=\n${"x".repeat(25)}` }, // RFC 2045, 6.7 (5): 76 with the sign
    { in: "If you believe that truth=3Dbeauty, then surely =\nmathematics is", with: { way: "decode" }, want: "If you believe that truth=beauty, then surely mathematics is" },
    { in: "caf=E9", with: { way: "decode" }, want: (r) => r.text === "café" && /1252/.test(r.note) },
    { in: "=?ISO-8859-1?Q?Patrik_F=E4ltstr=F6m?=", with: { way: "decode" }, want: "Patrik Fältström" }, // RFC 2047, 8
    { in: "=?ISO-8859-1?B?SWYgeW91IGNhbiByZWFkIHRoaXMgeW8=?=\n =?ISO-8859-2?B?dSB1bmRlcnN0YW5kIHRoZSBleGFtcGxlLg==?=", with: { way: "decode" }, want: "If you can read this you understand the example." },
  ],
  "punycode": [
    { in: "münchen.de", want: "xn--mnchen-3ya.de" },
    { in: "例え.テスト", want: "xn--r8jz45g.xn--zckzah" }, // IANA test domain
    { in: "ليهمابتكلموشعربي؟", want: "xn--egbpdaj6bu4bxfgehfvwxn" }, // RFC 3492, 7.1 (A)
    { in: "Pročprostěnemluvíčesky", want: "xn--proprostnemluvesky-uyb24dma41a" }, // (D)
    { in: "3年B組金八先生", want: "xn--3b-ww4c5e180e575a65lsy2b" }, // (L), with a small b
    { in: "https://xn--bcher-kva.example/a", want: "https://bücher.example/a" },
    { in: "pаypal.com", want: (r) => /Cyrillic/.test(r.note) },
    { in: "xn--a!b", error: /character missing/ },
  ],
  "string-escape": [
    { in: 'a "b"\n\\', want: '"a \\"b\\"\\n\\\\"' },
    { in: "it's\u2028\u0001", with: { to: "js", mark: "'" }, want: "'it\\'s\\u2028\\x01'" },
    { in: "costs $5", with: { to: "php" }, want: '"costs \\$5"' },
    { in: "\u00011", with: { to: "c" }, want: '"\\0011"' }, // \x011 would be one character
    { in: "It's", with: { to: "sql" }, want: "'It''s'" },
    { in: "It's", with: { to: "sh" }, want: "'It'\\''s'" },
    { in: "It’s", with: { to: "ps" }, want: "'It’’s'" }, // about_Quoting_Rules
    { in: "a.b (c)", with: { to: "regex" }, want: "a\\.b \\(c\\)" },
    { in: "a\0b", with: { to: "sh" }, error: /zero byte/ },
    { in: 'x\n"y"\t\\ #{z}', with: { to: "js" }, want: (r) => new Function(`return ${r.text}`)() === 'x\n"y"\t\\ #{z}' },
  ],
  "string-unescape": [
    { in: '"a\\n\\"b\\" \\u00e9 \\ud83d\\ude80"', want: 'a\n"b" é 🚀' },
    { in: "\\x41\\101\\u{1F680}\\U0001f680\\0", want: "AA🚀🚀\0" },
    { in: "'It''s'", with: { how: "double" }, want: "It's" },
    { in: "'It'\\''s'\" \\$5\"", with: { how: "shell" }, want: "It's $5" },
    { in: "C:\\new\\q", want: (r) => r.text === "C:\newq" && /\\q/.test(r.note) },
    { in: "end\\", error: /single backslash/ },
  ],
  "character-inspector": [
    { in: "é", want: (r) => r.code[0] === "U+00E9 latin small letter e with acute" && r.stats[3][1] === "2" },
    { in: "👩‍🚀", want: (r) => r.stats.map((s) => s[1]).join() === "1,3,5,11,1" }, // one picture of three code points
    { in: "a\u200bb", want: (r) => r.code[1] === "U+200B zero width space" && /1 character/.test(r.note) },
    { in: "漢", want: (r) => /CJK Unified Ideographs/.test(r.code[0]) },
  ],
  "special-characters": [{ do: async (page, { assert }) => {
    await page.getByLabel("Search by name").fill("half fraction");
    await press(page, "vulgar fraction one half");
    const rows = await page.locator(".tl-rows").innerText();
    for (const part of ["U+00BD", "&frac12;", "\\00BD", "C2 BD"]) assert.ok(rows.includes(part), `${part} is missing in ${rows}`);
    await press(page, "Copy it");
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "½");
    await page.getByLabel("Search by name").fill("nothing like it");
    assert.match(await page.locator(".tl-nothing").innerText(), /English word/);
  } }],
  "ascii-table": [{ do: async (page, { assert }) => {
    await page.getByLabel("Search").fill("0x1b");
    await page.locator(".cd-cell").click();
    const rows = await page.locator(".tl-rows").innerText();
    for (const part of ["27", "1B", "033", "0011011", "Ctrl+["]) assert.ok(rows.includes(part), `${part} is missing`);
    await page.getByLabel("Search").fill("é");
    assert.match(await page.locator(".tl-nothing").innerText(), /128/);
  } }],
  // ── Tokens and signatures ────────────────────────────────────
  "jwt-reader": [ // RFC 7515, A.1 and A.3
    { in: "Bearer eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", with: { as: "b64", key: "AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow" },
      want: (r) => JSON.parse(r.text).payload.iss === "joe" && r.rows.some((x) => x[1] === "Tue, 22 Mar 2011, 18:43:00 UTC") && found(r)[0][0] === "ok" && /ended/.test(found(r)[1][1]) },
    { in: "eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", with: { key: "wrong" }, want: (r) => found(r)[0][0] === "bad" },
    { in: "eyJhbGciOiJFUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.DtEhU3ljbEg8L38VWAfUAqOyKAM6-Xx-F4GawxaepmXFCgfTjDxw5djxLa8ISlSApmWQxfKTUJqPP3-Kg6NU1Q", with: { key: '{"kty":"EC","crv":"P-256","x":"f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU","y":"x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0"}' }, want: (r) => found(r)[0][0] === "ok" },
    { in: "eyJhbGciOiJub25lIn0.eyJpc3MiOiJqb2UifQ.", want: (r) => /not signed/.test(found(r)[0][1]) },
    { in: "only.two", error: /three parts/ },
    { in: "abcd.abcd.abcd", error: /JSON/ },
  ],
  "jwt-maker": [
    { with: { payload: '{"sub":"1234567890","name":"John Doe","iat":1516239022}', secret: "your-256-bit-secret", ends: "0", iat: false }, want: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" }, // the best known token there is
    { with: { ends: "3600" }, want: (r) => { const p = JSON.parse(atob(r.text.split(".")[1])); return p.exp - p.iat === 3600; } },
    { with: { payload: "{sub: 1}" }, error: /JSON/ },
    { with: { secret: "" }, error: /secret/ },
  ],
  "webhook-signature": [
    { want: "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17" }, // docs.github.com, validating webhook deliveries
    { with: { from: "slack", secret: "8f742231b10e8888abcd99yyyzzz85a5", time: "1531420618", got: "", body: "token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c" }, want: "v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503" }, // docs.slack.dev, verifying requests
    { with: { from: "hex", secret: "key", body: "The quick brown fox jumps over the lazy dog", hash: "SHA-1", got: "" }, want: "de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9" },
    { with: { got: "sha256=00" }, want: (r) => found(r)[0][0] === "bad" },
    { with: { from: "stripe" }, error: /Stripe-Signature/ },
    { with: { from: "slack", time: "" }, error: /timestamp/ },
  ],
  "basic-auth": [ // RFC 7617, 2 and 2.1
    { want: "Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==" },
    { with: { user: "test", word: "123£" }, want: "Authorization: Basic dGVzdDoxMjPCow==" },
    { with: { user: "a:b" }, error: /colon/ },
  ],
  "snippet-maker": [
    { want: (r) => { const s = JSON.parse(r.text)["Log a value"]; return s.prefix === "clg" && s.body.join("|") === "console.log('$1', ${1:value});|$0"; } },
    { with: { body: "echo $HOME", holes: false }, want: (r) => JSON.parse(r.text)["Log a value"].body[0] === "echo \\$HOME" },
    { with: { to: "idea" }, want: has("$V1$", "$END$", "defaultValue=\"&quot;value&quot;\"") },
    { with: { to: "sublime", scope: "js" }, want: has("<tabTrigger>clg</tabTrigger>", "<scope>source.js</scope>") },
    { with: { prefix: "two words" }, error: /one word/ },
  ],
  "bookmarklet-maker": [
    { in: "alert('100% ü') // hi", want: (r) => /^javascript:\S+$/.test(r.text) && !r.text.includes("'") && decodeURIComponent(r.text.slice(11)) === "(() => {\nalert('100% ü') // hi\n})();" },
    { in: "import x from 'y'", error: /import/ },
  ],
  // ── Format, shrink, convert ──
  "format-html": [ // ../test-tools-browser.mjs compares how a page looks before and after
    { in: "<ul><li>a<li><b>b</b> c</ul>", want: "<ul>\n  <li>a\n  <li><b>b</b> c\n</ul>\n" },
    { in: "<div><p>one</p> two <pre> x\n  y</pre></div>", want: "<div>\n  <p>one</p>\n  two\n  <pre> x\n  y</pre>\n</div>\n" },
    { in: "<p>a<b>b</b>c</p>", with: { indent: "tab" }, want: "<p>a<b>b</b>c</p>\n" }, // no space where there was none
    { in: "<div><b>x</div>", want: (r) => /<b> in line 1 is not closed/.test(r.note) },
    { in: '<a href="x>y</a>', error: /quote after href=.*never ends/ },
  ],
  "minify-html": [
    { in: "<div>\n  <p>a  <b>b</b>\n c</p>\n  <!-- x -->\n  <p> d </p>\n</div>", want: "<div><p>a <b>b</b> c</p><p>d</p></div>" },
    { in: "a <!-- x --> b<!--[if IE]>y<![endif]-->", want: "a b<!--[if IE]>y<![endif]-->" },
    { in: "<pre>\n a\n</pre> <textarea> b </textarea>", want: "<pre>\n a\n</pre><textarea> b </textarea>" },
    { in: "<style>\na { b: c; }\n</style>", want: "<style>a{b:c}</style>" },
    { in: "<style>\na { b: c; }\n</style>", with: { css: false }, want: "<style>\na { b: c; }\n</style>" },
    { in: "<script>let a = 1", error: /never closed/ },
  ],
  "format-css": [
    { in: "a,b>c{color:red;background:url(x;y.png)}", want: "a,\nb > c {\n  color: red;\n  background: url(x;y.png);\n}\n" },
    { in: ".a{&:hover{b:c}--x:{d:e}}", want: ".a {\n  &:hover {\n    b: c;\n  }\n  --x: {d:e};\n}\n" },
    { in: 'a::before{content:"}, { ;"}', want: 'a::before {\n  content: "}, { ;";\n}\n' },
    { in: "a{b:c}}", error: /one } too many in line 1/ },
    { in: "a{\nb:c", error: /{ in line 1 is never closed/ },
  ],
  "minify-css": [
    { in: "/* x */\na , b > c {\n  margin : 0 auto ;\n  width: calc( 1px + 2px ) !important;\n}\n", want: "a,b>c{margin:0 auto;width:calc(1px + 2px)!important}" },
    { in: "a :hover { b: 'x  y' , c }", want: "a :hover{b:'x  y',c}" }, // the space before :hover has a meaning
    { in: "@media screen and (min-width: 640px) { a { b: c } }", want: "@media screen and (min-width:640px){a{b:c}}" },
    { in: "/*! (c) me */ a{--x: ;b:1px/**/2px}", want: "/*! (c) me */a{--x: ;b:1px 2px}" },
    { in: "/*! (c) me */ a{b:c}", with: { stay: false }, want: "a{b:c}" },
    { in: "a{b:'c}", error: /never ends/ },
  ],
  "format-xml": [
    { in: "<a><b x='1'>t</b><c/></a>", want: "<a>\n  <b x='1'>t</b>\n  <c/>\n</a>\n" },
    { in: "<a>\n  <b> t </b>\n</a>", with: { how: "small" }, want: "<a><b> t </b></a>" },
    { in: "<a>one <b>two</b> three</a>", want: "<a>one <b>two</b> three</a>\n" },
    { in: "<a><b></a>", error: /<\/a> comes while <b> of line 1 is still open/ },
    { in: "<a>\n5 & 6</a>", error: /Line 2.*&amp;/ },
    { in: "<a/><b/>", error: /second root/ },
    { in: '<a x="1" x="2"/>', error: /twice/ },
    { in: "<a x=1/>", error: /quotes/ },
  ],
  "format-sql": [
    { in: "select a,b from t where x=1 and y between 2 and 3", want: "SELECT a, b\nFROM t\nWHERE x = 1\n  AND y BETWEEN 2 AND 3\n" },
    { in: "SELECT 'from  where' FROM T", with: { caps: "lower" }, want: "select 'from  where'\nfrom T\n" },
    { in: "select 1; -- done\nselect 2", with: { caps: "keep" }, want: (r) => r.stats[0][1] === "2" && r.text.includes("-- done") },
    { in: "select * from a left join b on a.x=b.x", want: "SELECT *\nFROM a\nLEFT JOIN b ON a.x = b.x\n" },
    { in: "select (1", error: /never closed/ },
    { in: "select 'x", error: /never ends/ },
  ],
  "html-to-jsx": [
    { in: '<label class="a" for="b">x</label>', want: '<label className="a" htmlFor="b">x</label>\n' },
    { in: '<p style="font-size:2em;--x:1">a<br>{b}</p>', want: '<p style={{ fontSize: "2em", "--x": "1" }}>a<br />&#123;b&#125;</p>\n' },
    { in: "<p>a</p><p>b</p>", want: "<>\n  <p>a</p>\n  <p>b</p>\n</>\n" },
    { in: '<input value="a" checked><!-- c -->', want: '<>\n  <input defaultValue="a" defaultChecked />{/* c */}\n</>\n' },
    { in: '<b onclick="x()">a</b>', want: (r) => /onClick=/.test(r.note) && !/onclick/i.test(r.text) },
    { in: "<b>a</b>", with: { component: true, name: "my card" }, error: /capital letter/ },
  ],
  "svg-to-jsx": [
    { in: '<svg width="10" height="5"><path stroke-width="2" fill="#fff" d="M0 0"/></svg>', want: 'export default function TeaIcon(props) {\n  return (\n    <svg viewBox="0 0 10 5" width="1em" height="1em" {...props}>\n      <path strokeWidth="2" fill="currentColor" d="M0 0" />\n    </svg>\n  );\n}\n' },
    { in: '<svg viewBox="0 0 9 9"><g fill="none" stroke="red"/></svg>', with: { colors: false, size: "keep", name: "X" }, want: has('stroke="red"', "function X(props)", '<svg viewBox="0 0 9 9" {...props}>') },
    { in: "<p>no</p>", error: /no <svg>/ },
  ],
};
