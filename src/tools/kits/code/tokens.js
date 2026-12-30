// Signed things: JSON web tokens, webhooks and the header of basic sign-in.
// All of these are secret tools: nothing is saved.
import { problem } from "../../problem.js";
import { asText, commands, fromB64, hexOf, quoted, show, toB64, utf8 } from "./common.js";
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

async function check(alg, key, as, data, signature) {
  const how = ALGS[alg];
  if (!how) return ["warn", "Not checked", `The algorithm ${quoted(String(alg))} is not one this page can check.`];
  const secret = how.name === "HMAC", text = key.trim();
  let jwk = null;
  if (text.startsWith("{")) { try { jwk = JSON.parse(text); if (Array.isArray(jwk.keys)) [jwk] = jwk.keys; } catch { problem("The key starts like JSON but can't be read. Copy the whole key once more."); } }
  if (secret && !jwk && /BEGIN/.test(text)) return ["bad", "Wrong kind of key", `${alg} is signed with a shared secret, not with a key pair. A server that takes a public key as this secret can be fooled.`];
  if (!secret && !jwk && !/BEGIN PUBLIC KEY/.test(text)) return ["warn", "Not checked", `${alg} needs the public key: paste the block that starts with BEGIN PUBLIC KEY, or a JWK.`];
  let k;
  try {
    k = jwk ? await crypto.subtle.importKey("jwk", { ...jwk, use: undefined, key_ops: undefined, ext: true, d: undefined, p: undefined, q: undefined, dp: undefined, dq: undefined, qi: undefined }, how, false, ["verify"])
      : secret ? await crypto.subtle.importKey("raw", as === "b64" ? fromB64(text) : utf8(key), how, false, ["verify"])
      : await crypto.subtle.importKey("spki", fromB64(text.replace(/-----[^-]+-----/g, "")), how, false, ["verify"]);
  } catch (e) { if (e?.name === "Problem") throw e; return ["warn", "Not checked", `This key does not fit the algorithm ${alg}.`]; }
  return await crypto.subtle.verify(how, k, signature, data) ? ["ok", "The signature is right", "The token was made with this key and has not been changed."] : ["bad", "The signature is wrong", "Another key made this token, or somebody changed it."];
}

const CLAIMS = { iss: "Made by", sub: "About", aud: "Meant for", exp: "Ends", nbf: "Not before", iat: "Made", jti: "Number", scope: "May", azp: "App", name: "Name", email: "Email", roles: "Roles" };
const part = (s, what) => { const t = asText(fromB64(s)); let v; try { v = JSON.parse(t); } catch { problem(`The ${what} of this token is not JSON. Is the token complete?`); } if (!v || typeof v !== "object" || Array.isArray(v)) problem(`The ${what} of this token is not a JSON object.`); return v; };

export const jwtReader = {
  kind: "text",
  input: { demo: true, label: "Token", sample: "eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", placeholder: "eyJhbGciOi…", mono: true },
  fields: [
    { id: "key", label: "Key, to check the signature", type: "area", rows: 3, placeholder: "The shared secret, a public key (PEM) or a JWK" },
    { id: "as", label: "The secret is", type: "choice", options: [["text", "Text"], ["b64", "Base64"]] },
  ],
  output: { label: "What it says", file: "token.json", lang: "json", type: "application/json" },
  async run(text, { key, as }) {
    const token = text.trim().replace(/^(?:authorization:\s*)?bearer\s+/i, "").replace(/\s+/g, "");
    const cut = token.split(".");
    if (cut.length === 5) problem("This token is encrypted (JWE), so only the server with the key can read it.");
    if (cut.length !== 3) problem(`A token has three parts with dots between them. This text has ${cut.length}.`);
    const header = part(cut[0], "first part"), payload = part(cut[1], "middle part");
    const now = Date.now() / 1000, findings = [];
    if (/^none$/i.test(header.alg ?? "")) findings.push(["bad", "It is not signed at all", "The algorithm is none. A server must never accept that."]);
    else if (key.trim()) findings.push(await check(header.alg, key, as, utf8(`${cut[0]}.${cut[1]}`), fromB64(cut[2])));
    else findings.push(["info", "The signature was not checked", `It says ${header.alg}. Everybody can read a token; only the signature shows that it is genuine.`]);
    const time = (k) => (Number.isFinite(payload[k]) && Math.abs(payload[k]) < 8.6e12 ? payload[k] : null);
    if (time("exp") != null) findings.push(time("exp") < now ? ["bad", `It ended ${fromNow(time("exp"), now)}`, dayOf(time("exp"))] : ["ok", `It ends ${fromNow(time("exp"), now)}`, dayOf(time("exp"))]);
    else findings.push(["warn", "It never ends", "There is no exp in it. Whoever finds this token can use it for ever."]);
    if (time("nbf") > now) findings.push(["warn", `It starts ${fromNow(time("nbf"), now)}`, dayOf(time("nbf"))]);
    return {
      text: JSON.stringify({ header, payload }, null, 2),
      rows: Object.entries(payload).filter(([k]) => CLAIMS[k]).slice(0, 12).map(([k, v]) => [CLAIMS[k], ["exp", "nbf", "iat"].includes(k) && time(k) != null ? dayOf(v) : typeof v === "string" ? v : JSON.stringify(v), k]),
      lead: show("Token", { parts: cut, findings }),
    };
  },
};

