// Known answers for the developer shelf. Where they come from is said next to them.
import { createHash } from "node:crypto";

const B = "\\";
const MEGA = (s, n = 1e6) => s.repeat(Math.ceil(n / s.length)); // a big file: an answer that takes more than two seconds fails
const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"; // secret: your-256-bit-secret
const ROWS = `<table>${MEGA('<tr class="r"><td><a href="/t">Tea &amp; cake</a></td><td> <em>x</em> y <b>z</b></td></tr>\n')}</table>`;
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
    { in: "a b*c~", with: { what: "form" }, want: "a+b*c%7E" }, // the form format of the URL standard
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
    { in: "&lang;&rang; &copy 2024 ?a=1&region=2&lt &AMP;", with: { way: "decode" }, want: "⟨⟩ © 2024 ?a=1&region=2< &" }, // html.entities.html5 of Python
  ],
  "unicode-escape": [
    { in: "a☕🚀", want: `a${B}u2615${B}ud83d${B}ude80` },
    { in: "☕🚀", with: { style: "es6" }, want: `${B}u{2615}${B}u{1f680}` },
    { in: "☕🚀", with: { style: "python" }, want: `${B}u2615${B}U0001f680` },
    { in: "☕", with: { style: "html" }, want: "&#x2615;" },
    { in: "A☕", with: { style: "code", all: true }, want: "U+0041 U+2615" },
    { in: "é a", with: { style: "css" }, want: `${B}0000e9  a` }, // CSS eats one space after an escape
    { in: "é \n", want: `${B}u00e9 \n` },
    { in: "&amp; &#x41;", with: { way: "decode" }, want: "&amp; A" },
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
    { in: "аррӏе.com", want: (r) => r.text === "xn--80ak6aa92e.com" && /looks like “apple”/.test(r.note) },
    // all of the first 65,536 characters give the name that new URL() gives
    { in: "ＥＸＡＭＰＬＥ.com\nﬁsh.com\na\u00adb.com\n㍿.jp\nI❤️.ws\nΒΌΛΟΣ.com", want: "example.com\nfish.com\nab.com\nxn--6oqv20b1zgzxr.jp\nxn--i-7iq.ws\nxn--nxasmq6b.com" },
    { in: "xn--a!b", error: /character missing/ }, { in: "xn--", error: /character missing/ }, { in: "xn--a", error: /can't be seen/ },
  ],
  "string-escape": [
    { in: 'a "b"\n\\', want: '"a \\"b\\"\\n\\\\"' },
    { in: "it's\u2028\u0001", with: { to: "js", mark: "'" }, want: "'it\\'s\\u2028\\x01'" },
    { in: "costs $5", with: { to: "php" }, want: '"costs \\$5"' },
    { in: "\u00011", with: { to: "c" }, want: '"\\0011"' }, // \x011 would be one character
    { in: "It's", with: { to: "sql" }, want: "'It''s'" },
    { in: "It's", with: { to: "sh" }, want: "'It'\\''s'" },
    { in: "It’s", with: { to: "ps" }, want: "'It’’s'" }, // about_Quoting_Rules
    { in: "a.b (c)-d", with: { to: "regex" }, want: "a\\.b \\(c\\)-d" }, // \- is a mistake with the flag u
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
    // on a phone the panel of the picked sign waits for the first press, it covered the fields
    const size = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".cd-picked").waitFor({ state: "hidden" });
    await press(page, "leftwards arrow");
    await page.locator(".cd-picked").waitFor({ state: "visible" });
    await page.setViewportSize(size);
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
    // 105 tokens in 13 algorithms, signed by node with keys in every form, gave the right answer
    { in: `Cookie: a=b; s=${TOKEN}; c=d`, with: { key: "your-256-bit-secret\n" }, want: finds("ok", /signature is right.*line end around/) },
    { in: TOKEN, with: { key: '{"keys":[{"kid":"a"},{"kid":"b"}]}' }, want: finds("warn", /2 keys and the token does not say/) },
    { in: TOKEN, with: { key: "-----BEGIN PRIVATE KEY-----" }, want: finds("bad", /private key/) },
    { in: `eyJhbGciOiJIUzI1NiJ9.${btoa('{"id":12345678901234567890,"exp":1900000000000}').replace(/=+$/, "")}.xx`, want: (r) => r.text.includes("12345678901234567890") && finds("warn", /far too late.*milliseconds/)(r) },
    { in: `eyJhbGciOiJIUzI1NiJ9.${btoa('{"exp":"1900000000"}').replace(/=+$/, "")}.xx`, want: finds("warn", /can't be read.*the text “1900000000”/) },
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
    // openssl dgst -sha256 -hmac "key"; a text field can't hold CR LF, so the page tries that itself
    { with: { from: "hex", secret: "key", body: "a\nb", got: "d1d6972138aebdd495dc168e0f801b5aaa29d8252364a095905f540b4b839d3b" }, want: finds("warn", /one change.*CR LF/) },
    { with: { from: "hex", secret: "key ", body: "The quick brown fox jumps over the lazy dog", hash: "SHA-1", got: "de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9" }, want: finds("warn", /one change.*secret has no space/) },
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
    { with: { to: "idea", body: "\tif [ -d \\$HOME ]; then $1 $PATH", holes: true }, want: has("&#9;if [ -d $$HOME ]; then $V1$ $$PATH") },
    { with: { to: "sublime", body: "a\u0001b" }, error: /control character/ },
    { with: { to: "sublime", scope: "js" }, want: has("<tabTrigger>clg</tabTrigger>", "<scope>source.js</scope>") },
    { with: { prefix: "two words" }, error: /one word/ },
  ],
  "bookmarklet-maker": [
    { in: "alert('100% ü') // hi", want: (r) => /^javascript:\S+$/.test(r.text) && !r.text.includes("'") && decodeURIComponent(r.text.slice(11)) === "void (() => {\nalert('100% ü') // hi\n})();" },
    { in: "javascript:alert(%22a%20b%22)", with: { wrap: false }, want: (r) => decodeURIComponent(r.text.slice(11)) === "alert(\"a b\")\n;void 0;" }, // a finished one is not packed twice
    { in: "await fetch('/x')", want: (r) => /void%20\(async%20\(\)/.test(r.text) },
    { in: "import x from 'y'", error: /import/ },
  ],
  // ── Format, shrink, convert ──
  "format-html": [ // ../test-tools-browser.mjs compares how a page looks before and after
    { in: "<ul><li>a<li><b>b</b> c</ul>", want: "<ul>\n  <li>a\n  <li><b>b</b> c\n</ul>\n" },
    { in: "<div><p>one</p> two <pre> x\n  y</pre></div>", want: "<div>\n  <p>one</p>\n  two\n  <pre> x\n  y</pre>\n</div>\n" },
    { in: "<p>a<b>b</b>c</p>", with: { indent: "tab" }, want: "<p>a<b>b</b>c</p>\n" }, // no space where there was none
    { in: "<div><b>x</div>", want: (r) => /<b> in line 1 is not closed/.test(r.note) },
    { in: '<a href="x>y</a>', error: /quote after href=.*never ends/ },
    { in: "<p>a <video><source src=x></video> b</p>", want: "<p>a <video><source src=x></video> b</p>\n" }, // the space beside a video is seen
    { in: "a<noscript>b</noscript>c", want: "a<noscript>b</noscript>c\n" },
    { in: "<p>漢字\n漢字 漢字</p>", want: "<p>\n  漢字\n  漢字 漢字\n</p>\n" }, // between these a line end is no space in Firefox
    { in: "<p>x<wbr>\ny<wbr> z</p>", want: "<p>\n  x<wbr>\n  y<wbr> z\n</p>\n" },
    { in: "a <div hidden>x</div> b", want: "a\n<div hidden>x</div>\nb\n" }, // it is not there, the space around it is
    { in: "<form><form></form>", want: (r) => /inside another form/.test(r.note) },
    { in: ROWS, want: (r) => r.text.endsWith("</table>\n") }, { in: `<p>${MEGA("word <b>x</b> ")}</p>`, want: (r) => r.text.length > 1e6 }, { in: MEGA("<"), want: (r) => r.text.length > 1e6 },
  ],
  "minify-html": [
    { in: "<div>\n  <p>a  <b>b</b>\n c</p>\n  <!-- x -->\n  <p> d </p>\n</div>", want: "<div><p>a <b>b</b> c</p><p>d</p></div>" },
    { in: "a <!-- x --> b<!--[if IE]>y<![endif]-->", want: "a b<!--[if IE]>y<![endif]-->" },
    { in: "<pre>\n a\n</pre> <textarea> b </textarea>", want: "<pre>\n a\n</pre><textarea> b </textarea>" },
    { in: "<style>\na { b: c; }\n</style>", want: "<style>a{b:c}</style>" },
    { in: "<style>\na { b: c; }\n</style>", with: { css: false }, want: "<style>\na { b: c; }\n</style>" },
    { in: "<script>let a = 1", error: /never closed/ },
    { in: "<p>a <span hidden>x</span> b</p> <dialog open>c</dialog> <p>d</p>", want: "<p>a <span hidden>x</span> b</p><dialog open>c</dialog><p>d</p>" },
    { in: ROWS, want: (r) => r.text.length < ROWS.length }, { in: MEGA("The quick <b>fox</b>, 12.5 %.\n"), want: (r) => r.text.length > 9e5 },
  ],
  "format-css": [
    { in: "a,b>c{color:red;background:url(x;y.png)}", want: "a,\nb > c {\n  color: red;\n  background: url(x;y.png);\n}\n" },
    { in: ".a{&:hover{b:c}--x:{d:e}}", want: ".a {\n  &:hover {\n    b: c;\n  }\n  --x: {d:e};\n}\n" },
    { in: 'a::before{content:"}, { ;"}', want: 'a::before {\n  content: "}, { ;";\n}\n' },
    { in: "a{b:c}}", error: /one } too many in line 1/ },
    { in: "a{\nb:c", error: /{ in line 1 is never closed/ },
    { in: ".\\31  li{a:b}", want: ".\\31  li {\n  a: b;\n}\n" }, // the first space ends the escape, the second one means inside
    { in: "a{b:c}\n// why\nd{e:f}", want: (r) => r.text.includes("\n// why\nd {") && /Line 2 has a comment with \/\//.test(r.note) },
    { in: ".a-#{$i}{b:#{$x}}", want: ".a-#{$i} {\n  b: #{$x};\n}\n" },
    { in: "<style>a{}</style>", error: /Paste only the CSS/ },
    { in: MEGA("a{", 2e5), error: /More than 200/ }, { in: MEGA(".a>b, .c { color : red }\n"), want: (r) => r.text.length > 1e6 },
  ],
  "minify-css": [
    { in: "/* x */\na , b > c {\n  margin : 0 auto ;\n  width: calc( 1px + 2px ) !important;\n}\n", want: "a,b>c{margin:0 auto;width:calc(1px + 2px)!important}" },
    { in: "a :hover { b: 'x  y' , c }", want: "a :hover{b:'x  y',c}" }, // the space before :hover has a meaning
    { in: "@media screen and (min-width: 640px) { a { b: c } }", want: "@media screen and (min-width:640px){a{b:c}}" },
    { in: "/*! (c) me */ a{--x: ;b:1px/**/2px}", want: "/*! (c) me */a{--x: ;b:1px 2px}" },
    { in: "/*! (c) me */ a{b:c}", with: { stay: false }, want: "a{b:c}" },
    { in: "a{b:'c}", error: /never ends/ },
    { in: ".\\31  li{a:b}", want: ".\\31  li{a:b}" },
    { in: "a{b:c;// x\nd:e}", want: "a{b:c;// x\nd:e}" },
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
    // Python's expat says the same to 3,000 files, a third of them broken
    { in: "<a>caf&eacute;</a>", error: /does not know &eacute;/ },
    { in: '<!DOCTYPE a [<!ENTITY tea "x">]><a>&tea;</a>', want: (r) => /&tea;/.test(r.text) },
    { in: "<a>1 ]]> 2</a>", error: /ends a CDATA/ },
    { in: '<?xml version="1.0" encoding="UTF-8?>\n<a/>', error: /first line is not right/ },
    { in: "<a><!-- x -- y --></a>", error: /can't have --/ },
    { in: "<a>\u0001</a>", error: /U\+0001/ },
    { in: "<s:a/>", want: (r) => /what s: stands for/.test(r.note) },
    { in: `<r>${MEGA('<a x="1"><b>t</b></a>')}</r>`, want: (r) => r.text.length > 1e6 },
  ],
  "format-sql": [
    { in: "select a,b from t where x=1 and y between 2 and 3", want: "SELECT a, b\nFROM t\nWHERE x = 1\n  AND y BETWEEN 2 AND 3\n" },
    { in: "SELECT 'from  where' FROM T", with: { caps: "lower" }, want: "select 'from  where'\nfrom T\n" },
    { in: "select 1; -- done\nselect 2", with: { caps: "keep" }, want: (r) => r.stats[0][1] === "2" && r.text.includes("-- done") },
    { in: "select * from a left join b on a.x=b.x", want: "SELECT *\nFROM a\nLEFT JOIN b ON a.x = b.x\n" },
    { in: "select (1", error: /never closed/ },
    // 12,000 random statements gave the same rows in SQLite before and after; these are what other databases know
    { in: "select a from #temp where x=-1 and y=:id and z=@id and w=?", want: "SELECT a\nFROM #temp\nWHERE x = -1\n  AND y = :id\n  AND z = @id\n  AND w = ?\n" },
    { in: "select 0x1F, r'a', [my-table].[a.b], b[1:2] from t", want: "SELECT\n  0x1F,\n  r'a',\n  [my-table].[a.b],\n  b[1:2]\nFROM t\n" },
    { in: "select 'C:\\' as a, 'b' as c", want: "SELECT 'C:\\' AS a, 'b' AS c\n" }, // the standard: a backslash is a letter
    { in: "select 'it\\'s' from t", want: "SELECT 'it\\'s'\nFROM t\n" }, // MySQL: it is not
    { in: "select 1\ngo\nselect 2", want: "SELECT 1\ngo\n\nSELECT 2\n" }, // go stands on a line of its own
    { in: "select {{ ref('x') }} from a where b is distinct from c", want: "SELECT {{ ref('x') }}\nFROM a\nWHERE b IS DISTINCT FROM c\n" },
    { in: "select first, key from t order by key nulls first", want: "SELECT first, key\nFROM t\nORDER BY key NULLS FIRST\n" }, // names keep their letters
    { in: "select 1+/* it's */2", want: "SELECT 1 + /* it's */ 2\n" },
    { in: "select 'a'\n'b'", want: "SELECT 'a'\n'b'\n" }, // one text in the standard, but only on two lines
    { in: MEGA("select a, b from t where x = 'it''s' and y in (1,2,3);\n"), want: (r) => r.text.length > 1e6 },
    { in: "select 'x", error: /never ends/ },
  ],
  "html-to-jsx": [ // 300 random pieces, compiled and rendered by React, looked like the HTML
    { in: '<input value="a  b">', want: '<input defaultValue="a  b" />\n' }, // spaces in quotes are text
    { in: "<b title data-x>a</b>", want: '<b title="" data-x="">a</b>\n' }, // not true
    { in: '<my-tag class="a" hidden>b</my-tag>', want: '<my-tag class="a" hidden="">b</my-tag>\n' }, // React leaves the names of own elements alone
    { in: "<pre>\n a</pre>", want: '<pre>{" a"}</pre>\n' }, { in: "a</b>b", want: "<>\n  ab\n</>\n" },
    { in: '<label class="a" for="b">x</label>', want: '<label className="a" htmlFor="b">x</label>\n' },
    { in: '<p style="font-size:2em;--x:1">a<br>{b}</p>', want: '<p style={{ fontSize: "2em", "--x": "1" }}>a<br />&#123;b&#125;</p>\n' },
    { in: "<p>a</p><p>b</p>", want: "<>\n  <p>a</p>\n  <p>b</p>\n</>\n" },
    { in: '<input value="a" checked><!-- c -->', want: '<>\n  <input defaultValue="a" defaultChecked />{/* c */}\n</>\n' },
    { in: '<b onclick="x()">a</b>', want: (r) => /onClick=/.test(r.note) && !/onclick/i.test(r.text) },
    { in: "<b>a</b>", with: { component: true, name: "my card" }, want: has("function MyCard(") }, { in: "<b>a</b>", with: { component: true, name: "9" }, error: /starts with a letter/ },
  ],
  "svg-to-jsx": [
    { in: '<svg width="10" height="5"><path stroke-width="2" fill="#fff" d="M0 0"/></svg>', want: 'export default function TeaIcon(props) {\n  return (\n    <svg viewBox="0 0 10 5" width="1em" height="1em" {...props}>\n      <path strokeWidth="2" fill="currentColor" d="M0 0" />\n    </svg>\n  );\n}\n' },
    { in: '<svg viewBox="0 0 9 9"><g fill="none" stroke="red"/></svg>', with: { colors: false, size: "keep", name: "X" }, want: has('stroke="red"', "function X(props)", '<svg viewBox="0 0 9 9" {...props}>') },
    { in: "<p>no</p>", error: /no <svg>/ },
    // 220 drawings of the site were the same picture before and after, rendered by React
    { in: '<svg viewBox="0 0 9 9"><path d="M0 0"/><path style="fill:#f00;stroke:none"/></svg>', want: has('<svg viewBox="0 0 9 9" fill="currentColor"', 'style={{ fill: "currentColor", stroke: "none" }}') },
    { in: '<svg width="100%" height="100%"><path d="M0 0"/></svg>', want: (r) => !/viewBox=/.test(r.text) && /no viewBox/.test(r.note) },
    { in: '<svg width="10mm" height="96"><path fill="red"/><path fill="#00f"/></svg>', with: { name: "tea-cup.svg" }, want: (r) => r.text.includes('viewBox="0 0 37.795 96"') && /function TeaCup\(/.test(r.text) && r.file === "TeaCup.jsx" && /2 colours/.test(r.note) },
    { in: '<svg viewBox="0 0 9 9"><style><![CDATA[.a{b:c}]]></style><g inkscape:label="x"><text xml:space="preserve">a  b</text></g></svg>', want: (r) => r.text.includes("`.a{b:c}`") && r.text.includes('{"a  b"}') && !/inkscape/i.test(r.text) },
  ],
  // ── Try patterns, times and versions ──
  "regex-tester": [{ do: async (page, { assert }) => {
    const count = page.locator(".cd-count"), pattern = page.getByLabel("Pattern", { exact: true });
    await page.getByText("3 matches").waitFor();
    assert.match(await page.locator(".cd-hits li").nth(1).innerText(), /tea\.shop\+orders[\s\S]*mail\.example\.org/);
    await page.getByRole("radio", { name: "Replace" }).click();
    await page.waitForFunction(() => /Write to ada at example\.com or to/.test(document.querySelector(".tl-answer, .tl-out textarea")?.value ?? ""));
    await page.getByRole("radio", { name: "Explain" }).click();
    assert.match(await page.locator(".cd-say").innerText(), /Group 1, called user/);
    await pattern.fill("(a+)+$"); await page.getByLabel("Text to search").fill(`${"a".repeat(40)}b`);
    await page.getByText(/longer than a second and a half/).waitFor(); // and the page still answers
    await pattern.fill("(a");
    await page.getByText(/never closed/).waitFor();
    await pattern.fill("\\d+"); await page.getByLabel("Text to search").fill("1 22 333");
    await page.getByText("3 matches").waitFor();
    await page.getByRole("button", { name: /^g/ }).click();
    await page.getByText("1 match", { exact: true }).waitFor();
    // a named group inside of one without a name, at the same place, and one that is not used
    await page.getByRole("radio", { name: "Matches" }).click();
    await pattern.fill("([(]|(?<x>\\d))|(?<y>z)"); await page.getByText("1 match", { exact: true }).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll(".cd-hits dt")].map((e) => e.textContent).join() === "Group 1,x,y");
    assert.ok(await count.isVisible());
  } }],
  "common-regexes": [{ do: async (page, { assert }) => {
    const { PATTERNS } = await import("../../src/tools/kits/code/regex-list.js");
    for (const [name, re, flags, , good, bad] of PATTERNS) { for (const t of good) assert.ok(new RegExp(re, flags).test(t), `${name} should take ${t}`); for (const t of bad) assert.ok(!new RegExp(re, flags).test(t), `${name} should not take ${t}`); }
    assert.equal(await page.locator(".cd-rx-card").count(), PATTERNS.length);
    await page.getByLabel("Search", { exact: true }).last().fill("hex colour");
    assert.equal(await page.locator(".cd-rx-card").count(), 1);
    await page.getByRole("link", { name: /^Try it ?: Hex colour/ }).click();
    await page.waitForURL(/regex-tester/);
    await page.getByLabel("Pattern", { exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector("#rx-pattern").value.startsWith("^#("));
  } }],
  "cron-times": [{ do: async (page, { assert }) => {
    const { nextTimes, onClock, readCron, sayCron, crontabLine } = await import("../../src/tools/kits/code/cron-read.js"), { moment, wall } = await import("../../src/tools/kits/math/zones.js");
    const next = (line, n = 3) => nextTimes(readCron(line), [2026, 12, 30, 12, 0], n).map((t) => `${t.y}-${t.m}-${t.d} ${t.h}:${t.min}`).join(", ");
    // Worked out on a calendar: 30 December 2026 is a Wednesday
    assert.equal(next("30 9 * * 1-5"), "2026-12-31 9:30, 2027-1-1 9:30, 2027-1-4 9:30");
    assert.equal(next("0 0 1,15 * 5"), "2027-1-1 0:0, 2027-1-8 0:0, 2027-1-15 0:0"); // crontab(5): either day is enough
    assert.equal(next("0 0 29 2 *", 2), "2028-2-29 0:0, 2032-2-29 0:0");
    assert.equal(next("0 0 31 2 *"), "");
    assert.equal(sayCron(readCron("*/15 9-17 * * mon-fri")), "Every 15 minutes from 09:00 to 17:59, from Monday to Friday.");
    assert.equal(crontabLine(["0", "0", "*", "*", "*"], "date +%F", "x.log"), "0 0 * * * date +\\%F >> x.log 2>&1");
    for (const [line, why] of [["60 * * * *", /0 to 59/], ["* * * *", /4 parts/], ["0 22-6 * * *", /22-23,0-6/], ["0 0 L * *", /Linux does not/]]) assert.throws(() => readCron(line), why);
    // The nights the clocks change, as Windows knows them: 28 March and 31 October 2027 in Berlin
    const night = (from) => { const t = onClock(nextTimes(readCron("30 2 * * *"), from, 1)[0], "Europe/Berlin", moment, wall); return `${new Date(t.ms).toISOString().slice(0, 16)} ${t.odd}`; };
    assert.deepEqual([night([2027, 3, 28, 0, 0]), night([2027, 10, 31, 0, 0]), night([2027, 11, 1, 0, 0])], ["2027-03-28T01:30 gone", "2027-10-31T00:30 twice", "2027-11-01T01:30 "]);
    const line = page.getByLabel("Cron line");
    await line.fill("0 6,18 * * *");
    assert.match(await page.locator(".cd-cron-say").innerText(), /At 06:00 and 18:00, every day/);
    await page.getByLabel("Hour", { exact: true }).fill("7");
    assert.equal(await line.inputValue(), "0 7 * * *");
    assert.equal(await page.locator(".cd-next li").count(), 8);
    await page.getByRole("radio", { name: "Every 5 minutes" }).click();
    assert.equal(await line.inputValue(), "*/5 * * * *");
    await page.getByRole("radio", { name: "Another place" }).click();
    await page.getByLabel("Place", { exact: true }).selectOption({ label: "Tokyo" });
    await page.getByText("The next times in Tokyo").waitFor();
    await line.fill("0 0 31 2 *"); await page.getByText(/never runs/).waitFor();
    await line.fill("99 * * * *"); await page.getByText(/does not exist/).waitFor();
  } }],
  "glob-tester": [ // the same answers as minimatch, checked with 60,000 random pairs
    { in: "src/app.js\nsrc/ui/a.jsx\nsrc/x.css\nlib/a.js", want: "src/app.js\nsrc/ui/a.jsx" },
    { in: "a.js\nb/a.js\n.a.js", with: { pattern: "*.js" }, want: "a.js" },
    { in: "a.js\n.a.js", with: { pattern: "*.js", dot: true }, want: "a.js\n.a.js" },
    { in: "f1.txt\nf4.txt\nf5.txt", with: { pattern: "f{1..4}.txt" }, want: "f1.txt\nf4.txt" },
    { in: "a.js\nb.js\nc.js", with: { pattern: "*.js !b.js" }, want: "a.js\nc.js" },
    { in: "docs\ndocs/a", with: { pattern: "docs/**" }, want: "docs/a" },
    { in: "A.TXT\nb.txt", with: { pattern: "[a-c].txt", nocase: true }, want: "A.TXT\nb.txt" },
    { in: "a", with: { pattern: "!(a|b)" }, error: /not read here/ },
    { in: "a", with: { pattern: " " }, error: /Write a pattern/ },
  ],
  "gitignore-tester": [ // the same answers as git check-ignore, 4,000 random ones
    { in: "node_modules/\n/dist\n*.log\n!keep.log", second: "node_modules/a.js\ndist/a\nsrc/dist/a\nx.log\nkeep.log", want: (r) => found(r).map((l) => l[0]).join() === "no,no,yes,no,yes" && /line 3/.test(found(r)[3][2]) },
    { in: "build/\n!build/keep.txt", second: "build/keep.txt", want: (r) => found(r)[0][0] === "no" && /folder above it is ignored/.test(r.note) }, // gitignore(5)
    { in: "a/**/b", second: "a/b\na/x/b\na/x/y/b\na/bb", want: (r) => found(r).map((l) => l[0]).join() === "no,no,no,yes" },
    { in: "tmp/", second: "tmp\ntmp/", want: (r) => found(r).map((l) => l[0]).join() === "yes,no" }, // a slash at the end means a folder
    { in: "\\!keep\n\\#note", second: "!keep\n#note\nsrc/!keep\nkeep", want: (r) => found(r).map((l) => l[0]).join() === "no,no,no,yes" }, // git check-ignore says the same
    { in: "*.log", second: "", error: /Write some files/ },
  ],
  "jsonpath-tester": [ // RFC 9535, the examples of its tables
    { in: '["a","b","c","d","e","f","g"]', with: { path: "$[5:1:-2]" }, want: '[\n  "f",\n  "d"\n]' },
    { in: '{"o":{"j":1,"k":2},"a":[5,3,[{"j":4},{"k":6}]]}', with: { path: "$..j" }, want: "[\n  1,\n  4\n]" },
    { in: '{"a":[3,5,1,2,4,6,{"b":"j"},{"b":"k"},{"b":{}},{"b":"kilo"}]}', with: { path: '$.a[?match(@.b, "[jk]")]' }, want: (r) => found(r).map((p) => p[0]).join() === "$['a'][6],$['a'][7]" },
    { in: '{"a":[3,5,1,2,4,6,{"b":"j"},{"b":"k"},{"b":{}},{"b":"kilo"}]}', with: { path: '$.a[?@<2 || @.b == "k"]' }, want: (r) => found(r).map((p) => p[0]).join() === "$['a'][2],$['a'][7]" },
    { in: '{"a":null,"b":[null]}', with: { path: "$.b[?@==null]" }, want: "[\n  null\n]" },
    { in: '{"a":[12345678901234567890,1.0,2]}', with: { path: "$.a[?@ != 2]" }, want: "[\n  12345678901234567890,\n  1.0\n]" }, // no digit is lost
    { in: '{"a":1}', with: { path: "$.my-name" }, error: /brackets: \['my-name'\]/ },
    { in: '{"a":1', with: { path: "$.a" }, error: /JSON has a mistake/ },
    { in: '{"a":1}', with: { path: "$[?@.a = 1]" }, error: /two signs/ },
  ],
  "semver-checker": [ // the same answers as npm's semver 7, 100,000 random pairs
    { want: "1.10.2" },
    { with: { range: "~1.4.0" }, want: "1.4.7" },
    { with: { range: "^0.2.3", list: "0.2.2 0.2.9 0.3.0" }, want: "0.2.9" }, // below 1.0.0 the second number counts
    { with: { range: "1.2 - 1.6", list: "1.6.9\n1.7.0" }, want: "1.6.9" },
    { with: { range: ">=2.0.0-beta.1", list: "2.0.0-beta.2\n2.1.0-beta.1" }, want: "2.0.0-beta.2" },
    { with: { range: "^2", list: "3.0.0\n2.0" }, want: (r) => r.big.value === "None" && found(r).some((l) => /not a whole/.test(l[2])) },
    { with: { range: "latest" }, error: /no version/ },
    { with: { range: "^1.2.0 ||  >" }, error: /After > comes a version/ },
  ],
  // ── Between browser and server ──
  "url-parser": [
    { want: (r) => { const p = r.lead.props.children.props.parts.filter((x) => x[1]).map((x) => `${x[1]}=${x[0]}`); return p[1] === "Host=shop.example.com" && p[2] === "Port=8443" && r.table.rows.length === 4 && /more than once/.test(r.note) && r.rows[0][1] === "https://shop.example.com:8443"; } },
    { with: { url: "https://xn--mnchen-3ya.de/?q=a+b%26c" }, want: (r) => r.table.rows[0][1] === "a b&c" && /münchen\.de/.test(JSON.stringify(r.lead.props.children.props)) },
    { with: { url: "https://ada:tea@example.com/" }, want: (r) => /password/.test(r.note) },
    { with: { url: "example.com/tea" }, error: /https:\/\/example\.com\/tea/ },
    { with: { url: "https://example.com:99999/" }, error: /65535/ },
    { with: { url: "localhost:3000/x" }, error: /http:\/\/localhost:3000\/x/ },
    { with: { url: "curl 'https://a.example/b'" }, error: /mean https:\/\/a\.example\/b\?/ },
    ...["https://a.example/?a=1&&b=2&", "file:///C:/a%20b.txt", '"https://a.example/x"', "https://u:p@h.example:8080/a?b#c"].map((url) => ({ with: { url }, want: (r) => r.lead.props.children.props.parts.map((x) => x[0]).join("") === url.replace(/"/g, "") })), // the pieces are the whole address
  ],
  "user-agent-reader": [ // the strings as MDN and the makers give them
    { with: { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" }, want: (r) => r.big.value === "Safari 17" && r.big.label === "Phone" && r.big.note === "on iOS 17.5" },
    { with: { ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0" }, want: "Microsoft Edge 140" },
    { with: { ua: "Mozilla/5.0 (Linux; Android 13; SM-S908B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36" }, want: (r) => r.big.value === "Samsung Internet 23" && r.rows.some((x) => x[1] === "SM-S908B") },
    { with: { ua: "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0" }, want: "Firefox 128" },
    { with: { ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" }, want: (r) => r.big.value === "Googlebot" && r.big.label === "A robot" },
    { with: { ua: "curl/8.5.0" }, want: "curl" },
    { with: { ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15" }, want: (r) => r.big.note === "on macOS" && /iPad says it too/.test(r.note) },
    { with: { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1" }, want: (r) => r.big.note === "on iOS 26" && /no longer tells/.test(r.note) },
    { with: { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 390.0.0.28.85 (iPhone15,2; iOS 18_5; en_US)" }, want: "Inside the Instagram app" },
    { with: { ua: "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36" }, want: (r) => r.big.label === "Television" && r.big.value === "Tizen 7.0" },
    { with: { ua: "tea" }, error: /does not look like/ },
  ],
  "http-headers": [
    { in: "HTTP/1.1 200 OK\nContent-Type: text/html\nStrict-Transport-Security: max-age=63072000", want: (r) => finds("ok", /2 years/)(r) && finds("warn", /No Content-Security-Policy/)(r) && r.table.rows.length === 2 },
    { in: "access-control-allow-origin: *\naccess-control-allow-credentials: true\nserver: x", want: finds("bad", /do not go together/) },
    { in: "< HTTP/2 200\n< x-content-type-options: nosniff\n< content-type: image/png", want: finds("ok", /does not guess/) }, // as curl -v prints them
    { in: "just words", error: /no headers here/ },
  ],
  "cookie-reader": [ // RFC 6265bis
    { in: "Set-Cookie: a=1; SameSite=None", want: finds("bad", /only works together with Secure/) },
    { in: "Set-Cookie: __Host-a=1; Secure; Path=/shop", want: finds("bad", /__Host- needs Secure and Path=\//) },
    { in: "Set-Cookie: session=x; Secure; HttpOnly; SameSite=Lax; Max-Age=604800", want: (r) => finds("ok", /nothing/)(r) && r.table.rows[0][2] === "7 days" },
    // The same 39 lines were set in Chrome
    { in: "Set-Cookie: __HOST-a=1", want: finds("bad", /browsers refuse it/) },
    { in: "Set-Cookie: __Http-a=1; Secure", want: finds("bad", /needs Secure and HttpOnly/) },
    { in: "Set-Cookie: a=1; Partitioned", want: finds("bad", /Partitioned only works/) },
    { in: "Set-Cookie: a=1; Max-Age=99999999999; Path=shop", want: (r) => r.table.rows[0][2] === "400 days" && /the folder that set it/.test(r.table.rows[0][3]) && finds("info", /its Path is skipped/)(r) },
    { in: "Cookie: a=1; b=caf%C3%A9", want: (r) => r.table.rows.length === 2 && r.table.rows[1][2] === "café" },
    { in: "session=1; Path=/; Secure", want: finds("warn", /scripts can read it/) },
    { in: "  \n ", error: /Paste a Set-Cookie/ },
  ],
  "cache-control": [ // RFC 9111 and RFC 5861
    { with: { header: "max-age=600, s-maxage=3600" }, want: (r) => found(r).map((l) => l[1].line).join() === "Fresh for 10 minutes,Fresh for 1 hour" },
    { with: { header: "private, max-age=60" }, want: (r) => found(r)[0][1].line === "Fresh for 1 minute" && found(r)[1][1].line === "Keeps nothing" },
    { with: { header: "Cache-Control: no-cache, max-age=600" }, want: (r) => found(r)[0][1].line === "Asks every time" && /no-store/.test(r.note) },
    { with: { header: "max-age=600", age: "500" }, want: (r) => found(r)[0][1].line === "Fresh for 1 minute 40 seconds" },
    { with: { header: "max-age=soon" }, error: /number of seconds/ },
    { with: { header: "cache please" }, error: /not known/ },
  ],
  "csp-reader": [ // CSP level 3: a nonce switches 'unsafe-inline' off, default-src leaves out base-uri and frame-ancestors
    { in: "script-src 'self' 'unsafe-inline'", want: finds("bad", /Injected scripts run/) },
    { in: "script-src 'nonce-abc' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'", want: (r) => !found(r).some((c) => c[0] === "bad" || c[0] === "warn") },
    { in: "default-src self", want: finds("bad", /needs quotes/) },
    { in: "default-src 'self'; img-src *; img-src 'self'", want: finds("bad", /twice/) },
    { in: "Content-Security-Policy: default-src https:", want: finds("bad", /everything over https/) },
    // Chrome was the judge: 247 policies, each opened in a page with scripts of every kind
    { in: "script-src-elem 'self'", want: finds("bad", /Injected scripts run.*onclick/) },
    { in: "script-src 'self'; script-src-attr 'unsafe-inline'", want: finds("bad", /Injected scripts run/) },
    { in: "script-src 'self' https://cdn.jsdelivr.net", want: finds("warn", /Everybody can put files on cdn\.jsdelivr\.net/) },
    { in: `add_header Content-Security-Policy "default-src 'self'; img-src *" always;`, want: (r) => r.table.rows.length === 2 && r.table.rows[1][1] === "every site" },
    { in: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; frame-ancestors 'none'">`, want: finds("bad", /frame-ancestors does nothing in HTML/) },
    { in: "Content-Security-Policy: default-src 'self'\nContent-Security-Policy: img-src *", want: (r) => r.table.rows.length === 1 && /more policies/.test(r.note) },
    { in: "hello there", error: /no Content-Security-Policy/ },
  ],
  "csp-builder": [
    { want: "Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://api.example.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'\n" },
    { with: { inline: "nonce", test: true, as: "nginx" }, want: /^add_header Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self' 'nonce-RANDOM';.*" always;\n$/ },
    { with: { as: "meta" }, want: (r) => !/frame-ancestors/.test(r.text) && /can't say who/.test(r.note) },
    { with: { script: "cdn example" , img: "a;b" }, want: /script-src 'self' cdn example/ },
    { with: { script: "'none'" }, error: /no host/ },
  ],
  "cors-checker": [ // fetch.spec.whatwg.org, CORS check and preflight
    { want: (r) => finds("bad", /content-type is not allowed/)({ node: r.node }) && !r.lead.props.children.props.good },
    { with: { answer: "Access-Control-Allow-Origin: *", headers: "", method: "GET" }, want: (r) => r.lead.props.children.props.good && r.text === undefined },
    { with: { answer: "Access-Control-Allow-Origin: *", headers: "", method: "GET", cookies: true }, want: (r) => finds("bad", /does not work with cookies/)({ node: r.node }) },
    { with: { answer: "Access-Control-Allow-Origin: *\nAccess-Control-Allow-Headers: *", headers: "Authorization: x", method: "GET" }, want: (r) => finds("warn", /authorization is let through/)({ node: r.node }) }, // against the standard, but Chrome 159, Firefox 155 and WebKit 26 do
    { with: { api: "http://api.example.org/teas", headers: "", method: "GET", answer: "Access-Control-Allow-Origin: *" }, want: (r) => finds("bad", /https can't ask an address on http/)({ node: r.node }) },
    { with: { page: "https://a.example", api: "http://localhost:3000/", headers: "", method: "GET", answer: "Access-Control-Allow-Origin: *" }, want: (r) => r.lead.props.children.props.good },
    { with: { answer: "Access-Control-Allow-Origin: https://shop.example.com/", headers: "", method: "GET" }, want: (r) => finds("bad", /slash too many/)({ node: r.node }) },
    { with: { page: "https://a.example", api: "https://a.example/x" }, want: finds("ok", /Same site/) },
    { with: { page: "shop" }, error: /https:\/\// },
  ],
  // ── Files and tags for a website ──
  "redirects-maker": [
    { in: "/old.html /new", want: "RewriteEngine On\n\nRewriteRule ^old\\.html$ /new [R=301,L]\n" },
    { in: "/blog/* /news/* 302", with: { to: "nginx" }, want: "rewrite ^/blog/(.*)$ /news/$1 redirect;\n" },
    { in: "/a /b", with: { to: "nginx", code: "308" }, want: "location = /a { return 308 /b$is_args$args; }\n" },
    { in: "/blog/* /news/*", with: { to: "netlify" }, want: "/blog/*  /news/:splat  301\n" },
    { in: "https://x.example/a%20b -> /c#d", want: 'RewriteEngine On\n\nRewriteRule "^a b$" /c#d [R=301,L,NE]\n' }, // without NE the # becomes %23
    { in: "/blog/* /news/*", with: { to: "vercel" }, want: (r) => JSON.parse(r.text).redirects[0].source === "/blog/:path*" },
    { in: "/a /b\n/b /c", want: (r) => finds("warn", /takes two steps/)({ node: r.node }) },
    { in: "/a /b\n/b /a", want: (r) => finds("bad", /lead to each other/)({ node: r.node }) },
    { in: "/a /b", with: { host: "www" }, want: has("RewriteRule ^ %{REQUEST_SCHEME}://www.%{HTTP_HOST}%{REQUEST_URI} [R=301,L]") }, // no https when it was not asked for
    { in: "/a /b", with: { host: "no", https: true }, want: (r) => r.text.indexOf("https://%1") > 0 && r.text.indexOf("https://%1") < r.text.indexOf("%{HTTPS} off") }, // one step, not two
    { in: "/a", error: /Line 1 needs two/ },
    { in: "/*/x /y", error: /works at the end/ },
  ],
  "robots-tester": [ // RFC 9309 and the examples Google gives for the longest rule
    { in: "user-agent: *\nallow: /p\ndisallow: /", second: "/page\n/x", want: (r) => found(r).map((l) => l[0]).join() === "yes,no" },
    { in: "user-agent: *\nallow: /folder\ndisallow: /folder", second: "/folder/page", want: (r) => found(r)[0][0] === "yes" }, // a draw
    { in: "user-agent: *\nallow: /page\ndisallow: /*.htm", second: "/page.htm\n/page.php5", want: (r) => found(r).map((l) => l[0]).join() === "no,yes" },
    { in: "user-agent: *\nallow: /$\ndisallow: /", second: "/\n/page.htm", want: (r) => found(r).map((l) => l[0]).join() === "yes,no" },
    { in: "User-agent: a\nUser-agent: googlebot\nDisallow: /x\n\nUser-agent: *\nDisallow: /", second: "/x\n/y", want: (r) => found(r).map((l) => l[0]).join() === "no,yes" }, // its own group only
    { in: "user-agent: *\ndisallow: /fish*.php$", second: "/fish.php\n/fishheads/catfish.php\n/fish.php?id=1", want: (r) => found(r).map((l) => l[0]).join() === "no,no,yes" },
    { in: "user-agent: *\ndisallow: /tee-für-zwei", second: "/tee-f%C3%BCr-zwei", want: (r) => found(r)[0][0] === "no" },
    // Google's own table: Googlebot-Image reads the rules for Googlebot, the advertising robots don't read *
    { in: "User-agent: Googlebot/2.1\nDisallow: /x\n\nUser-agent: *\nDisallow: /", with: { agent: "Googlebot-Image" }, second: "/x\n/y", want: (r) => found(r).map((l) => l[0]).join() === "no,yes" && r.stats[0][1] === "googlebot" },
    { in: "User-agent: *\nDisallow: /", with: { agent: "AdsBot-Google" }, second: "/x", want: (r) => found(r)[0][0] === "yes" && /own name/.test(r.note) },
    { in: "User-agent: *\nDisallow: /a%2fb", second: "/a%2Fb", want: (r) => found(r)[0][0] === "no" },
    { in: "User-agent: *\nDisallow: admin/", second: "/admin/", want: (r) => found(r)[0][0] === "yes" && /write \/admin\//.test(r.note) },
    { in: "Disallow: /", second: "/", error: /no User-agent line/ },
  ],
  "robots-maker": [
    { want: "User-agent: *\nDisallow: /admin/\nDisallow: /cart\nDisallow: /*?sort=\n\nSitemap: https://example.com/sitemap.xml\n" },
    { with: { who: "no", ai: "all", map: "" }, want: "User-agent: *\nDisallow: /\n" },
    { with: { who: "no", ai: "yes", map: "" }, want: /^User-agent: \*\nDisallow: \/\n\nUser-agent: GPTBot\n[\s\S]*\nAllow: \/\n$/ }, // welcome means welcome
    { with: { ai: "no" }, want: (r) => !/PerplexityBot/.test(r.text) }, // it answers and does not train
    { with: { ai: "all" }, want: /User-agent: PerplexityBot\n/ },
    { with: { not: "", ai: "no" }, want: /^User-agent: \*\nDisallow:\n\nUser-agent: GPTBot\n[\s\S]*\nDisallow: \/\n/ },
    { with: { not: "https://example.com/admin" }, error: /only the part after the host/ },
    { with: { map: "sitemap.xml" }, error: /whole address/ },
  ],
  "sitemap-maker": [
    { in: "https://example.com/a?x=1&y=2 2026-11-02", want: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://example.com/a?x=1&amp;y=2</loc>\n    <lastmod>2026-11-02</lastmod>\n  </url>\n</urlset>\n' },
    { in: "/ü\n/%C3%BC\n/b", want: (r) => r.stats[0][1] === "2" && r.stats[1][1] === "1" && r.text.includes("<loc>https://example.com/%C3%BC</loc>") },
    { in: "<urlset><url><loc>https://a.example/?a=1&amp;b=2</loc></url><url><loc> https://a.example/b </loc></url></urlset>", want: "https://a.example/?a=1&b=2\nhttps://a.example/b" },
    { in: "www.example.com/teas\nexample.com\nshop.html", want: (r) => has("<loc>https://www.example.com/teas<", "<loc>https://example.com/<", "<loc>https://example.com/shop.html<")(r) && /https:\/\/ in front/.test(r.note) },
    { in: "https://a.example/x,2026-11-02\nhttps://a.example/y 2026-11-03T10:00:00+01:00", want: has("<loc>https://a.example/x</loc>\n    <lastmod>2026-11-02<", "<loc>https://a.example/y</loc>\n    <lastmod>2026-11-03<") },
    { in: "/a 2026-02-30", error: /no day of the calendar/ },
    { in: "my page", error: /written %20/ },
  ],
  "hreflang-tags": [ // ISO 639-1 and ISO 3166-1
    { in: "en-gb https://a.example/\nx-default https://a.example/x", want: '<link rel="alternate" hreflang="en-GB" href="https://a.example/">\n<link rel="alternate" hreflang="x-default" href="https://a.example/x">\n' },
    { in: "en https://a.example/\nen-UK https://a.example/uk", want: (r) => finds("bad", /Write en-GB/)({ node: r.node }) },
    { in: "zh-hant-tw https://a.example/", with: { as: "header" }, want: 'Link: <https://a.example/>; rel="alternate"; hreflang="zh-Hant-TW"\n' },
    { in: "uk https://a.example/", want: (r) => r.rows[0][0] === "Ukrainian" },
    { in: "xx https://a.example/", error: /no language/ },
    { in: "es-419 https://a.example/", error: /Write es alone/ },
    { in: "de", error: /Line 1 needs a language and an address/ },
  ],
  "meta-tags": [
    { with: { title: 'Tea & "Cake"', image: "", site: "", color: "", text: "" }, want: '<title>Tea &amp; &quot;Cake&quot;</title>\n<link rel="canonical" href="https://example.com/teas/green">\n\n<meta property="og:type" content="website">\n<meta property="og:title" content="Tea &amp; &quot;Cake&quot;">\n<meta property="og:url" content="https://example.com/teas/green">\n\n<meta name="twitter:card" content="summary">\n' },
    { with: { title: "x".repeat(61) }, want: (r) => finds("warn", /title may be cut off/)({ node: r.node }) },
    { with: { hide: true }, want: /name="robots" content="noindex"/ },
    { with: { image: "tea.jpg" }, error: /whole address/ },
    { with: { title: "" }, error: /Write a title/ },
  ],
  "structured-data": [
    { with: { kind: "faq", faq: "Q?\nA </script>" }, want: (r) => !/A <\/script>/.test(r.text) && JSON.parse(r.text.replace(/<\/?script[^>]*>/g, "")).mainEntity[0].acceptedAnswer.text === "A </script>" },
    { with: { kind: "crumbs", crumbs: "Home https://a.example/\nGreen tea https://a.example/g" }, want: (r) => { const d = JSON.parse(r.text.replace(/<\/?script[^>]*>/g, "")); return d["@type"] === "BreadcrumbList" && d.itemListElement[1].position === 2 && d.itemListElement[1].name === "Green tea"; } },
    { with: { kind: "product", name: "Assam" }, want: has('"price": "9.20"', '"priceCurrency": "EUR"', "https://schema.org/InStock") },
    { with: { kind: "recipe" }, want: has('"totalTime": "PT5M"', '"HowToStep"') },
    { with: { kind: "event", end: "2027-03-19T10:00" }, error: /ends before it starts/ },
    { with: { kind: "shop", open: "9 to 5" }, error: /Mo-Fr 09:00-18:00/ },
    { with: { kind: "product", price: "cheap" }, error: /as a number/ },
  ],
  // ── Identifiers ──
  "uuid-generator": [
    { with: { kind: "5" }, want: "2ed6657d-e927-568b-95e1-2665a8aea6a2" }, // RFC 9562, A.4
    { with: { kind: "5", space: "url", name: "té" }, want: "e2fc2349-b81d-5595-8907-a4711d505004" }, // python's uuid
    { with: { n: "200" }, want: (r) => { const l = r.text.split("\n"); return new Set(l).size === 200 && l.every((x) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x)); } },
    { with: { kind: "7", n: "3" }, want: (r) => r.text.split("\n").every((x) => /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab]/.test(x) && Math.abs(parseInt(x.replace(/-/g, "").slice(0, 12), 16) - Date.now()) < 5000) },
    { with: { n: "0" }, error: /from 1 to 1,000/ },
    { with: { kind: "5", space: "own", own: "tea" }, error: /UUID itself/ },
  ],
  "ulid-generator": [
    { with: { n: "50" }, want: (r) => r.text.split("\n").every((x) => /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(x)) },
    { with: { when: "at", at: "2016-07-30T00:00", n: "1" }, want: (r) => { let ms = 0; for (const c of r.text.slice(0, 10)) ms = ms * 32 + "0123456789ABCDEFGHJKMNPQRSTVWXYZ".indexOf(c); return ms === new Date("2016-07-30T00:00").getTime(); } },
    { with: { when: "at", at: "1950-01-01T00:00" }, error: /after 1970/ },
  ],
  "nanoid-generator": [
    { want: (r) => r.text.split("\n").length === 5 && r.text.split("\n").every((x) => /^[\w-]{21}$/.test(x)) && r.stats[0][1] === "126" }, // 21 signs of 6 bits
    { with: { set: "own", own: "ab", length: 40, n: "1" }, want: /^[ab]{40}$/ },
    { want: (r) => r.stats[1][1] === "about 1 × 10¹⁸" || r.stats[1][1] === "about 10¹⁸" }, // sqrt(2 ln(1/0.99) 2^126) = 1.31e18
    { with: { length: 20, set: "letters" }, want: (r) => r.stats[1][1] === "about 10¹⁷" }, // 1.19e17
    { with: { length: 22, set: "letters" }, want: (r) => r.stats[1][1] === "about 7 × 10¹⁸" }, // 7.36e18
    { with: { set: "own", own: "aaa" }, error: /two different signs/ },
  ],
  "id-reader": [ // the examples of RFC 9562, the ULID specification and the makers
    { with: { id: "C232AB00-9414-11EC-B3C8-9F6BDECED846" }, want: (r) => r.big.value === "UUID version 1" && /22 Feb 2022, 19:22:22/.test(r.rows[1][1]) },
    { with: { id: "1EC9414C-232A-6B00-B3C8-9F6BDECED846" }, want: (r) => r.big.value === "UUID version 6" && /22 Feb 2022, 19:22:22/.test(r.rows[1][1]) },
    { want: (r) => r.big.value === "UUID version 7" && /22 Feb 2022, 19:22:22/.test(r.rows[1][1]) },
    { with: { id: "01ARYZ6S41TSV4RRFFQ69G5FAV" }, want: (r) => r.big.value === "A ULID" && /30 Jul 2016, 22:36:16/.test(r.rows[0][1]) }, // 1469918176385
    { with: { id: "507f1f77bcf86cd799439011" }, want: (r) => r.big.value === "A MongoDB ObjectId" && /17 Oct 2012, 21:13:27/.test(r.rows[0][1]) },
    { with: { id: "175928847299117063" }, want: (r) => /Discord/.test(r.big.value) && /30 Apr 2016, 11:18:25/.test(r.rows[0][1]) },
    { with: { id: "01ARYZ6S41TSV4RRFFQ69G5FAV" }, want: (r) => r.rows[2][1] === "01563df3-6481-d676-4c61-efb99302bd5b" }, // python: the same number in 32 hex digits
    { with: { id: "0ujtsYcgvSTl8PAuAdqWYSMnLOv" }, want: (r) => r.big.value === "A KSUID" && /10 Oct 2017, 04:00:47/.test(r.rows[0][1]) && r.rows[3][1] === "b5a1cd34b5f99d1154fb6853345c9735" }, // the example of segmentio/ksuid
    { with: { id: "user_01h455vb4pex5vsknk084sn02q" }, want: (r) => r.big.value === "A TypeID" && r.rows[0][1] === "01890a5d-ac96-774b-bcce-b302099a8057" && /30 Jun 2023/.test(r.rows[1][1]) }, // valid.yml of the TypeID specification: 01890a5d-ac96-774b-bcce-b302099a8057
    { with: { id: "tea" }, error: /3 characters: a UUID has 36/ },
  ],
  // ── Around a project ──
  "branch-name": [
    { want: (r) => r.big.value === "feature/TEA-42-let-guests-order-without-an-account" },
    { with: { kind: "fix", ticket: "#7", what: "Crème brûlée isn’t shown / broken…" }, want: (r) => r.big.value === "fix/7-creme-brulee-isnt-shown-broken" },
    { with: { most: 30 }, want: (r) => r.big.value === "feature/TEA-42-let-guests" },
    { with: { kind: "", ticket: "", what: "a..b~c^d:e" }, want: (r) => r.big.value === "a-b-c-d-e" }, // signs git does not take
    { with: { ticket: "", what: "" }, error: /few words/ },
    { with: { from: "my branch" }, error: /does not allow/ },
    { with: { kind: "", ticket: "HEAD", what: "" }, error: /git keeps for itself/ },
  ],
  "commit-message": [ // conventionalcommits.org 1.0.0
    { with: { why: "", refs: "42, 43" }, want: "feat(cart): let guests order without an account\n\nCloses #42\nCloses #43\n" },
    { with: { why: "", refs: "", scope: "", breaks: "the old address is gone" }, want: "feat!: let guests order without an account\n\nBREAKING CHANGE: the old address is gone\n" },
    { want: (r) => r.text.split("\n").every((l) => l.length <= 72) },
    { with: { what: "Added a search field." }, want: (r) => finds("warn", /as an order/)({ node: r.node }) && finds("warn", /full stop/)({ node: r.node }) },
    { with: { why: "Closes the gap.\n\n# not a headline" }, want: (r) => finds("warn", /throws such lines away/)({ node: r.node }) },
    { with: { what: "" }, error: /few words/ },
  ],
  "gitignore-maker": [
    { want: (r) => { const l = r.text.split("\n").filter((x) => x && !x.startsWith("#")); return l.includes("node_modules/") && l.includes("!.env.example") && new Set(l).size === l.length; } },
    { with: { java: true, rust: true, net: true }, want: (r) => r.text.split("\n").filter((l) => l === "target/").length === 1 },
    { with: { env: false, node: false, web: false, mac: false, win: false }, error: /at least one/ },
  ],
  "license-texts": [ // compared word for word with the texts in the packages acorn, d3-array, tslib, ieee754 and zlib
    { with: { year: "2026", name: "Ada Example" }, want: /^MIT License\n\nCopyright \(c\) 2026 Ada Example\n\nPermission is hereby granted, free of charge/ },
    { with: { kind: "bsd3", name: "$& Co" }, want: has("$& Co", "3. Neither the name of the copyright holder nor the names of its\n   contributors") },
    { with: { kind: "zlib", name: "Ada" }, want: /^zlib License\n\nCopyright \(c\) \d{4} Ada\n\nThis software is provided 'as-is'/ },
    { with: { kind: "unlicense" }, want: /refer to <https:\/\/unlicense\.org\/>\n$/ }, // the last line as unlicense.org has it today
    { with: { kind: "apache", name: "Ada" }, want: (r) => createHash("sha256").update(`\n${r.text}`).digest("hex") === "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30" && /Ada\n\nLicensed under/.test(r.node.props.children.props.text) }, // the file on apache.org
    { with: { kind: "unlicense" }, want: (r) => !/HOLDER\b/.test(r.text.replace("COPYRIGHT HOLDER", "")) && /^This is free and unencumbered software/.test(r.text) },
    { with: { year: "last year" }, error: /four digits/ },
  ],
  "readme-maker": [
    { with: { good: "a\n- b", need: "", install: "", help: "", licence: "", use: "x", toc: true, what: "W." }, want: "# tea-timer\n\nW.\n\n- [What it can do](#what-it-can-do)\n- [Use](#use)\n\n## What it can do\n\n- a\n- b\n\n## Use\n\n```sh\nx\n```\n" },
    { with: { use: "```js\n1\n```" }, want: has("````sh\n```js") }, // a longer fence around a fence
    { with: { name: "" }, error: /name of the project/ },
  ],
  // ── For the server ──
  "dockerfile-maker": [
    { want: (r) => has("COPY package.json package-lock.json ./\nRUN npm ci", "USER node", "EXPOSE 3000", 'CMD ["node", "server.js"]')(r) && (r.text.match(/^FROM /gm) ?? []).length === 2 },
    { with: { kind: "python", port: "8080", start: "" }, want: has('CMD ["gunicorn", "-b", "0.0.0.0:8080", "app:app"]') },
    { with: { start: "npm run migrate && node server.js" }, want: has('CMD ["sh","-c","npm run migrate && node server.js"]') }, // needs a shell
    { with: { kind: "static", out: "./build/" }, want: has("FROM nginxinc/nginx-unprivileged:stable-alpine", "COPY --from=build /app/build /usr/share/nginx/html\nEXPOSE 8080\n") }, // no root there either
    { with: { kind: "static", spa: true }, want: has("COPY <<'EOF' /etc/nginx/conf.d/default.conf\nserver {\n    listen 8080;", "try_files $uri $uri/ /index.html;", "\n}\nEOF\nEXPOSE 8080\n") },
    { with: { kind: "python" }, want: (r) => (r.text.match(/^FROM /gm) ?? []).length === 2 && has("COPY --from=build /venv /venv", "USER app\n")(r) },
    ...["node", "static", "python", "go", "java", "rust"].map((kind) => ({ with: { kind }, want: (r) => !/latest/.test(r.text) && r.text.split("\n").filter((l) => /^FROM /.test(l)).every((l) => /:[\w.-]+( AS build)?$/.test(l)) && (/^USER (?!root)/m.test(r.text) || /unprivileged|:nonroot/.test(r.text)) })), // a version for every image, root for none
    { with: { start: "PORT=1 node a.js" }, want: has('CMD ["sh","-c","PORT=1 node a.js"]') },
    { with: { port: "70000" }, error: /1 to 65535/ },
    { with: { kind: "rust", bin: "a b" }, error: /letters, digits/ },
  ],
  "compose-maker": [
    { want: has("services:\n  app:\n    build: .\n", "DATABASE_URL: \"postgres://app:${DB_PASSWORD}@db:5432/app\"", "condition: service_healthy", "\nvolumes:\n  db:\n  redis:\n") },
    { with: { db: "none", redis: false }, want: "services:\n  app:\n    build: .\n    restart: unless-stopped\n    ports:\n      - \"127.0.0.1:3000:3000\"\n" },
    { with: { who: "all" }, want: has('      - "3000:3000"\n') },
    { with: { mail: true }, want: has("axllent/mailpit:v1", "pg_isready -h 127.0.0.1 -U app -d app", "start_period: 60s") }, // while it sets itself up, PostgreSQL only listens on its socket
    { with: { from: "image", image: "nginx" }, want: (r) => /takes latest/.test(r.note) },
    { with: { from: "image", image: " " }, error: /name of the image/ },
  ],
  "docker-run-to-compose": [
    { in: "docker run -dp 8080:80 -v data:/data --name web nginx:stable", want: "services:\n  web:\n    image: nginx:stable\n    container_name: web\n    ports:\n      - \"8080:80\"\n    volumes:\n      - data:/data\n\nvolumes:\n  data:\n" },
    { in: "sudo docker run --rm -it -v \"$(pwd)\":/app -w /app -e A='b c' -e TOKEN node:24 sh -c 'echo $HOME && ls'", want: has("      - .:/app\n", "- A=b c\n", "      - TOKEN\n", "      - sh\n      - \"-c\"\n      - \"echo $$HOME && ls\"\n", "tty: true") },
    { in: "docker run --network host --restart=on-failure:3 busybox", want: has("network_mode: host", "restart: on-failure:3") },
    { in: "docker run -d `\n  -p 80:80 `\n  nginx:1.27", want: "services:\n  nginx:\n    image: nginx:1.27\n    ports:\n      - \"80:80\"\n" }, // PowerShell
    { in: "docker run -d ^\r\n  -v C:\\data:/data nginx:1.27", want: has("image: nginx:1.27", '- "C:\\\\data:/data"') }, // cmd
    { in: "docker run -p 5432:5432 postgres", want: (r) => /takes latest/.test(r.note) && /127\.0\.0\.1:5432:5432/.test(r.note) },
    { in: "docker run --gpus '\"device=0,2\"' --pids-limit 100 --link db:db cuda:1", want: has('device_ids:\n          - "0"\n          - "2"', "pids_limit: 100", "links:\n      - db:db") },
    { in: "docker run -u $(id -u):$(id -g) node:24", error: /Compose runs no command/ },
    { in: "docker run --network lan --ip 172.20.0.5 nginx:1", want: has('ipv4_address: "172.20.0.5"') },
    { in: "docker build .", error: /starts with docker run/ },
    { in: "docker run -p 80:80", error: /no image/ },
    { in: "docker run -e 'A=1 nginx", error: /never closed/ },
  ],
  "nginx-config": [
    { want: (r) => has("return 301 https://example.com$request_uri;", "proxy_pass http://127.0.0.1:3000;", "ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;")(r) && r.text.split("{").length === r.text.split("}").length && (r.text.match(/^server \{/gm) ?? []).length === 3 },
    { with: { ws: true, tls: false, www: false }, want: has("map $http_upgrade $connection_upgrade {", "proxy_set_header Upgrade $http_upgrade;", /^server \{\n {4}listen 80;/m) },
    { with: { kind: "app", host: "HTTPS://Tea.Example.com/shop" }, want: has("server_name tea.example.com;", "try_files $uri $uri/ /index.html;") },
    { with: { host: "www.example.com" }, want: has("server_name www.example.com example.com;", "return 301 https://www.example.com$request_uri;") },
    { with: { host: "müller.de", body: "1.5" }, want: (r) => has("server_name xn--mller-kva.de www.xn--mller-kva.de;", "client_max_body_size 1536k;")(r) && /müller\.de as xn--mller-kva\.de/.test(r.note) }, // python's idna codec
    { with: { host: "my site" }, error: /Write the domain/ },
    { with: { kind: "files", root: "/var/www; rm" }, error: /without spaces/ },
  ],
  "systemd-unit": [ // systemd.service(5), systemd.timer(5)
    { want: has("[Service]\nType=simple\nUser=shop\nWorkingDirectory=/srv/shop\nEnvironment=NODE_ENV=production\n", "ExecStart=/usr/bin/node /srv/shop/server.js\nRestart=on-failure", "[Install]\nWantedBy=multi-user.target") },
    { with: { kind: "timer", when: "own", own: "Sun *-*-* 04:00:00" }, want: (r) => has("Type=oneshot")(r) && !/\[Install\]/.test(r.text) && /OnCalendar=Sun \*-\*-\* 04:00:00/.test(r.node.props.children.props.box.text) },
    { with: { env: "NOTE=100% \"tea\"" }, want: has('Environment="NOTE=100%% \\"tea\\""') },
    { with: { cmd: "node server.js" }, error: /whole path/ },
    { with: { cmd: "/bin/a | /bin/b" }, error: /no shell/ },
    { with: { user: "" }, want: (r) => !/User=/.test(r.text) && /runs as root/.test(r.note) },
    { with: { user: "a b" }, error: /no name for a user/ },
  ],
  "ssh-config": [ // ssh_config(5)
    { want: "Host shop\n    HostName 203.0.113.10\n    User deploy\n    IdentityFile ~/.ssh/id_ed25519\n    IdentitiesOnly yes\n    LocalForward 5433 localhost:5432\n    ServerAliveInterval 60\n    ServerAliveCountMax 3\n" },
    { with: { port: "2222", key: "", tunnel: "", alive: false, jump: "gate" }, want: "Host shop\n    HostName 203.0.113.10\n    User deploy\n    Port 2222\n    ProxyJump gate\n" },
    { with: { tunnel: "5433" }, error: /like 5433 localhost:5432/ },
    { with: { name: "*" }, error: /stand for several/ },
    { with: { host: "https://example.com" }, error: /without https/ },
    { with: { key: "~/my keys/shop" }, want: (r) => r.node.props.children.props.list[0][1] === "ssh-keygen -t ed25519 -f ~/'my keys/shop'" },
    { with: { host: "" }, error: /address of the server/ },
  ],
  // ── Requests ──
  // Compared with what curl 8 sends to a server on this machine: 24 commands, and the code from them run in node and python
  "curl-converter": [
    { in: "curl https://api.example.com/v1/orders \\\n -H 'Authorization: Bearer tk_test_123' --json '{\"tea\": \"Assam\", \"bags\": 2}'", want: has("await fetch(\"https://api.example.com/v1/orders\"", "method: \"POST\"", "Authorization: \"Bearer tk_test_123\"", "\"Content-Type\": \"application/json\"", "Accept: \"application/json\"", "tea: \"Assam\"") },
    { in: "curl example.com/f -d a=1 -d 'b=x y' --data-urlencode 'c=& (1)'", with: { to: "http" }, want: "POST /f HTTP/1.1\nHost: example.com\nAccept: */*\nContent-Type: application/x-www-form-urlencoded\nContent-Length: 23\n\na=1&b=x y&c=%26+%281%29" },
    { in: "curl -G 'https://example.com/s?x=1#top' -d q=tea -u ada:se:cret", with: { to: "http" }, want: "GET /s?x=1&q=tea HTTP/1.1\nHost: example.com\nAuthorization: Basic YWRhOnNlOmNyZXQ=\nAccept: */*\n\n" },
    { in: "curl -XPUT -d '{\"ok\":true,\"no\":null}' -H 'Content-Type: application/json' https://example.com", with: { to: "python" }, want: has("requests.put(", "\"ok\": True,", "\"no\": None,") },
    { in: "curl https://example.com -d $'it\\'s\\n$5'", with: { to: "php" }, want: has('CURLOPT_POSTFIELDS => "it\'s\\n\\$5"') },
    { in: "curl ^\"https://example.com/?a=1^&b=2^\" ^\n  --data-raw ^\"^{^\\^\"a^\\^\":1^}^\"", with: { to: "http" }, want: has("POST /?a=1&b=2 HTTP/1.1", "\n\n{\"a\":1}") }, // as the browser copies it for cmd
    { in: "wget https://example.com", error: /starts with curl/ },
    { in: "curl -d a=1 -F b=2 https://example.com", error: /can't be used together/ },
    { in: "curl -H 'A: b", error: /never closed/ },
  ],
  "fetch-to-curl": [
    { in: "const res = await fetch(\"https://api.example.com/v1/orders\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\", Authorization: `Bearer ${token}` }, body: JSON.stringify({ tea: \"Assam\", bags: 2 }), });", want: "curl https://api.example.com/v1/orders \\\n  -L \\\n  -H 'Content-Type: application/json' \\\n  -H \"Authorization: Bearer ${TOKEN}\" \\\n  --data-raw '{\"tea\":\"Assam\",\"bags\":2}'\n" },
    { in: "fetch('https://example.com/a b', { method: 'delete', redirect: 'manual' })", with: { one: true }, want: "curl 'https://example.com/a b' -X DELETE\n" },
    { in: "fetch(\"https://example.com\", { method: \"POST\", body: new URLSearchParams({ q: \"it's 5 & more\" }) })", want: has("--data-raw q=it%27s+5+%26+more", "application/x-www-form-urlencoded") },
    { in: "const id = 5;\nconst kind = 'green';\nfetch(`https://a.example/${id}/${kind}`, { method: 'POST', body: JSON.stringify({ id, name: userName, note: `for ${who}` }) })", want: (r) => has("curl https://a.example/5/green ", '--data-raw "{\\"id\\":5,\\"name\\":${USER_NAME},\\"note\\":\\"for ${WHO}\\"}"')(r) && /^Set USER_NAME and WHO in .*USER_NAME stands for JSON.*'"Ada"'/.test(r.note) },
    { in: "axios.get('x')", error: /no fetch\( in it/ },
    { in: "fetch(\"https://example.com\", options)", error: /settings.*name/ },
    { in: "fetch(\"https://example.com\", { headers: { \"a\": \"b }", error: /not closed.*line 1/ },
  ],
  // ── Time ──
  "epoch-time": [
    { with: { what: "number", number: "1700000000" }, want: (r) => r.rows[1][1] === "Tue, 14 Nov 2023, 22:13:20 UTC" && r.rows[2][1] === "2023-11-14T22:13:20Z" && r.rows[5][1] === "Day 318, week 46" },
    { with: { what: "number", number: "1700000000123" }, want: (r) => r.big.value === "1700000000" && /milliseconds/.test(r.big.note) && r.rows[2][1] === "2023-11-14T22:13:20.123Z" },
    { with: { what: "date", date: "2038-01-19T03:15", zone: "utc" }, want: (r) => r.big.value === "2147483700" && /32 bits/.test(r.note) },
    { with: { what: "date", date: "2021-01-03T12:00", zone: "utc" }, want: (r) => r.rows[5][1] === "Day 3, week 53 of 2020" }, // ISO 8601 weeks
    { with: { what: "number", number: "-61141392000" }, want: (r) => r.rows[2][1] === "0032-07-04T00:00:00Z" && r.rows[5][1] === "Day 186, week 27" }, // python: date(32, 7, 4).isocalendar()
    { do: async (page, { assert }) => { // it runs, and holds still when it should
      const value = page.locator(".cd-clock .tl-big-value"), read = async () => Number(await value.textContent());
      const a = await read(); assert.ok(Math.abs(a - Date.now() / 1000) < 3); await page.waitForTimeout(1300); assert.ok((await read()) > a);
      await press(page, "Hold it"); const b = await read(); await page.waitForTimeout(1300); assert.equal(await read(), b);
    } },
    { with: { what: "number", number: "tomorrow" }, error: /no number/ },
  ],
  "iso-duration": [
    { want: (r) => r.big.value === "P1DT2H30M" && r.rows[0][1] === "95,400" && r.rows.at(-1)[1] === "Mon, 1 Feb 2027, 11:30" },
    { with: { span: "1h 5 min and 7s" }, want: "PT1H5M7S" }, { with: { span: "26:30:00" }, want: (r) => r.rows[3][1] === "P1DT2H30M" }, { with: { span: "P2W" }, want: (r) => r.rows[0][1] === "1,209,600" },
    { with: { span: "P1M" }, want: (r) => r.rows.at(-1)[1] === "Sun, 28 Feb 2027, 09:00" }, // the 31st does not exist there
    { with: { span: "-PT15M" }, want: (r) => r.rows.at(-1)[1] === "Sun, 31 Jan 2027, 08:45" },
    { with: { span: "90s" }, want: (r) => r.rows[2][1] === "0:01:30" && r.rows.at(-1)[1] === "Sun, 31 Jan 2027, 09:01:30" },
    { with: { span: "500 ms" }, want: (r) => r.big.value === "PT0.5S" && r.rows[1][1] === "0.000139" && r.rows[2][1] === "0:00:00.5" },
    { with: { span: "1h30" }, want: "PT1H30M" }, { with: { span: "2 min 5" }, want: "PT2M5S" },
    { with: { span: "P1D2H" }, error: /there has to be a T/ }, { with: { span: "PT" }, error: /After the T/ }, { with: { span: "3 bananas" }, error: /can't be read/ },
  ],
  "date-format": [ // against strftime of python, format of Day.js and ToString of .NET, 1,500 patterns
    { with: { lang: "java", pattern: "yyyy-MM-dd'T'HH:mm 'o''clock'" }, want: (r) => r.big.value === "2027-03-05T14:07 o'clock" && r.rows[1][1] === "%Y-%m-%dT%H:%M o'clock" },
    { with: { lang: "strf", pattern: "%A, %-d %B %Y, %-I:%M %p" }, want: (r) => r.big.value === "Friday, 5 March 2027, 2:07 PM" && r.rows.some(([, x]) => x === "dddd, D MMMM YYYY, h:mm A") && r.rows.some(([, x]) => x === "l, j F Y, g:i A") && r.rows.some(([, x]) => x === "Monday, 2 January 2006, 3:04 PM") },
    { with: { lang: "go", pattern: "02.01.06 15:04" }, want: "05.03.27 14:07" },
    { with: { lang: "strf", pattern: "%j" }, want: (r) => r.big.value === "064" && /PHP.*no sign for day of the year/.test(r.note) },
    { with: { lang: "dayjs", pattern: "yyyy-MM" }, error: /You probably mean YYYY/ },
    { with: { lang: "php", pattern: "l, jS F Y, N, T" }, want: (r) => r.big.value === "Friday, 5th March 2027, 5, UTC" },
    { with: { lang: "strf", pattern: "%e|%u|%w|%G-W%V|%Z", when: "2027-01-01T00:00" }, want: " 1|5|5|2026-W53|UTC" }, // python on Linux
    { with: { lang: "go", pattern: "Jan _2 15:04 MST" }, want: "Mar  5 14:07 UTC" }, // time.Stamp
    { with: { lang: "java", pattern: "uuuu-MM-dd" }, want: "2027-03-05" },
    { with: { lang: "java", pattern: "YYYY-MM-dd" }, error: /wrong around New Year.*yyyy/ },
    { with: { lang: "java", pattern: "yyyy-mm-dd" }, want: (r) => /are minutes here/.test(r.note) },
    { with: { lang: "strf", pattern: "Room 1, %d" }, want: (r) => /Go: no sign for a text that looks like/.test(r.note) },
  ],
  // ── Numbers ──
  "number-bases": [{ do: async (page, { assert }) => {
    const { readWhole, inBase, bitsOf, signed } = await import("../../src/tools/kits/code/bases.js");
    assert.equal(readWhole("0xCA_FE"), 51966n); assert.equal(readWhole("-1010", 2), -10n); assert.equal(inBase(readWhole("zz", 36), 10), "1295"); assert.equal(bitsOf(-1n, 8), "11111111"); assert.equal(signed(200n, 8), -56n);
    assert.throws(() => readWhole("102", 2), /no digit in base 2/); assert.throws(() => readWhole("1.5"), /Only whole numbers/);
    const field = page.getByLabel("Number", { exact: true }); await field.fill("255");
    await page.getByRole("button", { name: "Bit 8", exact: true }).click(); assert.equal(await field.inputValue(), "511");
    await press(page, "Add 1"); assert.equal(await field.inputValue(), "512");
    await field.fill("70000"); await page.getByText("It needs more than 16 bits").waitFor();
    await field.fill("twelve"); await page.getByText("is no digit in base 10").waitFor();
  } }],
  "bitwise": [
    { want: (r) => r.big.value === "10" && r.rows[2][1] === "0000 1010" }, // 11001010 & 00001111
    { with: { a: "0xFF", op: "xor", b: "0b1010" }, want: "245" }, { with: { a: "-16", op: "sar", by: "2" }, want: (r) => r.big.value === "252" && r.rows[0][1] === "-4" }, { with: { a: "0x81", op: "rol", by: "1" }, want: "3" },
    { with: { op: "not", a: "0", w: "64" }, want: "18446744073709551615" },
    { with: { a: "300" }, error: /more than 8 bits/ }, { with: { op: "shl", by: "9" }, error: /less than 8/ }, { with: { a: "2.5" }, error: /whole numbers/ },
  ],
  "floating-point": [{ do: async (page, { assert }) => { // 18,000 numbers were compared with struct and Decimal of python
    const { toBits, fromBits, shortest, isExact } = await import("../../src/tools/kits/code/bases.js");
    assert.equal(toBits(0.1, 32).toString(16), "3dcccccd"); assert.equal(fromBits(0x3dcccccdn, 32).exact, "0.100000001490116119384765625"); assert.equal(toBits(65504, 16).toString(16), "7bff"); assert.equal(shortest(toBits(1 / 3, 16), 16), "0.3333"); assert.equal(fromBits(1n, 16).exact, "0.000000059604644775390625");
    assert.ok(isExact("0.50", "0.5")); assert.ok(!isExact("0.1", fromBits(toBits(0.1, 64), 64).exact));
    await page.getByText("0.100000001490116119384765625", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Bit 31", exact: true }).click(); await page.getByText("-0.100000001490116119384765625", { exact: true }).waitFor();
    await page.getByLabel("Number", { exact: true }).fill("0.5"); await page.getByText("This number fits exactly.").waitFor();
    await page.getByLabel("Number", { exact: true }).fill("half"); await page.getByText("is no number").waitFor();
  } }],
  // ── Networks ──
  // 9,500 addresses, networks and lists were compared with the module ipaddress of python
  "subnet-calculator": [
    { want: (r) => r.big.value === "192.168.10.64/26" && r.rows[0][1] === "192.168.10.65" && r.rows[1][1] === "192.168.10.126" && r.rows[2][1] === "192.168.10.127" && r.rows[3][1] === "255.255.255.192" && /^62 /.test(r.big.note) },
    { with: { net: "10.1.2.3 255.255.0.0" }, want: "10.1.0.0/16" }, { with: { net: "10.0.0.1/31" }, want: (r) => /^2 addresses/.test(r.big.note) }, // RFC 3021
    { with: { net: "10.0.0.0/24", split: "/26" }, want: (r) => r.table.rows.length === 4 && r.table.rows[3].join() === "10.0.0.192/26,10.0.0.193,10.0.0.254" },
    { with: { net: "2001:db8:1::5/48" }, want: "2001:db8:1::/48" },
    // the IANA registries of special addresses
    ...[["192.168.1.0/24", /^Private/], ["10.0.0.0/7", /^Several kinds, 10\.0\.0\.0\/8 in it is private/], ["0.0.0.0/0", /^Several kinds/], ["8.8.8.0/24", /^Public$/], ["192.0.0.8/32", /protocols/], ["100::5/64", /Thrown away/], ["5f00::1/128", /Segment routing/], ["2606:4700::/32", /^Public$/], ["6000::/3", /^Not given out$/]].map(([net, kind]) => ({ with: { net }, want: (r) => kind.test(r.rows.at(-1)[1]) })),
    { with: { net: "192.168.1.300/24" }, error: /no address/ }, { with: { net: "10.0.0.1/33" }, error: /up to 32/ }, { with: { net: "10.0.0.1 255.0.255.0" }, error: /ones first/ }, { with: { net: "10.0.0.0/24", split: "/20" }, error: /from 25 to 32/ },
  ],
  "cidr-merge": [
    { in: "192.168.0.0 - 192.168.0.130", want: "192.168.0.0/25\n192.168.0.128/31\n192.168.0.130/32\n" },
    { in: "10.0.1.0/24, 10.0.0.0/24\n10.0.0.77 # inside", want: "10.0.0.0/23\n" }, { in: "2001:db8::/33\n2001:db8:8000::/33", want: "2001:db8::/32\n" },
    { in: "10.0.0.9 - 10.0.0.1", error: /end is before the start/ }, { in: "tea", error: /no address/ },
  ],
  "ipv6-address": [ // RFC 5952, 4
    { want: "2001:db8::8:800:200c:417a" }, { with: { ip: "2001:db8:0:1:1:1:1:1" }, want: "2001:db8:0:1:1:1:1:1" }, { with: { ip: "2001:0:0:1:0:0:0:1" }, want: "2001:0:0:1::1" }, { with: { ip: "2001:db8:0:0:1:0:0:1" }, want: "2001:db8::1:0:0:1" }, { with: { ip: "::ffff:c000:0201" }, want: "::ffff:192.0.2.1" },
    { with: { ip: "[fe80::3e22:fbff:fe4a:910e%eth0]" }, want: (r) => r.rows.some(([, v]) => v === "3c:22:fb:4a:91:0e") },
    { with: { ip: "1:2:3" }, error: /no address/ }, { with: { ip: "1::2::3" }, error: /no address/ },
  ],
  "mac-address": [
    { want: (r) => r.big.value === "3c:22:fb:4a:91:0e" && r.rows[1][1] === "3c22.fb4a.910e" && r.rows.at(-1)[1] === "fe80::3e22:fbff:fe4a:910e" }, // RFC 4291, appendix A
    { with: { mac: "01005e0000fb" }, want: (r) => /Multicast/.test(r.big.note) },
    { with: { from: "new" }, want: (r) => /^[0-9a-f][26ae](:[0-9a-f]{2}){5}$/.test(r.big.value) },
    { with: { mac: "3c:22:fb" }, error: /this one has 6/ }, { with: { mac: "zz:22:fb:4a:91:0e" }, error: /only the digits/ },
  ],
  // ── To look up ──
  "http-status": [{ do: async (page, { assert }) => {
    const { STATUS, MIME, PORTS } = await import("../../src/tools/kits/code/ref-web.js"), { STATUS_CODES } = await import("node:http");
    // the names node has, apart from the three that RFC 9110 changed
    for (const s of STATUS) if (!["413", "418", "422"].includes(s.code) && s.group !== "Not in the standard") assert.equal(s.name, STATUS_CODES[s.code]);
    assert.equal(new Set(STATUS.map((s) => s.code)).size, STATUS.length); assert.ok(MIME.length > 80 && PORTS.length > 75);
    const field = page.getByLabel("Search", { exact: true }); await field.fill("429"); await page.getByRole("heading", { name: "Too Many Requests" }).waitFor(); assert.equal(await page.locator(".cd-ref li").count(), 1);
    await field.fill("qwertz"); await page.getByText("No such code.").waitFor();
    // what people type when they don't know the number
    const { findIn, unused } = await import("../../src/tools/kits/code/ref-find.js"), first = (list, q) => findIn(list, q).list[0]?.code;
    assert.deepEqual(unused(), []);
    for (const [q, code] of [["too many requests", "429"], ["rate limit", "429"], ["not logged in", "401"], ["permission denied", "403"], ["payload too large", "413"], ["maintenance", "503"], ["cloudflare down", "521"]]) assert.equal(first(STATUS, q), code, q);
    for (const [q, code] of [["remote desktop", "3389"], ["mssql", "1433"], ["jupyter", "8888"], ["ftp", "21"]]) assert.equal(first(PORTS, q), code, q);
    assert.equal(first(MIME, "upload"), "form with files");
    const { GIT, SQL, VIM } = await import("../../src/tools/kits/code/ref-tools.js");
    for (const [list, q, name] of [[GIT, "undo last commit", /^Undo the last commit, keep/], [GIT, "discard changes", /^Throw away/], [GIT, "unstage", /out of the choice/], [GIT, "squash", /one commit out of/], [VIM, "exit", /quit/i], [VIM, "yank", /^Copy a line/], [SQL, "upsert", /^Add or change/], [SQL, "duplicates", /oubles/]]) assert.match(findIn(list, q).list[0]?.name ?? "", name, q);
    await field.fill(""); await page.getByRole("radio", { name: "3xx Look elsewhere" }).click(); assert.equal(await page.locator(".cd-ref li").count(), 8);
  } }],
  "mime-types": [{ do: async (page, { assert }) => {
    const field = page.getByLabel("Search", { exact: true }); await field.fill("webp"); assert.match(await page.locator(".cd-ref li").first().innerText(), /image\/webp/);
    await field.fill("ttf"); assert.match(await page.locator(".cd-ref li").first().innerText(), /font\/ttf/); await field.fill("teapot"); await page.getByText("Not in the list.").waitFor();
  } }],
  "port-numbers": [{ do: async (page, { assert }) => {
    const field = page.getByLabel("Search", { exact: true }); await field.fill("5432"); assert.match(await page.locator(".cd-ref li").first().innerText(), /PostgreSQL/); await field.fill("vpn"); assert.match(await page.locator(".cd-ref").innerText(), /51820/); await field.fill("99999"); await page.getByText("Not in the list.").waitFor();
  } }],
  "git-commands": [{ do: async (page, { assert }) => {
    const { GIT } = await import("../../src/tools/kits/code/ref-tools.js"), { execFileSync } = await import("node:child_process");
    const real = new Set(execFileSync("git", ["--list-cmds=main"], { timeout: 10000 }).toString().split("\n")); for (const g of GIT) assert.ok(real.has(g.code.split(" ")[1]), g.code);
    const field = page.getByLabel("Search", { exact: true }); await field.fill("undo last commit"); assert.match(await page.locator(".cd-ref").innerText(), /git reset --soft HEAD~1/); assert.equal(await page.getByLabel("Throws something away").count(), 1); await field.fill("svn"); await page.getByText("Nothing found.").waitFor();
  } }],
  "vim-keys": [{ do: async (page, { assert }) => { const field = page.getByLabel("Search", { exact: true }); await field.fill("quit"); assert.match(await page.locator(".cd-ref").innerText(), /:wq/); await field.fill("emacs"); await page.getByText("Nothing found.").waitFor(); } }],
  "sql-cheat-sheet": [{ do: async (page, { assert }) => { const field = page.getByLabel("Search", { exact: true }); await field.fill("running sum"); assert.match(await page.locator(".cd-ref").innerText(), /SUM\(total\) OVER \(ORDER BY day\)/); await field.fill("mongo"); await page.getByText("Nothing found.").waitFor(); } }],
  // ── To try ──
  "chmod-calculator": [{ do: async (page, { assert }) => { // all 4,096 modes were compared with stat.filemode of python
    const { readMode, letters, symbolic, umaskFor } = await import("../../src/tools/kits/code/modes.js");
    assert.equal(letters(0o755), "rwxr-xr-x"); assert.equal(letters(0o4750), "rwsr-x---"); assert.equal(letters(0o1777), "rwxrwxrwt"); assert.equal(letters(0o2644), "rw-r-Sr--"); assert.equal(symbolic(0o755), "u=rwx,go=rx");
    assert.equal(readMode("-rw-r--r--"), 0o644); assert.equal(readMode("u+x,go-r", 0o644), 0o700); assert.equal(readMode("a=r", 0o777), 0o444); assert.equal(readMode("+w", 0o444), 0o644); assert.equal(readMode("+x", 0o644), 0o755); assert.equal(readMode("a+w", 0o444), 0o666); // + without a letter keeps to the umask assert.equal(umaskFor(0o755, true), "022"); assert.equal(umaskFor(0o755, false), null);
    await page.getByRole("button", { name: "Everybody else: run", exact: true }).click(); await page.getByText("754", { exact: true }).waitFor(); await page.getByText("chmod 754 file").waitFor();
    const field = page.getByLabel("Type it instead"); await field.fill("o+w"); await page.getByText("Everybody on this machine can change it").waitFor(); await field.fill("789"); await page.getByText("Each digit goes from 0 to 7").waitFor();
  } }],
  "keyboard-codes": [{ do: async (page, { assert }) => {
    const box = page.getByLabel("Press keys here"); await box.press("Control+k"); const all = await page.locator("main").innerText();
    assert.match(all, /KeyK/); assert.match(all, /75/); await page.getByText('event.ctrlKey && event.key === "k"').waitFor(); assert.equal(await page.getByRole("dialog").count(), 0); await box.press("Space"); assert.match(await page.locator(".cd-keyboard").innerText(), /Space/); await box.press("ArrowLeft"); assert.match(await page.locator("main").innerText(), /37/);
    // the drawn keys say what the real ones say: every key pressed here, in the layout of Playwright
    const { ALL, keyOf, modifierOf } = await import("../../src/tools/kits/code/keys.js"), key = (name) => page.locator(".cd-board").getByRole("button", { name, exact: true }).first();
    await page.evaluate(() => { window.__seen = []; window.addEventListener("keydown", (e) => window.__seen.push([e.key, e.code, e.keyCode, e.location]), true); });
    for (const [code] of ALL) { await box.focus(); await page.keyboard.press(code); } await box.focus(); await page.keyboard.down("ShiftLeft"); for (const [code] of ALL) if (!modifierOf(code) && !/^F\d|Tab|Escape/.test(code)) await page.keyboard.press(code); await page.keyboard.up("ShiftLeft");
    const seen = await page.evaluate(() => window.__seen), mine = [...ALL.map(([c]) => keyOf(c)), keyOf("ShiftLeft", ["shiftKey"]), ...ALL.filter(([c]) => !modifierOf(c) && !/^F\d|Tab|Escape/.test(c)).map(([c]) => keyOf(c, ["shiftKey"]))].map((k) => [k.key, k.code, k.which, k.place]);
    assert.deepEqual(seen, mine); await page.getByText(`${ALL.length} of ${ALL.length} keys tried.`).waitFor();
    await key("Ctrl").click(); await key("S").click(); await page.getByText('event.ctrlKey && event.key === "s"').waitFor(); await key("Shift").click(); await key("7").click(); assert.match(await page.locator(".cd-keyboard label").innerText(), /&/);
  } }],
  "html-playground": [{ expect: /tea is not defined|A loop without an end|example\.com|Content Security Policy/, do: async (page, { assert }) => {
    const { pageOf, frameOf } = await import("../../src/tools/kits/code/playground.js");
    assert.match(pageOf({ html: "<p>x</p>", css: "", js: "a('</script>')" }), /a\('<\\\/script>'\)/); assert.match(frameOf({ html: "", css: "", js: "" }), /default-src 'none'/); assert.ok(!frameOf({ html: "", css: "", js: "" }, { net: true }).includes("default-src"));
    const box = page.locator("iframe.cd-frame"), inside = page.frameLocator("iframe.cd-frame"); assert.equal(await box.getAttribute("sandbox"), "allow-scripts allow-forms");
    await inside.getByRole("button", { name: "Start" }).click(); await page.getByText("Started with 180 seconds").waitFor();
    await page.getByRole("radio", { name: "JavaScript" }).click(); const code = page.getByLabel("JavaScript", { exact: true }).last();
    await code.fill("console.log({ a: [1, 'b'] });\ntry { parent.document.title; } catch (e) { console.warn('shut', e.name); }\nfetch('https://example.com').catch(() => console.warn('no net'));\ntea();");
    await page.getByText("The script waits for Run.").waitFor(); await press(page, "Run");
    const say = page.locator(".cd-console"), gone = page.locator(".cd-gone"); for (const t of ['{ "a": [ 1, "b" ] }', "shut SecurityError", "no net", /tea.*\(line 4\)/]) await say.getByText(t).waitFor();
    // no windows and no storage of the site, but nothing breaks for want of them
    await code.fill("alert('hi'); console.log(prompt('name', 'Ada')); localStorage.a = 1; console.log('kept', localStorage.getItem('a'))"); await press(page, "Run"); for (const t of ["alert: hi", "Ada", "kept 1"]) await say.getByText(t, { exact: true }).waitFor();
    // it stays where it is, and a loop without an end is stopped
    await code.fill("document.body.innerHTML = '<a href=\"https://example.com/\">out</a>'"); await press(page, "Run"); await inside.getByText("out").click(); await say.getByText(/This link leads to/).waitFor();
    await code.fill("document.body.innerHTML = '<form><button>send</button></form>'; document.forms[0].addEventListener('submit', (e) => { e.preventDefault(); console.log('heard'); })"); await press(page, "Run"); await inside.getByText("send").click(); await say.getByText("heard").waitFor(); // needs allow-forms
    await code.fill("location = 'data:text/plain,elsewhere'"); await press(page, "Run"); await page.waitForTimeout(2500); assert.ok(await gone.count() || await inside.locator("body").innerText() !== "elsewhere");
    await code.fill("let n = 0;\nwhile (true) { n += 1; }"); await press(page, "Run"); await gone.getByText(/line 2 ran for three seconds/).waitFor({ timeout: 15000 });
    await code.fill("setInterval(() => console.log('tick'), 50)"); assert.equal(await gone.count(), 0); await say.getByText("The script waits for Run.").waitFor(); await press(page, "Run"); await say.getByText("tick").first().waitFor(); await press(page, "Stop"); await gone.getByText("Stopped").waitFor();
    await code.focus(); await page.keyboard.press("Tab"); assert.match(await code.inputValue(), /  /); await page.keyboard.press("Escape"); await page.keyboard.press("Tab"); assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), "Run"); // nobody is caught in the field
    // scripts in the HTML wait as well
    await page.getByRole("radio", { name: "HTML" }).click(); await page.getByLabel("HTML", { exact: true }).last().fill("<b>calm</b><script>document.body.append('ran')</script>"); await inside.getByText("calm").waitFor(); assert.equal(await page.locator("iframe.cd-frame").getAttribute("sandbox"), ""); assert.equal(await inside.locator("body").innerText(), "calm");
    await press(page, "Run"); await inside.getByText("ran").waitFor();
    const { guardLoops } = await import("../../src/tools/kits/code/loops.js");
    for (const [a, b] of [["for (let i = 0; i < 3; i++) x()", "for (let i = 0;__round(1)&&( i < 3); i++) x()"], ["do x(); while (y)", "do x(); while (__round(1)&&(y))"], ["for (;;) x()", "for (;__round(1);) x()"], ["// while (a)\n'for (;;)'; /while (/.test(s)", "// while (a)\n'for (;;)'; /while (/.test(s)"], ["for (const a of b) c()", "for (const a of b) c()"]]) assert.equal(guardLoops(a), b);
  } }],
  "code-picture": [{ do: async (page, { assert }) => {
    const size = () => page.locator(".cd-shot canvas").evaluate((c) => [c.width, c.height]); const [w, h] = await size(); assert.ok(w > 900 && h > 600, `${w} ${h}`);
    await page.getByRole("radio", { name: "1x" }).click(); await page.waitForTimeout(300); const [w1] = await size(); assert.ok(Math.abs(w / 2 - w1) < 2);
    const wait = page.waitForEvent("download"); await press(page, "Download the picture"); assert.equal((await wait).suggestedFilename(), "steep.js.png");
    await page.getByLabel("Code", { exact: true }).fill(""); await page.getByText("Paste some code and it becomes").waitFor();
  } }],
  // ── Weigh and describe ──
  "css-specificity": [ // Selectors 4, 17: the examples there
    { in: "UL OL LI.red\n#s12:not(FOO)\n.foo :is(.bar, #baz)\nH1 + *[REL=up]\n:nth-child(even of li.a, .b)\n:where(#a) b\n*", want: (r) => r.table.rows.map((x) => x.slice(1).join("")).join(" ") === "013 101 110 011 021 001 000" },
    { in: "a, .b { color: red }\np::first-line, a:before", want: (r) => r.table.rows.map((x) => x.slice(1).join("")).join(" ") === "001 010 002 002" },
    { in: "::view-transition-group(*)\n::view-transition-group(card)\n::part(x)", want: (r) => r.table.rows.map((x) => x.slice(1).join("")).join(" ") === "000 001 001" }, // css-view-transitions 1
    { in: ".a > { }", want: (r) => r.table.rows.length === 1 }, { in: "a:not(.b", error: /not closed/ }, { in: "a..b", error: /can't be read/ },
  ],
  "env-check": [ // read like parseEnv of node: 20,000 random files
    { in: "A=1\nexport B=\"x y\" # note\nA=2\nC=\nD=#ff0000", with: { out: "json" }, want: (r) => r.text === "{\n  \"A\": \"2\",\n  \"B\": \"x y\",\n  \"C\": \"\",\n  \"D\": \"\"\n}\n" && finds("warn", /A is there twice/)(r) && finds("bad", /cuts the value off.*D/)(r) && finds("info", /1 value is empty|2 values are empty/)(r) },
    { in: "A=1\nB=2", second: "A=\nC=", want: (r) => r.text === "A=\nB=\n" && finds("bad", /missing.*C/)(r) && finds("warn", /not in the example.*B/)(r) },
    { in: "A=1", second: "A=github" + "_pat_" + "a1B2".repeat(8) + "\nB=postgres://app:h4rdToGuess@db.example.com/app" + "\nC=postgres://user:password@db/app\nD=postgres://app:whatever1@localhost/app", want: finds("bad", /real key.*A, B\./) },
    { in: "Z=it's\nA=a b", with: { out: "tidy" }, want: "A='a b'\nZ=\"it's\"\n" },
    { in: "tea", error: /no line like NAME=value/ },
  ],
  "json-to-types": [
    { in: "[{\"id\":1,\"price\":4.0,\"tags\":[\"a\"]},{\"id\":2,\"price\":5,\"class\":null,\"tags\":[]}]", with: { name: "Teas" }, want: "export type Teas = Tea[];\n\nexport interface Tea {\n  id: number;\n  price: number;\n  tags: string[];\n  class?: unknown;\n}\n" },
    { in: "{\"class\":1.0,\"userId\":\"x\",\"at\":\"2026-12-30T09:15:00Z\"}", with: { to: "python", name: "User" }, want: "from datetime import datetime\n\nfrom pydantic import BaseModel, Field\n\n\nclass User(BaseModel):\n    class_: float = Field(alias=\"class\")\n    user_id: str = Field(alias=\"userId\")\n    at: datetime\n" },
    { in: "{\"id\":7,\"box\":{\"w\":1.5}}", with: { to: "go", name: "order" }, want: "package main\n\ntype Order struct {\n\tID  int64 `json:\"id\"`\n\tBox Box2  `json:\"box\"`\n}\n\ntype Box2 struct {\n\tW float64 `json:\"w\"`\n}\n" },
    { in: "{\"a\":{\"x\":1},\"b\":{\"x\":2}}", with: { to: "zod", name: "Pair" }, want: has("const aSchema", "b: aSchema,") }, // equal ones are written once
    { in: "{\"a\":1,}", error: /not JSON yet/ }, { in: "42", error: /object.*or a list/ },
  ],
};
