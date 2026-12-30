// One request in the words of several languages, and back into a curl command.
import { problem } from "../../problem.js";
import { utf8 } from "./common.js";
import { basic, readCurl } from "./curl-read.js";
import { readFetch } from "./fetch-read.js";

const js = (s) => JSON.stringify(s), key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : js(k)), inner = (t, pad) => t.replace(/\n/g, `\n${pad}`);
const isJson = (r) => r.headers.some(([k, v]) => /^content-type$/i.test(k) && /[/+]json\b/i.test(v));
/** The value of a JSON body, when writing it again gives the same text. Otherwise it stays a text. */
const jsonBody = (r) => {
  if (r.body?.text == null || !isJson(r)) return undefined;
  const bare = r.body.text.replace(/("(?:[^"\\]|\\.)*")|\s+/g, "$1");
  try { const v = JSON.parse(r.body.text); return JSON.stringify(v) === bare && !bare.includes('"__proto__"') && typeof v === "object" ? v : undefined; } catch { return undefined; }
};
const jsObject = (v) => JSON.stringify(v, null, 2).replace(/^(\s*)"([A-Za-z_$][\w$]*)":/gm, "$1$2:").replace(/(["\d}\]el])$(?=\n\s*[}\]])/gm, "$1,");
const formText = (t) => { const p = new URLSearchParams(t), keys = [...p.keys()]; return keys.length && new Set(keys).size === keys.length && !keys.includes("__proto__") && !keys.some((k) => /^\d+$/.test(k)) && p.toString() === t ? Object.fromEntries(p) : null; };
const baseName = (f) => f.split(/[\\/]/).at(-1);
const wantsJson = (r) => isJson(r) || r.headers.some(([k, v]) => /^accept$/i.test(k) && /json/i.test(v));
const jsForm = (r) => `const form = new FormData();\n${r.body.form.map((p) => (p.file == null ? (p.type ? `form.append(${js(p.name)}, new Blob([${js(p.value)}], { type: ${js(p.type)} }));` : `form.append(${js(p.name)}, ${js(p.value)});`) : p.asText ? `form.append(${js(p.name)}, await readFile(${js(p.file)}, "utf8"));` : `form.append(${js(p.name)}, await openAsBlob(${js(p.file)}${p.type ? `, { type: ${js(p.type)} }` : ""}), ${js(p.filename ?? baseName(p.file))});`)).join("\n")}\n\n`;
/** What a script in JavaScript needs before the request, and its body. */
const jsParts = (r) => {
  const b = r.body, imports = [], add = (what, from) => imports.push(`import { ${what} } from "${from}";\n`);
  if (b?.form?.some((p) => p.file != null && !p.asText)) add("openAsBlob", "node:fs");
  if (b?.form?.some((p) => p.asText) || b?.file) add("readFile", "node:fs/promises");
  const v = jsonBody(r), f = b?.text != null && v === undefined && r.headers.some(([k, x]) => /^content-type$/i.test(k) && x === "application/x-www-form-urlencoded") ? formText(b.text) : null;
  return { top: imports.join("") + (imports.length ? "\n" : "") + (b?.form ? jsForm(r) : ""), text: !b ? null : b.form ? "form" : b.file ? `await readFile(${js(b.file)})` : null, json: v, form: f, plain: b?.text };
};
const jsHeads = (list) => `{\n${list.map(([k, v]) => `  ${key(k)}: ${js(v)},`).join("\n")}\n}`;

const WRITE = {
  fetch(r) {
    const { top, text, json, form, plain } = jsParts(r), heads = r.user ? [["Authorization", basic(r.user)], ...r.headers] : r.headers, o = [];
    if (r.method !== "GET") o.push(`method: ${js(r.method)},`);
    if (heads.length) o.push(`headers: ${jsHeads(heads)},`);
    if (r.body) o.push(`body: ${text ?? (json !== undefined ? `JSON.stringify(${jsObject(json)})` : form ? `new URLSearchParams(${jsObject(form)})` : js(plain))},`);
    if (r.timeout) o.push(`signal: AbortSignal.timeout(${r.timeout * 1000}),`);
    return `${top}const response = await fetch(${js(r.url)}${o.length ? `, {\n  ${inner(o.join("\n"), "  ")}\n}` : ""});\n${r.method === "HEAD" ? "console.log(response.status, Object.fromEntries(response.headers));\n" : `if (!response.ok) throw new Error(\`The server answered with \${response.status}\`);\nconst data = await response.${wantsJson(r) ? "json" : "text"}();\nconsole.log(data);\n`}`;
  },
  axios(r) {
    const { top, text, json, form, plain } = jsParts(r), o = [`method: ${js(r.method.toLowerCase())},`, `url: ${js(r.url)},`];
    if (r.headers.length) o.push(`headers: ${jsHeads(r.headers)},`);
    if (r.user) o.push(`auth: { username: ${js(r.user.name)}, password: ${js(r.user.pass)} },`);
    if (r.body) o.push(`data: ${text ?? (json !== undefined ? jsObject(json) : form ? `new URLSearchParams(${jsObject(form)})` : js(plain))},`);
    if (r.timeout) o.push(`timeout: ${r.timeout * 1000},`);
    return `import axios from "axios";\n${top.startsWith("import") ? "" : "\n"}${top}const { ${r.method === "HEAD" ? "status, headers" : "data"} } = await axios({\n  ${inner(o.join("\n"), "  ")}\n});\nconsole.log(${r.method === "HEAD" ? "status, headers" : "data"});\n`;
  },
  python(r) {
    const py = (v, pad = "") => (v === null ? "None" : v === true ? "True" : v === false ? "False" : typeof v !== "object" ? js(v) : Array.isArray(v) ? (v.length ? `[\n${v.map((x) => `${pad}    ${py(x, `${pad}    `)},`).join("\n")}\n${pad}]` : "[]") : Object.keys(v).length ? `{\n${Object.entries(v).map(([k, x]) => `${pad}    ${js(k)}: ${py(x, `${pad}    `)},`).join("\n")}\n${pad}}` : "{}");
    const o = [js(r.url)], v = jsonBody(r), std = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].includes(r.method), ascii = r.user && /^[\x20-\x7e]*$/.test(r.user.name + r.user.pass);
    const heads = r.user && !ascii ? [["Authorization", basic(r.user)], ...r.headers] : r.headers;
    if (heads.length) o.push(`headers=${py(Object.fromEntries(heads), "    ")}`);
    if (ascii) o.push(`auth=(${js(r.user.name)}, ${js(r.user.pass)})`);
    if (r.body?.form) { const files = r.body.form.map((p) => (p.file == null ? `(${js(p.name)}, (None, ${js(p.value)}${p.type ? `, ${js(p.type)}` : ""}))` : p.asText ? `(${js(p.name)}, (None, open(${js(p.file)}, "rb")))` : `(${js(p.name)}, (${js(p.filename ?? baseName(p.file))}, open(${js(p.file)}, "rb")${p.type ? `, ${js(p.type)}` : ""}))`)); o.push(`files=[\n${files.map((f) => `        ${f},`).join("\n")}\n    ]`); }
    else if (r.body?.file) o.push(`data=open(${js(r.body.file)}, "rb")`);
    else if (v !== undefined) o.push(`json=${py(v, "    ")}`);
    else if (r.body) o.push(`data=${js(r.body.text)}${/[^\x00-\x7f]/.test(r.body.text) ? ".encode()" : ""}`);
    if (r.insecure) o.push("verify=False");
    if (r.follow && r.method === "HEAD") o.push("allow_redirects=True");
    o.push(`timeout=${r.timeout || 30}`);
    return `import requests\n\nresponse = requests.${std ? r.method.toLowerCase() : "request"}(\n${std ? "" : `    ${js(r.method)},\n`}${o.map((x) => `    ${x},`).join("\n")}\n)\n${r.method === "HEAD" ? "print(response.status_code, dict(response.headers))" : `response.raise_for_status()\nprint(response.${wantsJson(r) ? "json()" : "text"})`}\n`;
  },
  go(r) {
    const uses = new Set(["fmt", "io", "log", "net/http"]), str = (s) => (/[\n"\\]/.test(s) && !/[`\r]/.test(s) ? `\`${s}\`` : js(s)), check = "if err != nil {\n\tlog.Fatal(err)\n}\n", out = [];
    let body = "nil", type = "";
    if (r.body?.form) {
      uses.add("bytes").add("mime/multipart"); out.push("var body bytes.Buffer\nform := multipart.NewWriter(&body)\n");
      r.body.form.forEach((p, i) => { if (p.file == null) out.push(`form.WriteField(${js(p.name)}, ${str(p.value)})\n`); else { uses.add("os"); if (p.asText) out.push(`text${i}, err := os.ReadFile(${js(p.file)})\n${check}form.WriteField(${js(p.name)}, string(text${i}))\n`); else out.push(`file${i}, err := os.Open(${js(p.file)})\n${check}defer file${i}.Close()\npart${i}, err := form.CreateFormFile(${js(p.name)}, ${js(p.filename ?? baseName(p.file))})\n${check}io.Copy(part${i}, file${i})\n`); } });
      out.push("form.Close()\n"); body = "&body"; type = 'req.Header.Set("Content-Type", form.FormDataContentType())\n';
    } else if (r.body?.file) { uses.add("os"); out.push(`body, err := os.Open(${js(r.body.file)})\n${check}defer body.Close()\n`); body = "body"; }
    else if (r.body) { uses.add("strings"); out.push(`body := strings.NewReader(${str(r.body.text)})\n`); body = "body"; }
    const client = [];
    if (r.timeout) { uses.add("time"); client.push(`Timeout: ${r.timeout % 1 ? `${Math.round(r.timeout * 1000)} * time.Millisecond` : `${r.timeout} * time.Second`},`); }
    if (r.insecure) { uses.add("crypto/tls"); client.push("Transport: &http.Transport{\n\tTLSClientConfig: &tls.Config{InsecureSkipVerify: true},\n},"); }
    const host = r.headers.find(([k]) => /^host$/i.test(k)), heads = r.headers.filter((h) => h !== host);
    out.push(`req, err := http.NewRequest(${js(r.method)}, ${js(r.url)}, ${body})\n${check}${host ? `req.Host = ${js(host[1])}\n` : ""}${heads.map(([k, v]) => `req.Header.Set(${js(k)}, ${str(v)})\n`).join("")}${type}${r.user ? `req.SetBasicAuth(${js(r.user.name)}, ${js(r.user.pass)})\n` : ""}`);
    out.push(client.length ? `client := &http.Client{\n\t${inner(client.join("\n"), "\t")}\n}\nres, err := client.Do(req)\n${check}defer res.Body.Close()\n` : `res, err := http.DefaultClient.Do(req)\n${check}defer res.Body.Close()\n`);
    out.push(`answer, err := io.ReadAll(res.Body)\n${check}fmt.Println(res.Status)\nfmt.Println(string(answer))`);
    return `package main\n\nimport (\n${[...uses].sort().map((u) => `\t"${u}"`).join("\n")}\n)\n\nfunc main() {\n${out.join("\n").split("\n").reduce((s, l) => { const inside = s.raw; if ((l.match(/`/g) ?? []).length % 2) s.raw = !s.raw; s.out.push(inside || !l ? l : `\t${l}`); return s; }, { out: [], raw: false }).out.join("\n")}\n}\n`;
  },
  php(r) {
    const q = (s) => (/[\x00-\x1f]/.test(s) ? `"${s.replace(/[\\"$]/g, "\\$&").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x1f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`)}"` : `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`), o = ["CURLOPT_RETURNTRANSFER => true,"], v = jsonBody(r);
    if (r.method === "HEAD") o.push("CURLOPT_NOBODY => true,", "CURLOPT_HEADER => true,"); else if (r.method === "POST" && r.body) o.push("CURLOPT_POST => true,"); else if (r.method !== "GET") o.push(`CURLOPT_CUSTOMREQUEST => ${q(r.method)},`); else if (r.body) o.push("CURLOPT_CUSTOMREQUEST => 'GET',");
    if (r.headers.length) o.push(`CURLOPT_HTTPHEADER => [\n${r.headers.map(([k, x]) => `    ${q(x === "" ? `${k};` : `${k}: ${x}`)},`).join("\n")}\n],`);
    if (r.user) o.push(`CURLOPT_USERPWD => ${q(`${r.user.name}:${r.user.pass}`)},`);
    const arr = (x, pad = "") => (x === null || typeof x === "boolean" ? String(x) : typeof x === "string" ? q(x) : typeof x !== "object" ? String(x) : Array.isArray(x) ? (x.length ? `[\n${x.map((e) => `${pad}    ${arr(e, `${pad}    `)},`).join("\n")}\n${pad}]` : "[]") : Object.keys(x).length ? `[\n${Object.entries(x).map(([k, e]) => `${pad}    ${q(k)} => ${arr(e, `${pad}    `)},`).join("\n")}\n${pad}]` : "new stdClass()");
    const safe = v !== undefined && !/"\d+":/.test(r.body.text); // numbers as names would become a list
    if (r.body?.form) o.push(`CURLOPT_POSTFIELDS => [\n${r.body.form.map((p) => `    ${q(p.name)} => ${p.file == null ? q(p.value) : p.asText ? `file_get_contents(${q(p.file)})` : `new CURLFile(${q(p.file)}${p.type || p.filename ? `, ${p.type ? q(p.type) : "null"}` : ""}${p.filename ? `, ${q(p.filename)}` : ""})`},`).join("\n")}\n],`);
    else if (r.body?.file) o.push(`CURLOPT_POSTFIELDS => file_get_contents(${q(r.body.file)}),`);
    else if (r.body) o.push(`CURLOPT_POSTFIELDS => ${safe ? `json_encode(${arr(v)})` : q(r.body.text)},`);
    if (r.follow) o.push("CURLOPT_FOLLOWLOCATION => true,");
    if (r.insecure) o.push("CURLOPT_SSL_VERIFYPEER => false,", "CURLOPT_SSL_VERIFYHOST => 0,");
    if (r.timeout) o.push(r.timeout % 1 ? `CURLOPT_TIMEOUT_MS => ${Math.round(r.timeout * 1000)},` : `CURLOPT_TIMEOUT => ${r.timeout},`);
    return `<?php\n\n$curl = curl_init(${q(r.url)});\ncurl_setopt_array($curl, [\n    ${inner(o.join("\n"), "    ")}\n]);\n\n$answer = curl_exec($curl);\nif ($answer === false) {\n    exit('No answer: ' . curl_error($curl));\n}\n\necho curl_getinfo($curl, CURLINFO_RESPONSE_CODE), "\\n", $answer, "\\n";\n`;
  },
  http(r) {
    let u; try { u = new URL(r.url); } catch { problem("The address in it can't be read."); }
    const line = "tea-line-1", has = (k) => r.headers.some((h) => h[0].toLowerCase() === k), b = r.body;
    const text = !b ? "" : b.form ? `${b.form.map((p) => `--${line}\nContent-Disposition: form-data; name="${p.name}"${p.file != null && !p.asText ? `; filename="${p.filename ?? baseName(p.file)}"` : ""}${p.type ? `\nContent-Type: ${p.type}` : p.file != null && !p.asText ? "\nContent-Type: application/octet-stream" : ""}\n\n${p.file != null ? `(what is in ${p.file})` : p.value}`).join("\n")}\n--${line}--\n` : b.file ? `(what is in ${b.file})` : b.text;
    const heads = [...(has("host") ? [] : [["Host", u.host]]), ...(r.user ? [["Authorization", basic(r.user)]] : []), ...(has("accept") ? [] : [["Accept", "*/*"]]), ...r.headers, ...(b?.form ? [["Content-Type", `multipart/form-data; boundary=${line}`]] : b?.text != null && !has("content-length") ? [["Content-Length", String(utf8(b.text).length)]] : [])];
    return `${r.method} ${u.pathname}${u.search} HTTP/1.1\n${heads.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${text}`;
  },
};
const LANGS = { fetch: ["JavaScript, fetch", "js", "request.js"], axios: ["JavaScript, axios", "js", "request.js"], python: ["Python, requests", "python", "request.py"], go: ["Go", "go", "main.go"], php: ["PHP", "php", "request.php"], http: ["The request itself", "http", "request.http"] };

