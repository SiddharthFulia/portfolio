// Signed things: JSON web tokens, webhooks and the header of basic sign-in.
// All of these are secret tools: nothing is saved.
import { problem } from "../../problem.js";
import { asText, commands, digitsLost, exactJson, fromB64, hexOf, isMap, numberOf, quoted, show, toB64, utf8 } from "./common.js";
import { dayOf, fromNow } from "./when.js";

const toUrl = (bytes) => toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ALGS = {
  HS256: { name: "HMAC", hash: "SHA-256" }, HS384: { name: "HMAC", hash: "SHA-384" }, HS512: { name: "HMAC", hash: "SHA-512" },
  RS256: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, RS384: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-384" }, RS512: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-512" },
  PS256: { name: "RSA-PSS", hash: "SHA-256", saltLength: 32 }, PS384: { name: "RSA-PSS", hash: "SHA-384", saltLength: 48 }, PS512: { name: "RSA-PSS", hash: "SHA-512", saltLength: 64 },
  ES256: { name: "ECDSA", hash: "SHA-256", namedCurve: "P-256" }, ES384: { name: "ECDSA", hash: "SHA-384", namedCurve: "P-384" }, ES512: { name: "ECDSA", hash: "SHA-512", namedCurve: "P-521" },
  EdDSA: { name: "Ed25519" }, Ed25519: { name: "Ed25519" },
};
export const hmac = async (hash, key, data) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key.length ? key : new Uint8Array(1), { name: "HMAC", hash }, false, ["sign"]), data));

// "BEGIN RSA PUBLIC KEY" holds only the two numbers. The browser wants to read before them that they are for RSA.
const sized = (tag, body) => { const n = body.length, size = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255]; return [tag, ...size, ...body]; };
const RSA = [0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];
const spkiOf = (pem) => { const bytes = fromB64(/-----BEGIN[^-]*-----([\s\S]*?)(?:-----END|$)/.exec(pem)[1]); return /BEGIN RSA PUBLIC/.test(pem) ? Uint8Array.from(sized(0x30, [...RSA, ...sized(0x03, [0, ...bytes])])) : bytes; };

const RIGHT = ["ok", "The signature is right", "The token was made with this key and has not been changed."];
const WRONG = ["bad", "The signature is wrong", "Another key made this token, or somebody changed it."];
async function check(header, key, as, data, signed) {
  const { alg, kid } = header, how = ALGS[alg], not = (more) => ["warn", "The signature was not checked", more];
  if (!how) return not(alg ? `The algorithm ${quoted(String(alg))} is not one this page can check.` : "The token does not say which algorithm it uses.");
  let signature;
  try { signature = fromB64(signed); } catch { return ["bad", "The signature is damaged", "The third part holds signs that can't be in it. Copy the whole token once more."]; }
  const secret = how.name === "HMAC", text = key.trim();
  let jwk = null, which = "";
  if (text.startsWith("{")) {
    try { jwk = JSON.parse(text); } catch { return not("The key starts like JSON but can't be read. Copy the whole key once more."); }
    if (Array.isArray(jwk.keys)) {
      const list = jwk.keys;
      jwk = kid != null ? list.find((k) => k?.kid === kid) : list.length === 1 ? list[0] : null;
      if (!jwk) return not(kid != null ? `The token asks for the key ${quoted(String(kid))}, and it is not among these ${list.length}. The keys may have been changed since.` : `There are ${list.length} keys and the token does not say which one it needs. Paste only that one.`);
      if (list.length > 1) which = ` It was the key ${quoted(String(jwk.kid))} out of ${list.length}.`;
    }
  }
  if (/BEGIN[A-Z ]* PRIVATE KEY/.test(text) || jwk?.d) return ["bad", "That is the private key", "It belongs to the server that makes the tokens and nowhere else. The public key is enough to check one."];
  if (/BEGIN CERTIFICATE/.test(text)) return not("That is a certificate with the public key inside. This command takes it out: openssl x509 -pubkey -noout -in cert.pem");
  if (secret && !jwk && /BEGIN/.test(text)) return ["bad", "Wrong kind of key", `${alg} is signed with a shared secret, not with a key pair. A server that takes a public key as this secret can be fooled.`];
  if (!secret && !jwk && !/BEGIN (RSA )?PUBLIC KEY/.test(text)) return not(`${alg} needs the public key: paste the block that starts with BEGIN PUBLIC KEY, or a JWK.`);
  const fits = (k) => crypto.subtle.verify(how, k, signature, data);
  if (secret && !jwk) {
    const tries = [[as === "b64" ? null : utf8(key), ""], [as === "b64" ? null : utf8(text), " The space or line end around the secret does not belong to it."]];
    let coded = null;
    try { coded = fromB64(text); } catch { if (as === "b64") return not("The secret is not Base64. Choose Text above."); }
    tries.push([coded, as === "b64" ? "" : " The secret is Base64, so its bytes were used."], [as === "b64" ? utf8(text) : null, " The secret was taken as text, not as Base64."]);
    for (const [bytes, more] of tries) if (bytes?.length && await fits(await crypto.subtle.importKey("raw", bytes, how, false, ["verify"]))) return [...RIGHT.slice(0, 2), RIGHT[2] + more];
    return WRONG;
  }
  let k;
  try {
    k = jwk ? await crypto.subtle.importKey("jwk", { ...jwk, use: undefined, key_ops: undefined, alg: undefined, ext: true }, how, false, ["verify"])
      : await crypto.subtle.importKey("spki", spkiOf(text), how, false, ["verify"]);
  } catch (e) { return not(e?.name === "NotSupportedError" ? `This browser can't check ${alg}.` : `This key does not fit the algorithm ${alg}.`); }
  return await fits(k) ? [...RIGHT.slice(0, 2), RIGHT[2] + which] : WRONG;
}

