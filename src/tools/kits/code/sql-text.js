// SQL on tidy lines. Only spaces, line ends and, if wanted, the case of keywords change.
import { problem } from "../../problem.js";
import { count, lineAt } from "./common.js";

const TOKEN = /--[^\n]*|#(?=\s)[^\n]*|\/\*[\s\S]*?\*\/|(?:[EeNnBbXx]|[Uu]&)?'(?:''|\\'|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\$(\w*)\$[\s\S]*?\$\1\$|\[[A-Za-z_][\w ]*\]|\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|\.\d+|[$:@?][\w]+|[\p{L}_][\p{L}\p{N}_$]*|<=>|->>|#>>|\|\||<>|!=|>=|<=|::|:=|->|=>|@>|<@|&&|[(),;.]|[-+*/%=<>!~|&^?:@#]+|\s+|[\s\S]/gu;
export function cutSql(src) {
  const list = [];
  for (const m of src.matchAll(TOKEN)) {
    const t = m[0];
    if (/^\s+$/.test(t)) { if (list.length) list.at(-1).space = true; continue; }
    if (t === "'" || t === '"' || t === "`") problem(`The ${t} in line ${lineAt(src, m.index)} opens a text that never ends.`, [m.index, m.index + 1]);
    if (t === "/*" || (t.startsWith("/*") && !t.endsWith("*/"))) problem(`The comment in line ${lineAt(src, m.index)} never ends.`, [m.index, m.index + 2]);
    list.push({ t, up: /^[\p{L}_]/u.test(t) ? t.toUpperCase() : t, word: /^[\p{L}_][\p{L}\p{N}_$]*$/u.test(t), note: /^(--|\/\*|#\s)/.test(t), line: /^(--|#\s)/.test(t), at: m.index });
  }
  return list;
}
const KEY = new Set(`ADD ALL ALTER ANALYZE AND ANY AS ASC BEGIN BETWEEN BY CASCADE CASE CHECK COLLATE COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIMESTAMP DEFAULT DELETE DESC DISTINCT DO DROP ELSE END ESCAPE EXCEPT EXISTS EXPLAIN
  FALSE FETCH FILTER FIRST FOLLOWING FOR FOREIGN FROM FULL GROUP HAVING IF ILIKE IN INDEX INNER INSERT INTERSECT INTERVAL INTO IS JOIN KEY LAST LATERAL LEFT LIKE LIMIT MATERIALIZED NATURAL NOT NOTHING NULL NULLS OFFSET ON ONLY OR ORDER OUTER OVER PARTITION PRECEDING PRIMARY
  RECURSIVE REFERENCES RENAME REPLACE RETURNING RIGHT ROLLBACK ROW ROWS SELECT SET TABLE TEMPORARY THEN TO TRUE TRUNCATE UNBOUNDED UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WINDOW WITH`.trim().split(/\s+/));
const BIG = ["WITH", "SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT", "OFFSET", "FETCH", "UNION ALL", "UNION", "INTERSECT", "EXCEPT", "VALUES", "INSERT INTO", "UPDATE", "SET", "DELETE FROM", "RETURNING", "WINDOW", "ON CONFLICT", "ON DUPLICATE KEY UPDATE"];
const JOINS = /^((NATURAL )?((LEFT|RIGHT|FULL)( OUTER)?|INNER|CROSS)? ?JOIN|CROSS APPLY|OUTER APPLY)$/;
const LISTS = new Set(["SELECT", "SET", "GROUP BY", "ORDER BY", "VALUES", "WITH", "RETURNING"]);

export function tidySql(src, { caps = "upper", step = "  " } = {}) {
  const list = cutSql(src);
  if (!list.length) problem("There is no SQL in this text.");
  const word = (k) => (k.word && KEY.has(k.up) && list[k.i - 1]?.t !== "." ? (caps === "upper" ? k.up : caps === "lower" ? k.t.toLowerCase() : k.t) : k.t);
  list.forEach((k, i) => { k.i = i; });
  const pair = new Map(); // brackets
  const open = [];
  for (const k of list) { if (k.t === "(") open.push(k.i); if (k.t === ")") { if (!open.length) problem(`There is one ) too many in line ${lineAt(src, k.at)}.`, [k.at, k.at + 1]); pair.set(open.pop(), k.i); } }
  if (open.length) problem(`The ( in line ${lineAt(src, list[open.at(-1)].at)} is never closed.`, [list[open.at(-1)].at, list[open.at(-1)].at + 1]);
  const at = (i, words) => words.split(" ").every((w, n) => list[i + n]?.word && list[i + n].up === w);
  const big = (i) => (list[i - 1]?.t === "." ? null : BIG.find((b) => at(i, b)));
  const join = (i) => { let s = ""; for (let n = 0; n < 4 && list[i + n]?.word; n++) { s += (s ? " " : "") + list[i + n].up; if (/(JOIN|APPLY)$/.test(s)) return JOINS.test(s) ? n + 1 : 0; } return 0; };

  const done = []; // finished lines, and the one being written
  let line = "", last = "", deep = 0, fresh = true, statements = 0;
  const nl = (d = deep) => { if (!fresh) done.push(line.trimEnd()); line = step.repeat(Math.max(0, d)); fresh = true; };
  const SIGNS = /[-+*/%=<>!~|&^?:@#$]/;
  const put = (s, tight) => { if (!fresh && last !== " " && last !== "(" && (!tight || (SIGNS.test(last) && SIGNS.test(s[0])))) line += " "; line += s; last = s.at(-1); fresh = false; };
  const short = (from, to) => { let n = 0; for (let i = from; i <= to; i++) { n += list[i].t.length + 1; if (n > 60 || list[i].note || (i > from && big(i) === "SELECT")) return false; } return true; };
  const tightBefore = (k, prev) => k.t === "," || k.t === ")" || k.t === ";" || k.t === "." || k.t === "::" || prev?.t === "." || prev?.t === "::" || prev?.t === "(";
  const levels = [{ list: "", flat: false, base: 0 }];
  for (let i = 0; i < list.length; i++) {
    const k = list[i], prev = list[i - 1], now = levels.at(-1);
    if (k.note) { if (k.line) { if (prev && lineAt(src, prev.at) === lineAt(src, k.at)) put(k.t.trimEnd()); else { nl(); put(k.t.trimEnd()); } nl(now.list ? now.base + 1 : now.base); } else put(k.t); continue; }
    if (k.t === "(") {
      const close = pair.get(i), sub = big(i + 1) === "SELECT" || big(i + 1) === "WITH", call = prev && !prev.space && (prev.word || /^["`\]]/.test(prev.t.at(-1)));
      put("(", call && !(KEY.has(prev.up) && !/^(IN|VALUES|FILTER|OVER)$/.test(prev.up) ? false : /^(IN|VALUES|FILTER|OVER)$/.test(prev.up)));
      const table = /^(CREATE)$/.test(levels[0].verb ?? "") && levels.length === 1 && !short(i, close);
      if (sub || table || !short(i, close)) { levels.push({ list: table ? "TABLE" : "", flat: false, base: deep + 1, sub, close, wide: !sub }); deep += 1; nl(); } else levels.push({ flat: true, base: deep, close, list: "" });
      continue;
    }
    if (k.t === ")") { const was = levels.pop(); if (!was.flat) { deep = was.base - 1; nl(); put(")", true); fresh = false; } else put(")", true); continue; }
    if (k.t === ";" && levels.length === 1) { put(";", true); statements += 1; levels.length = 1; levels[0] = { list: "", flat: false, base: 0 }; deep = 0; if (i < list.length - 1) { nl(); done.push(""); } continue; }
    if (levels.length === 1 && !now.verb) now.verb = k.up;
    if (!now.flat && !now.wide) {
      const j = join(i), b = j ? null : big(i);
      const skip = b && ((b === "FROM" && now.list === "" && now.verb !== "SELECT" && prev?.up === "DISTINCT") || (b === "SET" && now.verb === "ALTER") || (b === "UPDATE" && /^(FOR|ON|DO)$/.test(prev?.up)) || (b === "VALUES" && prev?.t === "=") || (b === "SELECT" && now.verb === "GRANT") || (now.verb === "CREATE" && b === "ON CONFLICT"));
      if (j || (b && !skip && !(now.verb === "CREATE" && b === "SET"))) {
        nl(now.base);
        const n = j || b.split(" ").length;
        for (let x = 0; x < n; x++) put(word(list[i + x]));
        i += n - 1;
        if (list[i + 1]?.up === "DISTINCT" && b === "SELECT") { put(word(list[i + 1])); i += 1; }
        now.list = b ?? "";
        now.on = !!j;
        if (LISTS.has(b)) { let deeper = 0, commas = 0, size = 0; for (let x = i + 1; x < list.length; x++) { if (list[x].t === "(") deeper += 1; if (list[x].t === ")" && --deeper < 0) break; if (list[x].t === ";" || (!deeper && x > i + 1 && (big(x) || join(x)))) break; size += list[x].t.length + 1; if (list[x].note || (deeper && big(x) === "SELECT")) size += 100; if (!deeper && list[x].t === ",") commas += 1; } now.split = b === "SELECT" || b === "SET" ? commas > 0 && size > 40 : commas > 0 && size > 70; if (now.split) { deep = now.base + 1; nl(); } else deep = now.base; } else { now.split = false; deep = now.base; }
        continue;
      }
      if ((k.up === "AND" || k.up === "OR") && k.word && /^(WHERE|HAVING|)$/.test(now.list) && !between(list, i)) { nl(now.base + 1); put(word(k)); continue; }
    }
    if (now.wide && k.word && (k.up === "AND" || k.up === "OR") && !between(list, i)) { nl(now.base); put(word(k)); continue; }
    const sign = prev && /^[-+]$/.test(prev.t) && (!list[i - 2] || /^[(,=<>+*/%-]+$/.test(list[i - 2].t) || (list[i - 2].word && KEY.has(list[i - 2].up)));
    put(word(k), tightBefore(k, prev) || sign || (prev && !prev.space && /^[@:$]$/.test(prev.t)));
    if (k.t === "," && !now.flat && (now.split || now.list === "TABLE" || (now.wide && now.list !== "TABLE"))) nl(now.list === "TABLE" || now.wide ? now.base : now.base + 1);
  }
  nl();
  const out = done.join("\n").trim();
  if (list.at(-1).t !== ";") statements += 1;
  return { text: `${out}\n`, stats: [["Statements", count(statements)], ["Lines", count(out.split("\n").length)]], note: "Names, values and the order of everything stay as you wrote them." };
}
/** Whether this AND belongs to a BETWEEN. */
function between(list, i) {
  if (list[i].up !== "AND") return false;
  let deep = 0;
  for (let k = i - 1; k >= 0; k--) { const t = list[k]; if (t.t === ")") deep += 1; else if (t.t === "(") { if (!deep) return false; deep -= 1; } else if (!deep && t.word) { if (t.up === "BETWEEN") return true; if (/^(AND|OR|WHERE|ON|HAVING|WHEN|CASE)$/.test(t.up)) return false; } }
  return false;
}