export const curlConverter = {
  kind: "text",
  input: { label: "curl command", demo: true, mono: true, sample: "curl https://api.example.com/v1/orders \\\n  -H 'Authorization: Bearer tk_test_123' \\\n  --json '{\"tea\": \"Assam\", \"bags\": 2, \"gift\": true}'" },
  fields: [{ id: "to", label: "Turn it into", type: "choice", options: Object.entries(LANGS).map(([k, v]) => [k, v[0]]) }],
  output: { label: "Code" },
  run(text, { to }) {
    const r = readCurl(text), [label, lang, file] = LANGS[to], notes = [...r.notes];
    if (to === "fetch" && r.headers.some(([k]) => /^(cookie|host|referer|origin|user-agent|content-length|accept-encoding|sec-.*)$/i.test(k))) notes.push("In a web page the browser does not let you set Cookie, Host, Referer and some others. In Node it works.");
    if ((to === "fetch" || to === "axios") && (r.body?.file || r.body?.form?.some((p) => p.file != null))) notes.push("This reads the file in Node. In a web page take the file from an input instead.");
    if (to === "fetch" && r.method === "GET" && r.body) notes.push("fetch does not send a body with GET. Other languages do.");
    if (!["php", "http"].includes(to) && !r.follow && r.method === "GET") notes.push("This code follows a redirect. curl does that only with -L.");
    if (r.insecure && (to === "fetch" || to === "axios")) notes.push("-k has no counterpart here: the certificate has to be right.");
    else if (r.insecure && to !== "http") notes.push("-k switches the check of the certificate off. Leave it out as soon as you can.");
    if (to === "go" && r.body?.form?.some((p) => p.type)) notes.push("Go writes application/octet-stream as the type of a file.");
    const size = r.body?.text != null ? utf8(r.body.text).length : 0;
    return { text: WRITE[to](r), label, lang, file, stats: [["Method", r.method], ["Headers", String(r.headers.length + (r.user ? 1 : 0))], ["Body", !r.body ? "none" : r.body.form ? `${r.body.form.length} ${r.body.form.length === 1 ? "field" : "fields"}` : r.body.file ? "a file" : `${size.toLocaleString("en-US")} ${size === 1 ? "byte" : "bytes"}`]], note: notes.slice(0, 3).join(" ") || undefined };
  },
};

