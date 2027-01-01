import assert from "node:assert/strict";
import privacy from "../../src/tools/catalog/privacy.js";
import { IBANS, lengthOfIban } from "../../src/tools/kits/privacy/checks.js";
import { PINS_LEFT, easyPin } from "../../src/tools/kits/privacy/passwords.js";
import { WORDS } from "../../src/tools/kits/privacy/words.js";
// A function in `want` may be made of asserts alone.

const PLAIN = { length: 64, upper: false, digits: false, signs: false };
const all = (r) => JSON.stringify(r);
const has = (...parts) => (r) => { const s = all(r); for (const p of parts) assert.ok(s.includes(JSON.stringify(p).slice(1, -1)), `${p} is missing in ${s.slice(0, 400)}`); };
const big = (v, ...more) => (r) => { assert.equal(r.big.value, v); has(...more)(r); };
const put = (page, ...files) => page.locator(".tl-page input[type=file]").first().setInputFiles(files.map(([name, body, mimeType = ""]) => ({ name, mimeType, buffer: Buffer.from(body) })));
const go = (page, name) => page.getByRole("button", { name, exact: true }).click();
const password = (page, ...words) => (async () => { const list = page.locator(".tl-page input[autocomplete][type=password], .tl-page .tl-eye input"); for (const [i, w] of words.entries()) await list.nth(i).fill(w); })();

