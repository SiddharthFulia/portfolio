// A page that opens itself: the note is inside, locked as in crypt.js, with a small
// program that asks for the password. It works without any network.
import { lockText } from "./crypt.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const OPENER = `
const $ = (id) => document.getElementById(id), locked = $("locked").textContent.replace(/-----[^-]+-----|\\s+/g, "");
if (!window.crypto || !crypto.subtle) $("say").textContent = "This browser can't open it here. Save the file and open it with Chrome, Edge, Firefox or Safari.";
if (window.top === window) $("password").focus();
const open = async () => {
  $("say").textContent = "One moment\\u2026";
  try {
    const all = Uint8Array.from(atob(locked), (c) => c.charCodeAt(0)), head = all.slice(0, 39), v = new DataView(head.buffer), size = v.getUint32(35) + 16;
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode($("password").value.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: head.slice(12, 28), iterations: v.getUint32(8) }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const parts = [];
    for (let at = 39, n = 0; at < all.length; at += size, n++) {
      const iv = new Uint8Array(12); iv.set(head.slice(28, 35)); new DataView(iv.buffer).setUint32(7, n); iv[11] = at + size >= all.length ? 1 : 0;
      parts.push(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: head }, key, all.slice(at, at + size)));
    }
    const plain = new Uint8Array(await new Blob(parts).arrayBuffer()), skip = 4 + new DataView(plain.buffer).getUint32(0);
    $("note").textContent = new TextDecoder().decode(plain.slice(skip));
    $("note").hidden = false; $("ask").hidden = true; $("say").textContent = "";
  } catch (x) { $("say").textContent = "This password does not open it. Check capital letters and spaces."; $("password").select(); }
};
// no real form, because some mail programs and frames block sending one
$("go").addEventListener("click", open);
$("password").addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });`;

export const MOST = 500_000;
/** The whole page as HTML. The title and the hint can be read by everybody. */
export async function notePage({ note, title, hint }, password) {
  const locked = await lockText(note, password);
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${esc(title || "A locked note")}</title>
<style>
:root { color-scheme: light dark; --bg: #f6f5f3; --card: #fff; --ink: #1b1b1f; --soft: #5c5c66; --line: #d8d6d2; --go: #a86c00; }
@media (prefers-color-scheme: dark) { :root { --bg: #0d0d11; --card: #17171c; --ink: #f2f2f5; --soft: #a6a6b2; --line: #35353f; --go: #f2b03d; } }
* { box-sizing: border-box; }
body { display: grid; min-height: 100vh; margin: 0; place-items: center; padding: 1.2rem; font: 16px/1.6 system-ui, sans-serif; color: var(--ink); background: var(--bg); }
main { width: min(38rem, 100%); padding: 1.6rem; border: 1px solid var(--line); border-radius: 18px; background: var(--card); }
h1 { margin: 0 0 0.3rem; font-size: 1.5rem; line-height: 1.25; overflow-wrap: anywhere; }
p { margin: 0 0 1rem; color: var(--soft); overflow-wrap: anywhere; }
label { display: block; margin-bottom: 0.35rem; font-weight: 600; }
input, button { width: 100%; min-height: 48px; border-radius: 12px; font: inherit; }
input { border: 1px solid var(--line); padding: 0 0.9rem; color: inherit; background: var(--bg); }
button { margin-top: 0.8rem; border: 0; font-weight: 600; color: #fff; background: var(--go); }
@media (prefers-color-scheme: dark) { button { color: #1b1300; } }
pre { margin: 0.8rem 0 0; font: inherit; white-space: pre-wrap; overflow-wrap: anywhere; }
[hidden] { display: none; }
#say { margin: 0.9rem 0 0; min-height: 1.6em; }
</style>
<main>
<h1>${esc(title || "A locked note")}</h1>
<div id="ask">
<p>${hint ? `Hint: ${esc(hint)}` : "It opens with the password you were told."}</p>
<label for="password">Password</label>
<input id="password" type="password" autocomplete="off">
<button id="go" type="button">Open the note</button>
</div>
<pre id="note" hidden></pre>
<p id="say" role="status"></p>
</main>
<script type="text/plain" id="locked">
${locked}
</script>
<script>${OPENER}
</script>
</html>
`;
}