/** For a shell: names in ${…} are filled in by it, everything else stays as it is. */
const shell = (s) => (typeof s === "string" ? (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`) : s.every((p) => typeof p === "string") ? shell(s.join("")) : `"${s.map((p) => (typeof p === "string" ? p.replace(/[\\"$`!]/g, (c) => (c === "!" ? "\"'!'\"" : `\\${c}`)) : `\${${p.name}}`)).join("")}"`);
export const fetchToCurl = {
  kind: "text",
  input: { label: "fetch call", demo: true, mono: true, sample: "const res = await fetch(\"https://api.example.com/v1/orders\", {\n  method: \"POST\",\n  headers: {\n    \"Content-Type\": \"application/json\",\n    Authorization: `Bearer ${token}`,\n  },\n  body: JSON.stringify({ tea: \"Assam\", bags: 2 }),\n});" },
  fields: [{ id: "one", label: "In one line", type: "switch" }, { id: "show", label: "Show the headers of the answer", type: "switch" }],
  output: { label: "curl command", lang: "shell", file: "request.sh" },
  run(text, { one, show }) {
    const r = readFetch(text), out = [`curl ${shell(r.url)}`], plain = r.method === (r.body ? "POST" : "GET");
    if (r.method === "HEAD") out.push("--head"); else if (!plain) out.push(`-X ${shell(r.method)}`);
    if (r.follow) out.push("-L");
    if (show && r.method !== "HEAD") out.push("-i");
    r.headers.forEach(([k, v]) => out.push(`-H ${shell(v.join("") === "" ? `${k};` : [`${k}: `, ...v])}`));
    if (r.body) out.push(`--data-raw ${shell(r.body)}`);
    const holes = [r.url, r.body ?? [], ...r.headers.map((h) => h[1])].flat().filter((p) => typeof p === "object"), names = [...new Set(holes.map((p) => p.name))], bare = [...new Set(holes.filter((p) => p.bare).map((p) => p.name))], whole = r.body?.length === 1 && r.body[0].bare, and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);
    return { text: `${out.join(one ? " " : " \\\n  ")}\n`, stats: [["Method", r.method], ["Headers", String(r.headers.length)]], note: [names.length ? `Set ${and(names)} in your shell first, for example ${names[0]}=${whole ? "'{ … }'" : bare.includes(names[0]) ? `'"…"'` : "'…'"}.` : "", bare.length && !whole ? `${and(bare)} ${bare.length > 1 ? "stand" : "stands"} for JSON, so a text needs its own quotes there: '"Ada"'.` : "", ...r.notes].filter(Boolean).join(" ") || undefined };
  },
};