// ── Nothing gets out ─────────────────────────────────────────────
// Types a mark into every field and opens a file with it, then looks for it in all
// places where a page can keep or send something.
const MARK = "Zq7marker4Tx";
const NO_WORDS = ["password-generator", "pin-generator", "key-pair-generator", "browser-info", "test-card-numbers"];
// long enough that a browser which changes one colour in a thousand would destroy it
const LONG = "Geheim, 世界. ".repeat(200).trim();
const silent = async (page, { assert: is }) => {
  const said = [];
  page.on("console", (m) => said.push(`console: ${m.text()}`));
  page.on("request", (r) => { if (!r.url().startsWith("blob:")) said.push(`request: ${r.url()} ${r.postData() ?? ""}`); });
  // The page stands before its tool has loaded. Without this wait nothing is typed, and the test would always pass.
  const bare = NO_WORDS.some((s) => page.url().endsWith(`/${s}`));
  if (!bare) await page.locator(".tl-page textarea, .tl-page input:not([type=range])").first().waitFor({ state: "attached" });
  const file = page.locator(".tl-page input[type=file]").first(); let typed = 0;
  if (await file.count()) {
    typed += 1;
    const picture = /image/.test(await file.getAttribute("accept") ?? "");
    if (picture) await file.setInputFiles({ name: `${MARK}.png`, mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
    else await file.setInputFiles([1, 2].map((n) => ({ name: `${MARK}-${n}.txt`, mimeType: "text/plain", buffer: Buffer.from(`${MARK} inside`) })).slice(0, (await file.getAttribute("multiple")) === null ? 1 : 2));
    await page.waitForTimeout(300);
  }
  const dice = page.getByRole("radio", { name: "Real dice" }); if (await dice.count()) await dice.click(); // its field for words comes after this
  const fields = page.locator(".tl-page textarea:not([readonly]), .tl-page input[type=text], .tl-page input[type=password], .tl-page input:not([type])");
  for (let i = 0; i < await fields.count(); i++) if (await fields.nth(i).isVisible() && await fields.nth(i).isEditable()) { await fields.nth(i).fill(MARK); typed += (await fields.nth(i).inputValue()).includes(MARK); }
  is.ok(typed || bare, "nothing was typed, so this shows nothing");
  const act = page.locator(".tl-page .tl-actions .ant-btn-primary").first();
  if (await act.count() && await act.isEnabled({ timeout: 500 }).catch(() => false) && !/Download|Copy|clipboard/.test(await act.innerText({ timeout: 500 }).catch(() => "Copy"))) await act.click();
  await page.waitForTimeout(900);
  const look = () => page.evaluate(async () => {
    const out = { address: location.href, title: document.title, state: JSON.stringify(history.state), name: window.name, cookies: document.cookie, local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }) };
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      for (const store of db.objectStoreNames) {
        const rows = await new Promise((ok, no) => { const r = db.transaction(store).objectStore(store).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
        const flat = async (v) => (v instanceof Blob ? `${v.name} ${await v.text()}` : v && typeof v === "object" ? (await Promise.all(Object.values(v).map(flat))).join(" ") : String(v));
        out[`${name}/${store}`] = (await Promise.all(rows.map(flat))).join(" ");
      }
      db.close();
    }
    for (const key of await caches.keys()) out[`cache ${key}`] = (await (await caches.open(key)).keys()).map((r) => r.url).join(" ");
    return out;
  });
  for (const when of ["while it is open", "after leaving"]) {
    for (const [where, text] of Object.entries(await look())) is.ok(!String(text).includes(MARK), `${when}, the text is in ${where}`);
    if (when === "while it is open") { await page.evaluate(() => scrollTo(0, 0)); await page.locator('a[href="/tools"]').first().click(); await page.waitForURL(/\/tools$/); await page.waitForTimeout(700); }
  }
  for (const s of said) is.ok(!s.includes(MARK), `the text is in a ${s.slice(0, 80)}`);
};

const MAIL = `Received: from mx.example.org (mx.example.org [203.0.113.9]) by inbox.example.org with ESMTPS id a1; Mon, 27 May 2024 09:41:12 +0000
Received: from bad.example (bad.example [198.51.100.7])
\tby mx.example.org with SMTP; Mon, 27 May 2024 09:41:08 +0000
Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=bad.example; dkim=none; dmarc=fail header.from=bank.example
From: "Your bank" <service@bank.example>
Reply-To: money@bad.example
Subject: =?ISO-8859-1?Q?Gr=FC=DFe?= =?UTF-8?B?IOKCrA==?=
Date: Mon, 27 May 2024 11:41:00 +0200`;
// Locked by python (hashlib and cryptography), from the description in kits/privacy/crypt.js alone
const FROM_PYTHON = "TE9DS0VEAQAACSfAZR1FIiFJov29x+uOs6HQblUvhDBd9qIAAAQAHxErQ3t3IcG3tRkVoP0tYT6FIPcM3X6EYyx8BKgPCH9j2pY73MCu0TFRabFv+p9n6yyvpUQ9JFb7yRSs6r0/fOt3IAjk+fL3yAdQVV5mko26FfTW+UxVbM8=";

const CASES = {
  "password-generator": [
    { with: PLAIN, want: /^[a-z]{64}$/ },
    { with: { length: 8 }, want: (r) => r.big.value.length === 8 && /[a-z]/.test(r.big.value) && /[A-Z]/.test(r.big.value) && /\d/.test(r.big.value) && /[^a-zA-Z\d]/.test(r.big.value) },
    { with: PLAIN, want: (r) => !/[lo]/.test(r.big.value) || !r.big.value.includes("l") },
  ],
  "passphrase-generator": [
    { with: { words: 7 }, want: (r) => { const w = r.big.value.split("-"); assert.equal(w.length, 7); assert.ok(w.every((x) => WORDS.includes(x))); has("72 bits")(r); } },
    { with: { words: 4, join: "none", digit: true }, want: (r) => /^([A-Z][a-z]+){4}\d$/.test(r.big.value) },
    { with: { how: "dice", dice: "1111 6666" }, want: (r) => { assert.equal(WORDS.length, 1296); assert.equal(new Set(WORDS).size, 1296); assert.equal(r.big.value, `${WORDS[0]}-${WORDS[1295]}`); } },
    { with: { how: "dice", dice: "1117" }, error: /1 to 6/ },
    { with: { how: "dice", dice: "11111" }, error: /3 more/ },
  ],
  "pin-generator": [
    { with: { length: 4 }, want: (r) => /^\d{4}$/.test(r.big.value) && !/^(1234|0000|19..|20..)$/.test(r.big.value) },
    // the chance it names counts the PINs that are really left
    { with: { length: 4 }, want: (r) => { let left = 0; for (let i = 0; i < 1e4; i++) left += !easyPin(String(i).padStart(4, "0")); assert.equal(left, PINS_LEFT[4]); assert.equal(r.big.note, "One of 8,600. After three tries somebody has it with a chance of 1 in 2,867."); } },
    { with: { length: 5 }, want: () => { let left = 0; for (let i = 0; i < 1e5; i++) left += !easyPin(String(i).padStart(5, "0")); assert.equal(left, PINS_LEFT[5]); } },
    { with: { length: 4, good: false }, want: (r) => /One of 10,000\./.test(r.big.note) }, { with: { length: 10 }, want: (r) => /One of about 10,000,000,000\./.test(r.big.note) },
    { with: { length: 6, many: 10 }, want: (r) => r.text.split("\n").length === 10 && r.text.split("\n").every((p) => /^\d{6}$/.test(p)) },
  ],
  "password-strength": [
    // the bar of a strong password is filled with a colour that is there
    { do: async (page, { assert: is }) => { await page.getByLabel("Password", { exact: true }).fill("kT9#vLq2Xw!m4Z&s"); const bar = page.locator(".dt-scale i i").first(); await bar.waitFor(); is.notEqual(await bar.evaluate((e) => getComputedStyle(e).backgroundColor), "rgba(0, 0, 0, 0)"); } },
    { with: { password: "password" }, want: big("Very weak", "most used passwords") },
    { with: { password: "P@ssw0rd" }, want: big("Very weak", "signs instead of letters") },
    { with: { password: "qwertz1234" }, want: (r) => /weak/i.test(r.big.value) },
    { with: { password: "kT9#vLq2Xw!m4Z&s" }, want: (r) => { big("Very strong")(r); assert.deepEqual(r.parts.map((p) => p.what), ["random"]); } },
    { with: { password: "19850312" }, want: big("Very weak", "a date") },
    { with: { password: "" }, error: /type a password/i },
    { do: async (page, { assert: is }) => { await page.locator(".tl-page input").first().fill("Sunflower1999"); await page.getByText("Signs 1 to 9").waitFor(); const t = await page.locator(".tl-answer").innerText(); is.match(t, /a year/); is.ok(!/Sunflower/i.test(t)); } },
  ],
  "password-reuse-check": [
    { in: "name,url,username,password\nA,https://a.example,x,Sunflower12\nB,https://b.example,x,Sunflower12\nC,https://c.example,x,Sunflower13!\nD,https://d.example,x,vT8#qLw2Zr!9mK", want: (r) => { has("Used 2 times", "A, B", "Almost the same as another")(r); assert.ok(!all(r).includes("Sunflower"), "a password is shown"); assert.ok(!all(r).includes("vT8")); } },
    { in: "shop.com, kT9#vLq2Xw!m\nmail.com, 7Gm!zQ4pRw$x", want: big("All different") },
    { in: "a,b,c\n1,2,3", error: /column with the passwords/ },
    // written by hand: a space more or less, another sign between, a comma in the password, a line without one
    { in: "shop.com, kT9#vLq2Xw!m\nmail.com;kT9#vLq2Xw!m\n\nnews.com\tkT9#vLq2Xw!m  \nforum", want: big("1 to change", "Used 3 times", "shop.com, mail.com, news.com", "1 line without a password is not counted") },
    { in: "shop.com, 7Gm!zQ4pRw$x\nmail.com, kT9#v,Lq2;Xw!m\nnews.com, kT9#v,Lq2;Xw!m", want: big("1 to change", "mail.com, news.com") },
  ],
  "authenticator-code": [
    // RFC 6238, appendix B, at 59 seconds, and RFC 4226
    { do: async (page, { assert: is }) => {
      await page.clock.setFixedTime(59_000); await page.reload();
      const field = page.locator(".tl-page input.tl-input").first(), code = page.locator(".dt-code > b");
      await field.fill("GEZD GNBV GY3T QOJQ GEZD GNBV GY3T QOJQ"); await page.waitForFunction(() => document.querySelector(".dt-code > b")?.textContent === "287 082");
      await field.fill("otpauth://totp/Shop:me?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA&issuer=Shop&algorithm=SHA256&digits=8"); await page.waitForFunction(() => document.querySelector(".dt-code > b")?.textContent === "4611 9246");
      is.match(await page.locator(".tl-page").innerText(), /Shop, me/);
      await field.fill("ABC1"); is.match(await page.locator(".tl-note[data-kind=error]").innerText(), /"1" is not one of them/); is.equal(await code.count(), 0);
    } },
  ],
  "random-bytes": [
    { with: { count: "16" }, want: /^[0-9a-f]{32}$/ }, { with: { count: "3", form: "bin" }, want: /^([01]{8} ?){3}$/ }, { with: { count: "10000", form: "base64" }, want: (r) => Buffer.from(r.text, "base64").length === 10000 },
    { with: { count: "32", form: "url" }, want: /^[\w-]{43}$/ }, { with: { count: "0" }, error: /from 1 to/ }, { with: { count: "1,000" }, want: (r) => r.text.length === 2000 }, { with: { count: "1.5" }, error: /whole number/ },
  ],
  "key-pair-generator": [
    { with: { kind: "ed25519", form: "ssh" }, want: (r) => /^-----BEGIN OPENSSH PRIVATE KEY-----/.test(r.text) && /\nssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI[\w+/]{43}\n$/.test(r.text) },
    { with: { kind: "rsa", bits: "2048" }, want: async (r) => { const { createPrivateKey, createPublicKey, sign, verify } = await import("node:crypto"); assert.ok(verify("sha256", Buffer.from("x"), createPublicKey(r.pair.open), sign("sha256", Buffer.from("x"), createPrivateKey(r.pair.secret)))); } },
    { with: { kind: "ec", curve: "P-384", form: "jwk" }, want: (r) => JSON.parse(r.pair.secret).d.length === 64 && JSON.parse(r.pair.open).crv === "P-384" && !JSON.parse(r.pair.open).d },
  ],
  "secret-sharing": [
    // cut by python over GF(256), any 2 of these open it
    { with: { how: "join", parts: "2-2-0badcafe-455406f709817350acfec0ef698960518345ee86302ade1daf9772c3\n2-3-0badcafe-c4571e9e9c7edeee47171d0946d1efef537b24dfb9abab82e0c578ba" }, want: "8d27a7a879e689a4934813f1" },
    { with: { how: "cut", secret: "x", all: 5, need: 3 }, want: (r) => r.parts.length === 5 && /^3-1-[0-9a-f]{8}-[0-9a-f]{10}$/.test(r.parts[0]) },
    { with: { how: "join", parts: "2-2-0badcafe-455406f709817350acfec0ef698960518345ee86302ade1daf9772c3" }, error: /2 different parts are needed, here is 1/ },
    { with: { how: "cut", all: 2, need: 5 }, error: /5 parts are needed, but only 2/ },
    { with: { how: "join", parts: "hello" }, error: /no part in here/ },
  ],
  "encrypt-file": [
    { files: ["notes.txt"], error: /type a password first/i },
    { do: async (page, { assert: is, save, file }) => {
      const body = Buffer.from("Grüße, 世界 ".repeat(200_000));
      await put(page, ["Brief ü.txt", body, "text/plain"]); await password(page, "one two three", "one two thre"); await go(page, "Lock it");
      is.match(await page.locator(".tl-note[data-kind=error]").innerText(), /not the same/);
      await password(page, "one two three", "one two three"); await go(page, "Lock it");
      const out = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" }));
      is.equal(out.name, "Brief ü.txt.locked"); is.equal(Buffer.from(out.bytes).subarray(0, 6).toString(), "LOCKED"); is.ok(!Buffer.from(out.bytes).includes("Brief"));
      is.match(await page.locator(".tl-answer").innerText(), /lost password means a lost file/);
      // and open it again with the other tool
      await page.goto(page.url().replace("encrypt-file", "decrypt-file")); await put(page, ["x.locked", out.bytes]);
      await password(page, "one two four"); await go(page, "Open it"); is.match(await page.locator(".tl-note[data-kind=error]").innerText(), /does not open it/);
      await password(page, "one two three"); await go(page, "Open it");
      const back = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" }));
      is.equal(back.name, "Brief ü.txt"); is.ok(Buffer.from(back.bytes).equals(body)); void file;
    } },
  ],
  "decrypt-file": [
    { files: ["notes.txt"], error: /not locked with this tool/ },
    { do: async (page, { assert: is, save }) => { await put(page, ["old.locked", Buffer.from(FROM_PYTHON, "base64")]); await password(page, "correct horse"); await go(page, "Open it"); const out = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })); is.equal(out.name, "letter.txt"); is.equal(Buffer.from(out.bytes).toString(), "Opened again after years."); } },
  ],
  "encrypt-text": [
    { in: "Meet me at 9, 世界", with: { password: "sesame" }, want: async (r) => { const { unlockText } = await import("../../src/tools/kits/privacy/crypt.js"); assert.equal(await unlockText(r.text, "sesame"), "Meet me at 9, 世界"); has("600,000")(r); } },
    { in: "x", want: has("without it nobody can open this again") },
  ],
  "decrypt-text": [
    { in: FROM_PYTHON, with: { password: "correct horse" }, want: "Opened again after years." },
    { in: `> -----BEGIN LOCKED TEXT-----\n> ${FROM_PYTHON.slice(0, 80)}\n> ${FROM_PYTHON.slice(80)}\n> -----END LOCKED TEXT-----`, with: { password: "correct horse" }, want: "Opened again after years." },
    { in: FROM_PYTHON, with: { password: "Correct horse" }, error: /does not open it/ },
    { in: FROM_PYTHON.replace("yyvp", "yyvq"), with: { password: "correct horse" }, error: /does not open it/ },
    { in: "hello", with: { password: "x" }, error: /not a locked text|not locked/ },
  ],
  "private-note": [
    { do: async (page, { assert: is, save }) => {
      await page.getByLabel("The note").fill("Line one\n<b>två</b>"); await page.getByLabel("Title").fill("For <you>"); await password(page, "bridge", "bridge"); await go(page, "Make the page");
      const inside = page.frameLocator("iframe.dt-note"); await inside.locator("#password").fill("wrong"); await inside.locator("#password").press("Enter"); await inside.getByText("does not open it").waitFor();
      const out = await save(page.getByRole("button", { name: "Download the page" })), html = Buffer.from(out.bytes).toString();
      is.ok(!html.includes("Line one") && !html.includes("bridge") && html.includes("For &lt;you&gt;"));
      // opened as a file, without any page around it
      const { writeFileSync, unlinkSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { pathToFileURL } = await import("node:url"), { join } = await import("node:path");
      const path = join(tmpdir(), `tool-note-${process.pid}.html`); writeFileSync(path, out.bytes);
      try { await page.context().unrouteAll(); const alone = await page.context().newPage(); await alone.goto(pathToFileURL(path).href); await alone.locator("#password").fill("bridge"); await alone.locator("button").click(); await alone.locator("#note:not([hidden])").waitFor(); is.equal(await alone.locator("#note").innerText(), "Line one\n<b>två</b>"); } finally { unlinkSync(path); }
    } },
  ],
  "hide-text-in-picture": [
    { files: ["photo.jpg"], check: async (out, { image }) => { const { name, bytes } = out[0]; assert.match(name, /-with-text\.png$/); const pic = await image(bytes); assert.ok(pic.width > 0); // the first letter, H = 01001000, stands in the last bits
      const bits = [0, 1, 2].flatMap((x) => [...pic.at(x, 0)].slice(0, 3)).slice(0, 8).map((v) => v & 1).join(""); assert.equal(bits, "01001000"); } },
    { do: async (page, { assert: is, save, file }) => {
      await page.locator(".tl-page input[type=file]").first().setInputFiles(file("photo.jpg")); await page.getByLabel("The text to hide").fill(LONG); await password(page, "bridge"); await go(page, "Hide it");
      const out = await save(page.locator(".tl-result-line, .tl-result").getByRole("button", { name: "Download" }).first());
      await page.goto(page.url().replace("hide-text-in-picture", "read-hidden-text")); await put(page, ["x.png", out.bytes, "image/png"]);
      await page.getByText("locked with a password").waitFor(); await password(page, "bridge"); await page.locator(".tl-answer textarea").waitFor(); is.equal(await page.locator(".tl-answer textarea").inputValue(), LONG);
    } },
  ],
  "read-hidden-text": [{ files: ["logo.png"], error: /no text in this picture/ }],
  "redact-text": [
    { in: "Ann Lee (ann.lee@example.com, +44 20 7946 0958) paid with 4111 1111 1111 1111. Ann  Lee, Annabel and ann.lee@example.com", with: { names: "Ann Lee" }, want: "[Name 1] ([Email 1], [Phone 1]) paid with [Account 1]. [Name 1], Annabel and [Email 1]" },
    { in: "On 2024-05-27 from 10.0.0.12 see https://a.example/x?y=1, 7 times", with: { names: "", dates: true, numbers: true, style: "words" }, want: "On [date] from [address] see [link], [number] times" },
    { in: "Call 555-123-4567 now", with: { names: "", style: "bars" }, want: "Call █████ now" },
    { in: "Nothing here", with: { names: "" }, want: "Nothing here" },
    // the short way to write an IPv6 address, also with an old address at its end; C++ and times stay
    { in: "From 2001:db8::ff00:42:8329, fe80::1 or ::ffff:10.0.0.1 at 10:20:30 with std::vector", with: { names: "" }, want: "From [Address 1], [Address 2] or [Address 3] at 10:20:30 with std::vector" },
    // é in two pieces, a curly apostrophe, and names in a row of letters without spaces
    { in: "Jose\u0301 and Jos\u00e9, O\u2019Brien, \u5c71\u7530\u592a\u90ce\u3055\u3093", with: { names: "Jos\u00e9, O'Brien, \u592a\u90ce" }, want: "[Name 1] and [Name 1], [Name 2], \u5c71\u7530[Name 3]\u3055\u3093" },
    { in: "ID 2345 6789 0124, 123-45-6789, ABCDE1234F, order 48213", with: { names: "" }, want: "ID [Account 1], [Account 2], [Account 3], order 48213" },
  ],
  "link-cleaner": [
    { in: "See https://www.example.com/a?utm_source=x&id=7&fbclid=zz#top.", want: "See https://www.example.com/a?id=7#top." },
    { in: "https://www.google.com/url?q=https%3A%2F%2Fexample.org%2F%3Fa%3D1%26gclid%3D2&sa=D", want: "https://example.org/?a=1" },
    { in: "https://www.amazon.de/Some-Book-Title/dp/0306406152/ref=sr_1_1?keywords=x&qid=1", want: "https://www.amazon.de/dp/0306406152" },
    { in: "https://youtu.be/abc?si=zz&t=42", want: "https://youtu.be/abc?t=42" },
    { in: "https://shop.example/p?si=1&s=2&q=a%20b+c", want: "https://shop.example/p?si=1&s=2&q=a%20b+c" },
    { in: "no link", error: /no link in this text/ },
  ],
  "clipboard-cleaner": [
    { do: async (page, { assert: is }) => {
      await page.evaluate(() => navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob(["Hello\u200b  https://a.example/?utm_source=x&b=1"], { type: "text/plain" }), "text/html": new Blob(['<p style="color:red">Hello</p><a href="https://a.example/">x</a>'], { type: "text/html" }) })]));
      await go(page, "Look into the clipboard"); await page.locator("pre.dt-text").waitFor();
      is.equal(await page.locator("pre.dt-text").innerText(), "Hello https://a.example/?b=1"); is.match(await page.locator(".tl-page").innerText(), /piece of formatting|pieces of formatting/);
      await go(page, "Put it back clean"); await page.getByText("In the clipboard now").waitFor();
      const back = await page.evaluate(async () => { const [i] = await navigator.clipboard.read(); return [i.types.join(), await navigator.clipboard.readText()]; }); is.deepEqual(back, ["text/plain", "Hello https://a.example/?b=1"]);
    } },
  ],
  "email-headers": [
    { in: MAIL, want: (r) => { big("Be careful", "DMARC failed", "money@bad.example", "Grüße €", "2024-05-27 09:41 UTC")(r); assert.equal(r.hops.length, 2); assert.equal(r.hops[0].ip, "198.51.100.7"); assert.equal(r.hops[1].wait, 4000); assert.deepEqual(r.hops.map((h) => h.sealed), [false, true]); } },
    { in: "Hello there", error: /not the headers of an email/ },
    // the clock of the last station is behind; two hours less a second is no 1 h 60 min
    { in: "From: a@b.example\nReceived: from x by y; Tue, 28 May 2024 09:15:20 +0200\nReceived: from p by x; Tue, 28 May 2024 00:15:35 -0700\nAuthentication-Results: y; spf=pass", want: big("Looks right", "Only SPF passed", "the clocks differ") },
    { in: "From: a@b.example\nReceived: from x by y; Tue, 28 May 2024 09:59:59 +0000\nReceived: from p by x; Tue, 28 May 2024 08:00:00 +0000", want: has("2 h") },
  ],
  "browser-info": [{ do: async (page, { assert: is }) => { await page.getByText("Your screen").waitFor(); const t = await page.locator(".tl-page").innerText(); is.match(t, /(Chrome|Firefox|Safari) \d+/); is.match(t, /1366 × 850/); is.match(t, /Time zone/); } }],
  "hash-text": [
    // FIPS 180, FIPS 202, RFC 1321
    { in: "abc", want: has("900150983cd24fb0d6963f7d28e17f72", "a9993e364706816aba3e25717850c26c9cd0d89d", "23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7", "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f", "3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532", "b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0") },
    { in: "123456789", want: has("cbf43926") },
    { in: "", want: has("d41d8cd98f00b204e9800998ecf8427e", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855") },
    { in: "abc", with: { known: "BA7816BF 8F01CFEA 414140DE 5DAE2223 B00361A3 96177A9C B410FF61 F20015AD" }, want: big("The same", "SHA-256") },
    { in: "abc ", with: { known: "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" }, want: big("Not the same") },
  ],
  "file-checksum": [
    { files: ["notes.txt"], check: (out) => /[0-9a-f]{64}/.test(out.text) },
    { do: async (page, { assert: is }) => {
      await put(page, ["abc.txt", "abc"], ["other.bin", "123456789"]); await page.locator(".tl-answer textarea").waitFor();
      await page.getByLabel("The checksum it should have").fill("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad *abc.txt\nMD5 (other.bin) = 25f9e794323b453885f5181f1b624d0b");
      await page.getByText("All 2 files are").waitFor(); is.match(await page.locator(".tl-answer").innerText(), /25f9e794323b453885f5181f1b624d0b/);
      await page.getByLabel("The checksum it should have").fill("ca7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad *abc.txt"); await page.getByText("NOT the same").first().waitFor();
      await page.getByLabel("The checksum it should have").fill("hello"); await page.getByText("no checksum in this field").waitFor();
    } },
  ],
  "hmac-generator": [
    // RFC 4231, test cases 1 and 2
    { in: "Hi There", with: { key: "0b".repeat(20), as: "hex" }, want: has("b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7") },
    { in: "what do ya want for nothing?", with: { key: "Jefe" }, want: has("5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843") },
    { in: "what do ya want for nothing?", with: { key: "Jefe", hash: "SHA-512", known: "sha512=164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737" }, want: big("The same") },
    { in: "x", with: { key: "xyz", as: "hex" }, error: /not hexadecimal/ }, { in: "x", with: { key: "" }, error: /type the key/i },
  ],
  "find-equal-files": [
    { files: ["photo.jpg", "notes.txt", "photo.jpg"], check: (out) => /1 copy/.test(out.text) },
    { do: async (page, { assert: is, save, zip }) => { await put(page, ["a.txt", "same"], ["b.txt", "same"], ["c.txt", "else"], ["d.txt", "diff"]); await page.getByText("1 copy").waitFor(); await page.locator(".tl-fields").getByText("A ZIP without the copies").click(); const out = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })); is.deepEqual(Object.keys(await zip(out.bytes)).sort(), ["a.txt", "c.txt", "d.txt"]); } },
  ],
  "zip-files": [
    { files: ["photo.jpg", "notes.txt", "photo.jpg"], with: { name: "my:files.zip" }, check: async (out, { zip, file }) => { assert.equal(out[0].name, "my-files.zip"); const z = await zip(out[0].bytes); assert.equal(Object.keys(z).length, 3); const { buffer, name } = file("notes.txt"); assert.ok(Buffer.from(z[name]).equals(buffer)); } },
  ],
  "open-zip": [
    // four bytes of the end mark stand in the comment as well
    { do: async (page) => { const { zipSync } = await import("fflate"); const z = Buffer.from(zipSync({ "a.txt": Buffer.from("1") })), note = Buffer.from("PK\x05\x06 and more text behind it"); z.writeUInt16LE(note.length, z.length - 2); await put(page, ["c.zip", Buffer.concat([z, note])]); await page.getByRole("button", { name: /a\.txt/ }).first().waitFor(); } },
    { do: async (page, { assert: is, save }) => {
      const { zipSync } = await import("fflate");
      await put(page, ["x.zip", zipSync({ "readme.txt": Buffer.from("Hello <b>zip</b>"), docs: { "a b.txt": Buffer.from("inside"), deep: { "c.txt": Buffer.from("deeper") } } })]);
      await page.getByRole("button", { name: /readme\.txt/ }).first().click(); is.equal(await page.locator("pre.dt-text").innerText(), "Hello <b>zip</b>");
      await page.getByRole("button", { name: /^docs/ }).click(); const out = await save(page.getByRole("button", { name: "Download a b.txt" })); is.equal(Buffer.from(out.bytes).toString(), "inside");
      const all = await save(page.getByRole("button", { name: "This folder as ZIP" })); const { unzipSync } = await import("fflate"); is.deepEqual(Object.keys(unzipSync(new Uint8Array(all.bytes))).sort(), ["a b.txt", "deep/c.txt"]);
    } },
    { do: async (page) => { await put(page, ["x.zip", "This is no archive"]); await page.getByText("not a ZIP, TAR or gzip file").waitFor(); } },
  ],
  "gzip-files": [
    { files: ["notes.txt"], check: async (out, { file }) => { const { gunzipSync } = await import("node:zlib"); assert.equal(out[0].name, `${file("notes.txt").name}.gz`); assert.ok(gunzipSync(Buffer.from(out[0].bytes)).equals(file("notes.txt").buffer)); } },
    { do: async (page, { assert: is, save }) => { const { gzipSync } = await import("node:zlib"); await put(page, ["log.txt.gz", gzipSync(Buffer.from("abc".repeat(1e5)))]); await go(page, "Go"); const out = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })); is.equal(out.name, "log.txt"); is.equal(out.bytes.length, 3e5); } },
    { do: async (page) => { await put(page, ["log.txt.gz", "not packed"]); await go(page, "Go"); await page.getByText("not packed with gzip").waitFor(); } },
  ],
  "split-file": [
    { files: ["photo.jpg"], with: { how: "parts", parts: "3" }, check: (out, { file }) => { const { name, buffer } = file("photo.jpg"); assert.deepEqual(out.map((o) => o.name), ["001", "002", "003"].map((n) => `${name}.${n}`)); assert.ok(Buffer.concat(out.map((o) => Buffer.from(o.bytes))).equals(buffer)); assert.match(out.text, /copy \/b/); } },
    { files: ["notes.txt"], with: { size: "50" }, error: /fits into one part already/ },
  ],
  "join-files": [
    { do: async (page, { assert: is, save }) => { await put(page, ["film.mp4.003", "ghi"], ["film.mp4.001", "abc"], ["film.mp4.002", "def"]); const out = await save(page.locator(".tl-result-line").getByRole("button", { name: "Download" })); is.equal(out.name, "film.mp4"); is.equal(Buffer.from(out.bytes).toString(), "abcdefghi"); } },
    { do: async (page) => { await put(page, ["film.mp4.003", "ghi"], ["film.mp4.001", "abc"]); await page.getByText("Part 2 is missing").waitFor(); } },
    { files: ["one.pdf", "three.pdf"], check: (out, { file }) => out[0].bytes.length === file("one.pdf").buffer.length + file("three.pdf").buffer.length },
  ],
  "rename-files": [
    { do: async (page, { assert: is, save, zip }) => {
      await put(page, ["IMG_1.JPG", "a"], ["IMG_2.JPG", "b"]); await page.getByLabel("New name", { exact: true }).fill("{name} {n}"); await page.getByLabel("With", { exact: true }).fill("Lake ");
      const out = await save(page.getByRole("button", { name: "Download as ZIP" })), z = await zip(out.bytes); is.deepEqual(Object.keys(z), ["Lake 1 001.JPG", "Lake 2 002.JPG"]); is.equal(Buffer.from(z["Lake 2 002.JPG"]).toString(), "b");
      await page.getByLabel("New name", { exact: true }).fill("same"); await page.getByText("2 names can't be used").waitFor(); is.ok(await page.getByRole("button", { name: "Download as ZIP" }).isDisabled());
      await page.getByLabel("New name", { exact: true }).fill("{nmae}"); await page.getByText("I don't know {nmae}").waitFor();
      await page.getByLabel("New name", { exact: true }).fill("{name}"); await page.getByText("Replace is a regular expression").click(); await page.getByLabel("Replace", { exact: true }).fill("IMG_(\\d)"); await page.getByLabel("With", { exact: true }).fill("$1 x"); await page.locator(".dt-names-new", { hasText: "2 x.JPG" }).waitFor();
    } },
  ],
  "file-type": [
    { files: ["photo.jpg"], check: (out) => /JPEG picture/.test(out.text) && /fits/.test(out.text) },
    { do: async (page, { assert: is, file }) => {
      const { zipSync } = await import("fflate");
      await put(page, ["invoice.pdf", "MZ\x90\x00 program"], ["pic.jpg", file("logo.png").buffer], ["a.docx", zipSync({ "word/document.xml": Buffer.from("<x/>") })], ["noext", '{"a": 1}']);
      await page.locator(".tl-answer table").waitFor(); const t = await page.locator(".tl-answer").innerText(); for (const r of [/Program for Windows\s+\.pdf is wrong/, /PNG picture\s+\.jpg is wrong, should end with \.png/, /Word document\s+\.docx fits/, /JSON\s+should end with \.json/, /hides behind another ending/]) is.match(t, r);
    } },
  ],
  "hex-viewer": [
    { do: async (page, { assert: is }) => {
      const big = Buffer.alloc(9_000_000); big.write("needle", 8_500_001); await put(page, ["big.bin", big]);
      await page.getByLabel("Find", { exact: true }).fill("needle"); await page.getByRole("button", { name: "Next place" }).click(); await page.getByText("8,500,001").waitFor(); await page.locator(".dt-hex-b i[data-on]").nth(5).waitFor();
      is.match(await page.locator(".dt-values").innerText(), /8,500,001 \(0x81b321\)/); is.equal(await page.locator(".dt-hex-b i[data-on]").allInnerTexts().then((l) => l.join("")), Buffer.from("needle").toString("hex"));
      await page.getByLabel("Go to position").fill("0x81b322"); await page.getByRole("button", { name: "Go", exact: true }).click(); is.match(await page.locator(".dt-values").innerText(), /101/);
      await page.getByLabel("Find", { exact: true }).fill("nowhere"); await page.getByRole("button", { name: "Next place" }).click(); await page.getByText("nowhere in the file").waitFor();
    } },
  ],
  "file-to-data-url": [
    { files: ["logo.png"], check: (out, { file }) => out.text.includes(`data:image/png;base64,${file("logo.png").buffer.toString("base64").slice(0, 60)}`) },
    { files: ["tone.wav"], with: { as: "html" }, check: (out) => /<audio controls src="data:audio\/wav;base64,UklGR/.test(out.text) },
  ],
  "download-time": [
    { do: async (page, { assert: is }) => { const mine = page.locator(".dt-times-list [data-mine]"); await mine.waitFor(); is.match(await mine.innerText(), /Your line\s*50 Mbit\/s\s*13 min 56 s/); is.equal(await page.locator(".dt-times-list > li").count(), 11); } },
    { with: { size: "1", unit: "GB", speed: "100", loss: 0 }, want: "1 min 20 s" }, { with: { size: "4.7", unit: "GB", speed: "50", loss: 0 }, want: "12 min 32 s" }, { with: { size: "10", unit: "MB", speed: "10", per: "8e6", loss: 0 }, want: "1 s" }, { with: { size: "" }, error: /size of the file/ },
    { with: { size: "1,500", unit: "MB", speed: "100", loss: 0 }, want: "2 min" }, { with: { size: "1,5", unit: "GB", speed: "100", loss: 0 }, want: "2 min" },
  ],
  "card-number-check": [
    { with: { number: "4111-1111-1111-1111" }, want: big("Written correctly", "Visa") }, { with: { number: "378282246310005" }, want: big("Written correctly", "American Express", "3782 822463 10005") },
    { with: { number: "4111111111111112" }, want: big("There is a mistake in it", "ask for 1") }, { with: { number: "4111 l111" }, error: /only digits/ }, { with: { number: "4111" }, error: /has 4/ },
  ],
  "iban-check": [
    { with: { iban: "DE89370400440532013000" }, want: big("Written correctly", "Germany", "DE89 3704 0044 0532 0130 00") }, { with: { iban: "IBAN: fr14 2004 1010 0505 0001 3m02 606" }, want: big("Written correctly", "France") },
    { with: { iban: "DE98370400440532013000" }, want: big("There is a mistake in it", "asks for 89") }, { with: { iban: "DE8937040044053201300O" }, want: big("There is a mistake in it", "Is it a zero?") },
    { with: { iban: "DE8937040044053201300" }, error: /has 22 signs. This one has 21, so 1 missing/ }, { with: { iban: "IN89370400440532013000" }, error: /No country/ },
    { want: () => { assert.equal(lengthOfIban("NO"), 15); assert.equal(lengthOfIban("MT"), 31); assert.ok(privacy.find((t) => t.slug === "iban-check").about.includes(`${Object.keys(IBANS).length} countries`)); } },
  ],
  "isbn-check": [
    { with: { isbn: "ISBN 978-0-306-40615-7" }, want: big("Written correctly", "0306406152", "English") }, { with: { isbn: "0-8044-2957-X" }, want: big("Written correctly", "9780804429573") },
    { with: { isbn: "978030640615" }, want: "9780306406157" }, { with: { isbn: "0306406153" }, want: big("There is a mistake in it", "should be 2") }, { with: { isbn: "12345" }, error: /10 or 13 signs/ }, { with: { isbn: "4006381333931" }, error: /begins with 978/ },
    { with: { isbn: "978621961902" }, want: has("Philippines") }, { with: { isbn: "978992840052" }, want: has("Albania") }, { with: { isbn: "978999186551" }, want: has("Faroe Islands") }, { with: { isbn: "979860240545" }, want: has("United States") }, { with: { isbn: "979026000043" }, want: has("sheet music") }, { with: { isbn: "978670000000" }, want: has("not given out so far") },
  ],
  "ean-check": [
    // the bars are the ones of the standard: 3 + 42 + 5 + 42 + 3 modules, and the 30 bars of an EAN-13
    { do: async (page, { assert: is }) => { const d = await page.locator(".dt-stripes path").getAttribute("d"); is.equal((d.match(/M/g) ?? []).length, 30); await page.getByLabel("Number under the barcode").fill("4006381333932"); await page.locator(".dt-cut [data-wrong]", { hasText: "Should be 1" }).waitFor(); } },
    { with: { code: "4006381333931" }, want: big("Written correctly", "EAN-13", "Germany") }, { with: { code: "03600029145", missing: true }, want: "036000291452" }, { with: { code: "04252614", short: true }, want: big("Written correctly", "UPC-E", "042100005264") },
    { with: { code: "73513537" }, want: big("Written correctly", "EAN-8") }, { with: { code: "4006381333932" }, want: big("There is a mistake in it", "should be 1") }, { with: { code: "123" }, error: /8, 12, 13 or 14/ },
    { with: { code: "383000000000", missing: true }, want: (r) => has("Slovenia")(r) }, { with: { code: "607000000000", missing: true }, want: has("Oman") }, { with: { code: "977000000000", missing: true }, want: has("Kept for", "magazines") }, { with: { code: "210000000000", missing: true }, want: has("inside one shop") }, { with: { code: "050000000000", missing: true }, want: (r) => !/Kept for|given out/.test(all(r)) || has("Kept for")(r) },
  ],
  "vin-check": [
    { with: { vin: "1M8GDM9AXKP042788" }, want: big("Written correctly", "United States", "1989") }, { with: { vin: "1M8GDM9A1KP042788" }, want: big("There is a mistake in it", "should be X") },
    { with: { vin: "WVWZZZ1JZXW000001" }, want: big("Can't be checked", "Maker registered in", "Germany") }, { with: { vin: "VF1AA000000000000" }, want: has("France") }, { with: { vin: "TMBAA000000000000" }, want: has("Czechia") }, { with: { vin: "6FPAA000000000000" }, want: has("Australia") }, { with: { vin: "7A8AA000000000000" }, want: has("United States") }, { with: { vin: "Y6DAA000000000000" }, want: has("Ukraine") }, { with: { vin: "9ZZAA000000000000" }, want: has("no country has this code") }, { with: { vin: "1M8GDM9AXKPO42788" }, error: /letter O is never used/ }, { with: { vin: "1M8" }, error: /has 3/ },
  ],
  "test-card-numbers": [{ want: has("4242 4242 4242 4242", "3782 822463 10005", "never pay") }, { with: { what: "ibans" }, want: has("GB29 NWBK 6016 1331 9268 19") }],
};

for (const t of privacy) if (!t.to) (CASES[t.slug] ??= []).push({ do: silent });
for (const list of Object.values(CASES)) for (const c of list) if (typeof c.want === "function") { const f = c.want; c.want = (r) => { const said = f(r); return said instanceof Promise ? said.then((x) => x !== false) : said !== false; }; }
export default CASES;
