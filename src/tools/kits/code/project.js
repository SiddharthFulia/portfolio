// The small texts around a project: branch names, commit messages, .gitignore,
// a licence and a README.
import { problem } from "../../problem.js";
import { count, lines, show } from "./common.js";
import { LICENCES } from "./licences.js";

const LETTERS = { ß: "ss", æ: "ae", ø: "o", œ: "oe", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i" };
export const slugOf = (s) => s.replace(/['’]/g, "").toLowerCase().replace(/[ßæøœłđðþı]/g, (c) => LETTERS[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export const branchName = {
  kind: "form",
  fields: [
    { id: "kind", label: "Kind", type: "choice", options: [["feature", "feature"], ["fix", "fix"], ["docs", "docs"], ["chore", "chore"], ["refactor", "refactor"], ["test", "test"], ["release", "release"], ["", "None"]] },
    { id: "ticket", label: "Ticket", type: "text", default: "TEA-42" },
    { id: "what", label: "What it is about", type: "text", wide: true, default: "Let guests order without an account" },
    { id: "most", label: "Longest name", type: "slider", min: 20, max: 100, default: 50, unit: " signs" },
    { id: "from", label: "Start from", type: "text", default: "main" },
  ],
  compute({ kind, ticket, what, most, from }) {
    const words = slugOf(what), no = ticket.trim().replace(/^#/, "").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "");
    if (!words && !no) problem("Write in a few words what the branch is about.");
    const base = from.trim();
    if (base && (/[\s~^:?*[\\]|\.\.|@\{|\/\/|^[/-]|[/.]$|\.lock$/.test(base))) problem("The branch to start from has a sign that git does not allow in names.");
    const head = `${kind ? `${kind}/` : ""}${no}${no && words ? "-" : ""}`, room = Number(most) - head.length;
    let tail = words;
    if (room > 0 && tail.length > room) { tail = tail.slice(0, room + 1); tail = tail.includes("-") ? tail.slice(0, tail.lastIndexOf("-")) : tail.slice(0, room); } else if (room <= 0) tail = "";
    const name = (head + tail).replace(/-+$/, "").replace(/\.lock$/i, "-lock");
    if (name === "HEAD") problem("HEAD is a name that git keeps for itself. Write some words more.");
    return { big: { label: "Branch", value: name }, text: `git switch -c ${name}${base ? ` ${base}` : ""}\ngit push -u origin ${name}\n`, label: "To make it", lang: "shell", file: "branch.txt", note: tail.length < words.length ? "Words at the end were left out to keep it short." : /[^\u0020-\u007e]/.test(name) ? "Git takes these letters, some tools around it do not." : undefined };
  },
};

// ── Commit message ─────────────────────────────────────────────
const TYPES = [["feat", "feat, something new"], ["fix", "fix, a mistake is gone"], ["docs", "docs, only texts"], ["refactor", "refactor, same behaviour"], ["perf", "perf, faster"], ["test", "test"], ["build", "build, tools and packages"], ["ci", "ci"], ["style", "style, only spaces"], ["chore", "chore, everything else"], ["revert", "revert"], ["", "Without a kind"]];
export const wrapAt = (text, n) => text.split("\n").map((l) => { if (/^\s*([-*]|\d+\.)\s/.test(l) && l.length <= n) return l; const pad = /^(\s*(?:[-*]|\d+\.)\s+)/.exec(l)?.[1].length ?? 0; const out = [""]; for (const w of l.split(" ")) { if (out.at(-1).trim() && out.at(-1).length + w.length + 1 > n) out.push(" ".repeat(pad) + w); else out[out.length - 1] += (out.at(-1) && !/^\s*$/.test(out.at(-1)) ? " " : out.at(-1) ? "" : "") + w; } return out.join("\n"); }).join("\n");
export const commitMessage = {
  kind: "form",
  fields: [
    { id: "type", label: "Kind", type: "choice", options: TYPES },
    { id: "scope", label: "Part of the program", type: "text", default: "cart" },
    { id: "what", label: "What it does", type: "text", wide: true, default: "let guests order without an account", hint: "As an order: add, fix, remove. It completes the sentence: this commit will …" },
    { id: "why", label: "Why", type: "area", rows: 4, default: "Every third visitor left at the sign-in page. The address is now asked for at the end, and the account is an offer after the order." },
    { id: "breaks", label: "What stops working for others", type: "text", wide: true, default: "" },
    { id: "refs", label: "Closes", type: "text", default: "#42" },
  ],
  compute({ type, scope, what, why, breaks, refs }) {
    const said = what.trim().replace(/\s+/g, " ");
    if (!said) problem("Write in a few words what the commit does, for example: add a search field.");
    const part = scope.trim().replace(/[()\s]+/g, "-").replace(/^-|-$/g, "");
    const line = `${type}${type && part ? `(${part})` : ""}${breaks.trim() && type ? "!" : ""}${type ? ": " : part ? `${part}: ` : ""}${said}`;
    const foot = [breaks.trim() && wrapAt(`BREAKING CHANGE: ${breaks.trim().replace(/\s+/g, " ")}`, 72).replace(/\n/g, "\n "), ...refs.split(/[,\s]+/).filter(Boolean).map((r) => `Closes ${/^\d+$/.test(r) ? `#${r}` : r}`)].filter(Boolean);
    const text = [line, why.trim() && wrapAt(why.trim(), 72), foot.join("\n")].filter(Boolean).join("\n\n");
    const checks = [], first = said.split(" ")[0];
    if (line.length > 72) checks.push(["bad", `The first line has ${line.length} characters`, "Lists of commits cut it off after 72."]); else if (line.length > 50) checks.push(["info", `The first line has ${line.length} characters`, "Up to 50 is the old rule, 72 still fits everywhere."]); else checks.push(["ok", `The first line has ${line.length} characters`]);
    if (/[.!]$/.test(said) && !/\.\.$/.test(said)) checks.push(["warn", "A full stop at the end", "The first line is a headline and has none."]);
    if (/^(added|fixed|removed|changed|updated|moved|renamed|improved|created|deleted|adds|fixes|removes|changes|updates|adding|fixing|removing|updating)$/i.test(first)) checks.push(["warn", `Write it as an order, not “${first}”`, "Git itself writes Merge and Revert that way."]);
    if (/^(update|fix|change|stuff|wip|misc|changes)$/i.test(said)) checks.push(["warn", "In a year nobody knows what this was", "Say what was updated or fixed."]);
    if (type && /^[A-Z][a-z]/.test(said)) checks.push(["info", "Small letter after the colon", "Most projects write it small there."]);
    if (/^#/m.test(text)) checks.push(["warn", "A line starts with #", "The editor of git throws such lines away. git commit -F keeps them."]);
    return { text: `${text}\n`, label: "Commit message", file: "commit.txt", mono: true, nowrap: true, node: show("Checks", { list: checks }), note: "Save it as a file and use git commit -F commit.txt, or paste it into the editor that git commit opens." };
  },
};

// ── .gitignore ─────────────────────────────────────────────────
const IGNORE = [
  ["env", "Secrets in .env", ".env\n.env.*\n!.env.example\n*.pem\n*.key", true], ["node", "Node.js", "node_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\npnpm-debug.log*\n.npm\n.eslintcache\n*.tsbuildinfo\ncoverage/", true], ["web", "Web builds: Vite, Next.js, Nuxt", "dist/\nbuild/\n.next/\nout/\n.nuxt/\n.output/\n.svelte-kit/\n.vercel\n.netlify", true],
  ["python", "Python", "__pycache__/\n*.py[cod]\n.venv/\nvenv/\n*.egg-info/\n.pytest_cache/\n.mypy_cache/\n.ruff_cache/\n.ipynb_checkpoints/\n.coverage\nhtmlcov/"], ["java", "Java, Kotlin, Android", "target/\n.gradle/\nbuild/\n*.class\n*.jar\n!gradle/wrapper/gradle-wrapper.jar\nlocal.properties\n*.apk\n*.aab"], ["go", "Go", "*.exe\n*.test\n*.out\ngo.work\ngo.work.sum"], ["rust", "Rust", "target/\n**/*.rs.bk"], ["net", "C# and .NET", "[Bb]in/\n[Oo]bj/\n.vs/\n*.user\n*.suo\nTestResults/"], ["php", "PHP", "vendor/\n.phpunit.result.cache\n.phpunit.cache/\nstorage/*.key"], ["ruby", "Ruby", ".bundle/\nvendor/bundle/\nlog/*\ntmp/*\n!log/.keep\n!tmp/.keep"], ["c", "C and C++", "*.o\n*.obj\n*.a\n*.lib\n*.so\n*.dll\n*.exe\nCMakeFiles/\nCMakeCache.txt\ncmake-build-*/"], ["terraform", "Terraform", ".terraform/\n*.tfstate\n*.tfstate.*\n*.tfvars\ncrash.log"],
  ["mac", "macOS", ".DS_Store\n._*\n.AppleDouble", true], ["win", "Windows", "Thumbs.db\nDesktop.ini\n$RECYCLE.BIN/", true], ["code", "VS Code", ".vscode/*\n!.vscode/settings.json\n!.vscode/extensions.json\n!.vscode/launch.json\n!.vscode/tasks.json"], ["idea", "JetBrains", ".idea/\n*.iml"], ["vim", "Vim and Emacs", "*.sw[a-p]\n*~\n\\#*\\#"], ["logs", "Logs and temporary files", "logs/\n*.log\n*.tmp\n*.bak"],
];
export const gitignoreMaker = {
  kind: "form",
  fields: [...IGNORE.map(([id, label, , on]) => ({ id, label, type: "switch", default: !!on })), { id: "own", label: "Your own lines", type: "area", mono: true, rows: 3, default: "", placeholder: "/uploads/" }],
  about: "Lines that are needed twice are written once. Files that git already tracks stay tracked.",
  compute(v) {
    const seen = new Set(), out = [];
    for (const [id, label, text] of IGNORE) { if (!v[id]) continue; const own = text.split("\n").filter((l) => !seen.has(l)); own.forEach((l) => seen.add(l)); if (own.length) out.push(`# ${label}\n${own.join("\n")}`); }
    const more = lines(v.own).map((l) => l.trimEnd()).filter(Boolean);
    if (more.length) out.push(`# This project\n${more.join("\n")}`);
    if (!out.length) problem("Switch on at least one kind of project.");
    return { text: `${out.join("\n\n")}\n`, label: ".gitignore", file: "gitignore.txt", mono: true, lang: "conf", note: v.php && v.ruby ? "vendor/ is ignored for PHP. A Ruby project sometimes keeps it." : "Save it as .gitignore in the top folder. The gitignore tester shows what it hides." };
  },
};

export const licenseTexts = {
  kind: "form",
  fields: [
    { id: "kind", label: "Licence", type: "choice", options: Object.entries(LICENCES).map(([id, l]) => [id, l[0]]) },
    { id: "year", label: "Year", type: "text", default: String(new Date().getFullYear()), when: (v) => LICENCES[v.kind][3] },
    { id: "name", label: "Who owns it", type: "text", default: "", placeholder: "Your name or your company", when: (v) => LICENCES[v.kind][3] },
  ],
  about: "This is the text and no legal advice. When money or a company is involved, ask a lawyer.",
  async compute({ kind, year, name }) {
    const [, spdx, text, needs, [may, must, not]] = LICENCES[kind];
    if (needs && year.trim() && !/^\d{4}(\s*[-,]\s*\d{4})*$/.test(year.trim())) problem("Write the year with four digits, or two years like 2024-2026.");
    const who = `${year.trim()} ${name.trim() || "[your name]"}`.trim();
    const own = text.replace("HOLDER", () => who), whole = kind === "apache" ? (await import("./licence-apache.js")).default : null;
    return { text: whole ?? own, label: spdx, mono: true, nowrap: true, node: whole ? show("CodeBox", { text: own, label: "On top of each file, as a comment", file: "header.txt", mono: true, nowrap: true }) : undefined, file: kind === "unlicense" ? "UNLICENSE" : "LICENSE", rows: [["Others may", may], ["They must", must], ["They get", not], ["In package.json", `"license": "${spdx}"`]], note: needs && !name.trim() ? `Write your name above, it belongs into the ${whole ? "lines for each file" : "text"}.` : whole ? "The licence itself stays as it is. Your name goes on top of each file." : undefined };
  },
};

// ── README ─────────────────────────────────────────────────────
export const readmeMaker = {
  kind: "form",
  fields: [
    { id: "name", label: "Name", type: "text", default: "tea-timer" },
    { id: "what", label: "What it is, in one sentence", type: "text", wide: true, default: "A timer for the command line that knows how long each tea needs." },
    { id: "good", label: "What it can do, one in a line", type: "area", rows: 3, default: "Knows 40 kinds of tea\nRings, or sends a message\nWorks without the internet" },
    { id: "need", label: "What it needs", type: "text", default: "Node.js 20 or newer" },
    { id: "install", label: "Commands to install", type: "area", mono: true, rows: 2, default: "npm install -g tea-timer" },
    { id: "use", label: "An example", type: "area", mono: true, rows: 3, default: "tea-timer green --cups 2" },
    { id: "lang", label: "The example is in", type: "choice", options: [["sh", "Shell"], ["js", "JavaScript"], ["ts", "TypeScript"], ["py", "Python"], ["go", "Go"], ["rust", "Rust"]] },
    { id: "help", label: "For people who want to help", type: "area", mono: true, rows: 3, default: "npm install\nnpm test" },
    { id: "licence", label: "Licence", type: "text", default: "MIT" },
    { id: "toc", label: "List of contents", type: "switch" },
  ],
  compute(v) {
    const name = v.name.trim();
    if (!name) problem("Write the name of the project.");
    const fence = (code, lang) => { const ticks = "`".repeat(Math.max(3, ...[...code.matchAll(/`+/g)].map((m) => m[0].length + 1))); return `${ticks}${lang}\n${code.trim()}\n${ticks}`; };
    const good = lines(v.good).map((l) => l.trim().replace(/^[-*]\s+/, "")).filter(Boolean);
    const parts = [good.length && ["What it can do", good.map((l) => `- ${l}`).join("\n")], (v.install.trim() || v.need.trim()) && ["Install", [v.need.trim() && `You need ${v.need.trim()}.`, v.install.trim() && fence(v.install, "sh")].filter(Boolean).join("\n\n")], v.use.trim() && ["Use", fence(v.use, v.lang)], v.help.trim() && ["Help out", `Ideas and corrections are welcome. To run it from the source:\n\n${fence(v.help, "sh")}`], v.licence.trim() && ["Licence", `${v.licence.trim()}, see [LICENSE](LICENSE).`]].filter(Boolean);
    const text = [`# ${name}`, v.what.trim(), v.toc && parts.map(([h]) => `- [${h}](#${h.toLowerCase().replace(/ /g, "-")})`).join("\n"), ...parts.map(([h, t]) => `## ${h}\n\n${t}`)].filter(Boolean).join("\n\n");
    const missing = [!v.what.trim() && "what it is", !v.install.trim() && "how to install it", !v.use.trim() && "an example"].filter(Boolean);
    return { text: `${text}\n`, label: "README.md", file: "README.md", lang: "markdown", type: "text/markdown", stats: [["Sections", String(parts.length)], ["Words", count(text.split(/\s+/).length)]], note: missing.length ? `Readers look for ${missing.join(" and ")} first.` : "A picture near the top says more than any list. Add one with ![what it shows](picture.png)." };
  },
};