const CLAIMS = { iss: "Made by", sub: "About", aud: "Meant for", exp: "Ends", nbf: "Not before", iat: "Made", jti: "Number", scope: "May", azp: "App", name: "Name", email: "Email", roles: "Roles" };
const part = (s, what) => { const t = asText(fromB64(s)); let v; try { v = exactJson(t); } catch { problem(`The ${what} of this token is not JSON. Is the token complete?`); } if (!isMap(v)) problem(`The ${what} of this token is not a JSON object.`); return v; };

export const jwtReader = {
  kind: "text", fieldsAt: "last",
  input: { demo: true, label: "Token", sample: "eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", placeholder: "eyJhbGciOi…", mono: true },
  fields: [
    { id: "key", label: "Key, to check the signature", type: "area", mono: true, rows: 3, placeholder: "The shared secret, a public key (PEM) or a JWK" },
    { id: "as", label: "The secret is", type: "choice", options: [["text", "Text"], ["b64", "Base64"]] },
  ],
  output: { label: "What it says", file: "token.json", lang: "json", type: "application/json" },
  async run(text, { key, as }) {
    // out of a header, a cookie, an address or a line of code
    const bare = text.trim().replace(/^(?:authorization:\s*)?bearer\s+/i, "").replace(/\s+/g, "").replace(/^["'`]|["'`;,]+$/g, "");
    const inside = /^[\w.+/=-]*$/.test(bare) ? null : /eyJ[\w-]+\.[\w-]*\.[\w-]*/.exec(text);
    const cut = (inside?.[0] ?? bare).split(".");
    if (cut.length === 5) problem("This token is encrypted (JWE), so only the server with the key can read it.");
    if (cut.length !== 3) problem(`A token has three parts with dots between them. This text has ${cut.length}.`);
    const header = part(cut[0], "first part"), payload = part(cut[1], "middle part");
    const now = Date.now() / 1000, findings = [];
    if (/^none$/i.test(header.alg ?? "")) findings.push(["bad", "It is not signed at all", "The algorithm is none. A server must never accept that."]);
    else if (key.trim()) findings.push(await check(header, key, as, utf8(`${cut[0]}.${cut[1]}`), cut[2]));
    else findings.push(["info", "The signature was not checked", `${header.alg ? `It says ${header.alg}.` : "It names no algorithm."} Everybody can read a token; only the signature shows that it is genuine.`]);
    const time = (k) => { const n = numberOf(payload[k]); return Number.isFinite(n) && Math.abs(n) < 8.6e12 ? n : null; };
    if (payload.exp != null && time("exp") == null) findings.push(["warn", "Its end can't be read", `exp has to be a number of seconds since 1970. Here it is ${typeof payload.exp === "string" ? `the text ${quoted(payload.exp)}` : "something else"}, and many servers refuse that.`]);
    else if (time("exp") > 1e11) findings.push(["warn", "It ends far too late", `exp counts seconds, and ${time("exp")} looks like milliseconds. A server that takes it as it is lets the token live until ${dayOf(time("exp")).split(",")[1]?.trim() ?? "for ever"}.`]);
    else if (time("exp") != null) findings.push(time("exp") < now ? ["bad", `It ended ${fromNow(time("exp"), now)}`, dayOf(time("exp"))] : ["ok", `It ends ${fromNow(time("exp"), now)}`, dayOf(time("exp"))]);
    else findings.push(["warn", "It never ends", "There is no exp in it. Whoever finds this token can use it for ever."]);
    if (time("nbf") > now) findings.push(["warn", `It starts ${fromNow(time("nbf"), now)}`, dayOf(time("nbf"))]);
    return {
      text: JSON.stringify({ header, payload }, null, 2),
      rows: Object.entries(payload).filter(([k]) => CLAIMS[k]).slice(0, 12).map(([k, v]) => [CLAIMS[k], ["exp", "nbf", "iat"].includes(k) && time(k) != null ? dayOf(time(k)) : typeof v === "string" ? v : JSON.stringify(v), k]),
      lead: show("Token", { parts: cut, findings }),
      note: digitsLost(asText(fromB64(cut[1])) ?? ""),
    };
  },
};

export const jwtMaker = {
  kind: "form",
  fields: [
    { id: "payload", label: "What it says", type: "area", mono: true, rows: 7, default: '{\n  "sub": "1234567890",\n  "name": "Ada Lovelace",\n  "admin": true\n}' },
    { id: "secret", label: "Secret", type: "text", default: "change-me-please-0123456789abcdef" },
    { id: "alg", label: "Algorithm", type: "choice", options: [["HS256", "HS256"], ["HS384", "HS384"], ["HS512", "HS512"]] },
    { id: "ends", label: "Ends after", type: "choice", options: [["0", "Never"], ["900", "15 minutes"], ["3600", "An hour"], ["86400", "A day"], ["2592000", "30 days"], ["31536000", "A year"]], default: "3600" },
    { id: "iat", label: "Say when it was made", type: "switch", default: true },
  ],
  output: { label: "The token", file: "token.txt", mono: true },
  async compute({ payload, secret, alg, ends, iat }) {
    let body;
    try { body = exactJson(payload); } catch (e) { problem(`What the token says has to be JSON. ${/position (\d+)/.test(e.message) ? `Look near character ${/position (\d+)/.exec(e.message)[1]}.` : "A quote or a comma is missing."}`); }
    if (!isMap(body)) problem('Start with { and end with }, for example {"sub": "42"}.');
    if (!secret) problem("Write a secret. Without one anybody could make this token.");
    const now = Math.floor(Date.now() / 1000);
    if (iat) body.iat = now;
    if (Number(ends)) body.exp = now + Number(ends);
    const data = `${toUrl(utf8(JSON.stringify({ alg, typ: "JWT" })))}.${toUrl(utf8(JSON.stringify(body)))}`;
    const token = `${data}.${toUrl(await hmac(ALGS[alg].hash, utf8(secret), utf8(data)))}`;
    const need = Number(alg.slice(2)) / 8, has = utf8(secret).length;
    return { text: token, note: has < need ? `For ${alg} the secret should have at least ${need} bytes. This one has ${has} and could be guessed.` : "For trying things out. Real tokens are made by your server, where the secret stays.", lead: show("Token", { parts: token.split("."), findings: [] }) };
  },
};

// ── Webhooks ───────────────────────────────────────────────────
const SERVICES = { github: "GitHub", stripe: "Stripe", slack: "Slack", shopify: "Shopify", hex: "Plain HMAC, hex", b64: "Plain HMAC, Base64" };
export const webhookSignature = {
  kind: "form",
  fields: [
    { id: "from", label: "Sent by", type: "choice", options: Object.entries(SERVICES) },
    { id: "secret", label: "Signing secret", type: "text", default: "It's a Secret to Everybody" },
    { id: "body", label: "Body, exactly as it arrived", type: "area", mono: true, rows: 5, default: "Hello, World!" },
    { id: "time", label: "Timestamp", type: "text", when: (v) => v.from === "slack", hint: "From the header X-Slack-Request-Timestamp." },
    { id: "got", label: "Signature that came with it", type: "area", mono: true, rows: 3, wide: true, default: "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17", hint: "From the header X-Hub-Signature-256, Stripe-Signature, X-Slack-Signature or X-Shopify-Hmac-Sha256." },
    { id: "hash", label: "Hash", type: "choice", options: [["SHA-256", "SHA-256"], ["SHA-1", "SHA-1"], ["SHA-512", "SHA-512"]], when: (v) => v.from === "hex" || v.from === "b64" },
  ],
  about: "One changed space or line end in the body gives another signature. Sign the raw body, not JSON that was read and written again.",
  output: { label: "The right signature", file: "signature.txt", mono: true },
  async compute({ from, secret, body, time, got, hash }) {
    if (!secret) problem("Write the signing secret of the webhook. You find it where you set the webhook up.");
    let sent = got.trim().replace(/\s*\n\s*/g, ""), data = body, stamp = "";
    if (from === "stripe") {
      stamp = /\bt=(\d+)/.exec(sent)?.[1] ?? "";
      if (!stamp) problem("Paste the whole Stripe-Signature header. It looks like t=1492774577,v1=5257a8…");
      data = `${stamp}.${body}`; sent = [...sent.matchAll(/v1=([\da-f]+)/gi)].map((m) => m[1]).join(" ");
    }
    if (from === "slack") { if (!/^\d+$/.test(time.trim())) problem("Slack signs a timestamp too. Copy the number from the header X-Slack-Request-Timestamp."); stamp = time.trim(); data = `v0:${stamp}:${body}`; }
    const old1 = from === "github" && /^sha1=/i.test(sent), use = from === "hex" || from === "b64" ? hash : old1 ? "SHA-1" : "SHA-256";
    const sign = async (what, word = secret) => { const mac = await hmac(use, utf8(word), utf8(what)); return { github: `${old1 ? "sha1" : "sha256"}=${hexOf(mac)}`, slack: `v0=${hexOf(mac)}`, shopify: toB64(mac), b64: toB64(mac) }[from] ?? hexOf(mac); };
    const right = await sign(data), fits = (made) => (from === "shopify" || from === "b64" ? sent === made : sent.toLowerCase().split(" ").includes(made));
    const same = fits(right);
    // A text field makes every line end the same and people copy a space too many: the usual reasons, tried one by one
    const before = data.slice(0, data.length - body.length);
    let why = "";
    if (sent && !same) {
      const small = () => { try { return JSON.stringify(exactJson(body)); } catch { return body; } };
      const tries = [[secret.trim(), body, "the secret has no space around it"], [secret, body.replace(/\n/g, "\r\n"), "the lines of the body end with CR LF, which a text field can't hold"], [secret, `${body}\n`, "the body has a line end at its end"], [secret, body.trim(), "the body has no space or line end around it"], [secret, small(), "the body is JSON without any spaces, as it was before somebody made it easy to read"]];
      for (const [word, what, words] of tries) if (word && (word !== secret || what !== body) && fits(await sign(before + what, word))) { why = words; break; }
    }
    const old = stamp && Math.abs(Date.now() / 1000 - Number(stamp)) > 300;
    const findings = [!sent ? ["info", "Nothing to compare with yet", "Paste the signature that came with the webhook."] : same ? ["ok", "The signatures are the same", "The body is genuine and nobody changed it."] : why ? ["warn", "It would fit with one change", `The signature that came with it is right when ${why}.`] : ["bad", "The signatures differ", "The secret is another one, or the body is not exactly what was sent."]];
    if (old1) findings.push(["info", "This is the old signature", "GitHub also sends X-Hub-Signature-256. Check that one, SHA-1 is no longer safe."]);
    if (old) findings.push(["warn", `It was sent ${fromNow(Number(stamp), Date.now() / 1000)}`, "In your own code, refuse anything older than five minutes, or it can be sent again by somebody else."]);
    return { text: from === "stripe" ? `t=${stamp},v1=${right}` : right, lead: show("Checks", { list: findings }) };
  },
};

export const basicAuth = {
  kind: "form",
  fields: [
    { id: "user", label: "Name", type: "text", default: "Aladdin" },
    { id: "word", label: "Password", type: "text", default: "open sesame" },
    { id: "url", label: "Address, for the command", type: "text", default: "https://example.com/", wide: true },
  ],
  output: { label: "Header", file: "header.txt", mono: true },
  compute({ user, word, url }) {
    if (user.includes(":")) problem("The name can't have a colon in it. The colon stands between name and password.");
    const pair = `${user}:${word}`, header = `Authorization: Basic ${toB64(utf8(pair))}`;
    const sh = (s) => `'${s.replace(/'/g, "'\\''")}'`;
    return { text: header, node: commands([["curl", `curl -u ${sh(pair)} ${sh(url)}`], ["JavaScript", `headers: { Authorization: "Basic ${toB64(utf8(pair))}" }`]]), note: "Base64 hides nothing: whoever sees the header has the password. Only send it over https." };
  },
};