export const jwtMaker = {
  kind: "form",
  fields: [
    { id: "payload", label: "What it says", type: "area", rows: 7, default: '{\n  "sub": "1234567890",\n  "name": "Ada Lovelace",\n  "admin": true\n}' },
    { id: "secret", label: "Secret", type: "text", default: "change-me-please-0123456789abcdef" },
    { id: "alg", label: "Algorithm", type: "choice", options: [["HS256", "HS256"], ["HS384", "HS384"], ["HS512", "HS512"]] },
    { id: "ends", label: "Ends after", type: "choice", options: [["0", "Never"], ["900", "15 minutes"], ["3600", "An hour"], ["86400", "A day"], ["2592000", "30 days"], ["31536000", "A year"]], default: "3600" },
    { id: "iat", label: "Say when it was made", type: "switch", default: true },
  ],
  output: { label: "The token", file: "token.txt", mono: true },
  async compute({ payload, secret, alg, ends, iat }) {
    let body;
    try { body = JSON.parse(payload); } catch (e) { problem(`What the token says has to be JSON. ${/position (\d+)/.test(e.message) ? `Look near character ${/position (\d+)/.exec(e.message)[1]}.` : "A quote or a comma is missing."}`); }
    if (!body || typeof body !== "object" || Array.isArray(body)) problem('Start with { and end with }, for example {"sub": "42"}.');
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
    { id: "body", label: "Body, exactly as it arrived", type: "area", rows: 5, default: "Hello, World!" },
    { id: "time", label: "Timestamp", type: "text", when: (v) => v.from === "slack", hint: "From the header X-Slack-Request-Timestamp." },
    { id: "got", label: "Signature that came with it", type: "text", wide: true, default: "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17", hint: "From the header X-Hub-Signature-256, Stripe-Signature, X-Slack-Signature or X-Shopify-Hmac-Sha256." },
    { id: "hash", label: "Hash", type: "choice", options: [["SHA-256", "SHA-256"], ["SHA-1", "SHA-1"], ["SHA-512", "SHA-512"]], when: (v) => v.from === "hex" || v.from === "b64" },
  ],
  about: "One changed space or line end in the body gives another signature. Sign the raw body, not JSON that was read and written again.",
  output: { label: "The right signature", file: "signature.txt", mono: true },
  async compute({ from, secret, body, time, got, hash }) {
    if (!secret) problem("Write the signing secret of the webhook. You find it where you set the webhook up.");
    let sent = got.trim(), data = body, stamp = "";
    if (from === "stripe") {
      stamp = /\bt=(\d+)/.exec(sent)?.[1] ?? "";
      if (!stamp) problem("Paste the whole Stripe-Signature header. It looks like t=1492774577,v1=5257a8…");
      data = `${stamp}.${body}`; sent = [...sent.matchAll(/v1=([\da-f]+)/gi)].map((m) => m[1]).join(" ");
    }
    if (from === "slack") { if (!/^\d+$/.test(time.trim())) problem("Slack signs a timestamp too. Copy the number from the header X-Slack-Request-Timestamp."); stamp = time.trim(); data = `v0:${stamp}:${body}`; }
    const mac = await hmac(from === "hex" || from === "b64" ? hash : "SHA-256", utf8(secret), utf8(data));
    const right = { github: `sha256=${hexOf(mac)}`, slack: `v0=${hexOf(mac)}`, shopify: toB64(mac), b64: toB64(mac) }[from] ?? hexOf(mac);
    const same = from === "shopify" || from === "b64" ? sent === right : sent.toLowerCase().split(" ").includes(right);
    const old = stamp && Math.abs(Date.now() / 1000 - Number(stamp)) > 300;
    const findings = [!sent ? ["info", "Nothing to compare with yet", "Paste the signature that came with the webhook."] : same ? ["ok", "The signatures are the same", "The body is genuine and nobody changed it."] : ["bad", "The signatures differ", "The secret is another one, or the body is not exactly what was sent."]];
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
