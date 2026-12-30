// SQL on tidy lines. Only spaces, line ends and, if wanted, the case of keywords change.
import { problem } from "../../problem.js";
import { count, lineAt } from "./common.js";

// Databases don't agree on much, so what is not known for certain stays as it was typed:
// two pieces that touched and are both more than a sign never get a space between them.
const QUOTED = (body) => String.raw`(?:[EeNnBbXxRrFf]|[Rr][Bb]|[Bb][Rr]|[Uu]&|_[A-Za-z]\w*)?'${body.replaceAll("Q", "'")}*'|(?:[Uu]&)?"${body.replaceAll("Q", '"')}*"`;
const pieces = (body) => new RegExp([
  String.raw`--[^\n]*`, String.raw`/\*[\s\S]*?\*/`,
  String.raw`\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|\{#[\s\S]*?#\}|\$\{[^{}]*\}|\{[\w.:!-]*\}|%\(\w+\)[a-z]|%[sdf]\b`, // places of a template
  String.raw`[NnQq]?[Qq]'(?:\[[\s\S]*?\]|\([\s\S]*?\)|\{[\s\S]*?\}|<[\s\S]*?>|([!|#~^/])[\s\S]*?\1)'`,
  String.raw`[Ee]'(?:[^'\\]|\\[\s\S]|'')*'`, QUOTED(body), "`(?:``|[^`])*`",
  String.raw`\$((?:[A-Za-z_]\w*)?)\$[\s\S]*?\$\2\$`,
  String.raw`0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*(?:\.(?!\.)[\d_]*)?|\.\d[\d_]*)(?:[eE][-+]?\d+)?`,
  String.raw`(?:@@?|\$|:(?!:)|\?)[\p{L}\p{N}_$#]+`, String.raw`[\p{L}_](?:[\p{L}\p{N}\p{M}_$]|#(?=\w))*`,
  String.raw`(?:(?!--|/\*)[-+*/%=<>!~|&^?:@#])+`, String.raw`\s+`, String.raw`[\s\S]`,
].join("|"), "gyu");
const ESCAPES = pieces(String.raw`(?:[^Q\\]|\\[\s\S]|QQ)`), PLAIN = pieces("(?:[^Q]|QQ)");

const SIGNS = new Set("->> #>> <=> !~~* !~~ !~* ~~* ||/ <-> <#> <+> @@@ -|- <<= >>= <<| |>> &<| |&> @-@ ?|| ?-| @? @@ @> <@ ?| ?& ?- ?# #- #> ## ~* !~ ~~ ~= || <> != !< !> >= <= :: := -> => << >> && &< &> |/ ** // += -= *= /= %= |= &= ^= == |>".split(" "));
/** A run of signs as single ones: =-1 is = and -1, =:id is = and :id. */
function signs(run, next) {
  if (run.length < 2 || SIGNS.has(run)) return [run];
  const last = run.at(-1), rest = run.slice(0, -1);
  if ("-+".includes(last) && !/[~!@#%^&|`?]/.test(rest)) return [...signs(rest, last), last];
  if (last === "?" && (rest.length < 2 || SIGNS.has(rest)) && /[-+*/%=<>]$/.test(rest)) return [rest, last];
  if ((last === ":" || last === "@") && /[\p{L}\p{N}_]/u.test(next) && (rest.length < 2 || SIGNS.has(rest))) return [rest, last];
  return [run];
}

const NEXT = /^\s*($|--|\/\*|(create|alter|drop|select|insert|update|delete|merge|with|begin|declare|grant|revoke|exec|execute|show|set|prompt|commit|rollback|truncate|comment)\b)/i;
const isWord = (t) => /^[\p{L}_][\p{L}\p{N}\p{M}_$#]*$/u.test(t);
function read(src, PIECE) {
  const list = [];
  let line = 1, end = src.indexOf("\n"), stray = false, deep = 0;
  const add = (t, at, more) => { while (end >= 0 && end < at) { line += 1; end = src.indexOf("\n", end + 1); } const word = isWord(t); list.push({ t, up: word ? t.toUpperCase() : t, word, at, row: line, ...more }); };
  const starts = (at) => /(?:^|\n)[ \t]*$/.test(src.slice(Math.max(0, at - 80), at));
  const whole = (at) => { const to = src.indexOf("\n", at); return src.slice(at, to < 0 ? src.length : to).trimEnd(); };
  PIECE.lastIndex = 0;
  for (let m; PIECE.lastIndex < src.length && (m = PIECE.exec(src));) {
    const t = m[0], at = m.index, before = list.at(-1), touches = before && !before.space;
    if (/^\s/.test(t)) { if (before) { before.space = true; if (t.includes("\n")) before.ends = true; } continue; }
    const take = (text, more) => { add(text, at, more); PIECE.lastIndex = at + text.length; };
    if (t === "'" || t === '"' || t === "`") return { wrong: [`The ${t} in line ${lineAt(src, at)} opens a text that never ends.`, [at, at + 1]] };
    if (t.startsWith("/*") || t.startsWith("--")) { add(t, at, { note: true, line: t[0] === "-" }); continue; }
    if (!deep && /^[\\/dg]/i.test(t) && starts(at)) { // whole lines that are meant for the program, not for the database
      const all = whole(at);
      if (/^(\\\S|delimiter\s|go(\s+\d+)?$)/i.test(all) || (all === "/" && NEXT.test(src.slice(at + 1, at + 200)))) { take(all, { alone: true }); continue; }
    }
    if (t[0] === "#" && !(touches && before.word)) {
      const name = /^##?\w+/.exec(src.slice(at, at + 130))?.[0];
      const temp = name && (!starts(at) || /^(FROM|JOIN|INTO|TABLE|UPDATE|ON|AND|OR|EXISTS|SELECT|,|\(|=)$/.test(before?.up ?? ""));
      if (temp) { take(name, { thing: true }); continue; }
      if (name || /^#(\s|$)/.test(src.slice(at, at + 2))) { take(whole(at), { note: true, line: true }); continue; }
    }
    if (t[0] === "/" && src[at + 1] === "*") return { wrong: [`The comment in line ${lineAt(src, at)} never ends.`, [at, at + 2]] };
    if (t === "[" && !(touches && (before.word || /[\]")`]$/.test(before.t)))) { const name = /^\[[^[\]\n'"]*\]/.exec(src.slice(at, at + 300))?.[0]; if (name) { take(name, { thing: true }); continue; } }
    if (/^[-+*/%=<>!~|&^?:@#]/.test(t) && !/[\p{L}\p{N}_'"(]/u.test(t)) {
      let i = at;
      for (const s of signs(t, src[at + t.length] ?? "")) {
        if ((s === ":" || s === "@" || s === "?") && i > at) { const name = /^[@:?][\p{L}\p{N}_$#]*/u.exec(src.slice(i, i + 130))[0]; add(name, i, { thing: true }); PIECE.lastIndex = i + name.length; break; }
        add(s, i, { sign: true, odd: s.length > 1 && !SIGNS.has(s) }); i += s.length;
      }
      continue;
    }
    if (t === "(") deep += 1;
    if (t === ")") deep -= 1;
    if (t === "\\") stray = true;
    add(t, at, { thing: !/^[(),;.[\]]$/.test(t) });
  }
  return { list, stray, even: deep === 0 };
}
/** In MySQL \' goes on with a text, in the standard it ends one. Whichever comes out even is right. */
export function cutSql(src) {
  const a = read(src, ESCAPES), b = /\\['"]/.test(src) ? read(src, PLAIN) : a;
  if (!a.list && !b.list) problem(...a.wrong);
  if (!a.list || !b.list) return a.list ?? b.list;
  if (a.stray !== b.stray) return a.stray ? b.list : a.list;
  if (a.even !== b.even) return a.even ? a.list : b.list;
  // both do: 'C:\', looks like an end and it\'s like a letter
  return (src.match(/\\['"](?![\p{L}\p{N}])/gu)?.length ?? 0) > (src.match(/\\['"](?=[\p{L}\p{N}])/gu)?.length ?? 0) ? b.list : a.list;
}

const set = (s) => new Set(s.trim().split(/\s+/));
const KEY = set(`ADD AFTER ALL ALTER ANALYZE AND ANY AS ASC BEFORE BEGIN BETWEEN BY CASCADE CASE CHECK COLLATE COLUMN COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIMESTAMP DATABASE DECLARE DEFAULT DELETE DESC DISTINCT DO DROP EACH ELSE END ESCAPE EXCEPT EXECUTE EXISTS EXPLAIN
  FALSE FETCH FILTER FIRST FOLLOWING FOR FOREIGN FROM FULL FUNCTION GRANT GROUP HAVING IF ILIKE IN INDEX INNER INSERT INSTEAD INTERSECT INTERVAL INTO IS JOIN KEY LAST LATERAL LEFT LIKE LIMIT LOCKED MATCHED MATERIALIZED MERGE NATURAL NOT NOTHING NULL NULLS OF OFFSET ON ONLY OR ORDER OUTER OVER PARTITION PRECEDING PRIMARY PROCEDURE
  QUALIFY RANGE RECURSIVE REFERENCES RENAME REPLACE RETURNING RETURNS REVOKE RIGHT ROLLBACK ROW ROWS SCHEMA SELECT SET SKIP TABLE TEMP TEMPORARY THEN TO TRIGGER TRUE TRUNCATE UNBOUNDED UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WINDOW WITH`);
// These are names of columns as often as keywords
const SOFT = set("AFTER ANALYZE BEFORE CHECK COLUMN CONFLICT CURRENT DATABASE DECLARE DO EACH ESCAPE EXECUTE FILTER FIRST FOLLOWING FUNCTION IF INDEX INTERVAL KEY LAST LATERAL LOCKED MATCHED MATERIALIZED NOTHING ONLY OVER PARTITION PRECEDING PROCEDURE RANGE RENAME REPLACE ROW ROWS SCHEMA SKIP TEMP TEMPORARY TRIGGER VIEW WINDOW");
const PAIRS = /^(NULLS (FIRST|LAST)|(PRIMARY|FOREIGN|DUPLICATE|UNIQUE) KEY|ROWS? ONLY|(CURRENT|EACH) ROW|DO NOTHING|SKIP LOCKED|\S+ (FOLLOWING|PRECEDING)|(WHEN|NOT) MATCHED|(ROWS|RANGE) \S*)$/;
const AFTER_NAME = set("AS ASC DESC FROM IS IN LIKE ILIKE BETWEEN AND OR THEN ELSE END WHEN NOT NULLS WHERE GROUP ORDER LIMIT ON");
const BIG = new Map(); // by their first word
for (const b of ["WITH", "SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "QUALIFY", "ORDER BY", "LIMIT", "OFFSET", "FETCH", "UNION ALL", "UNION", "INTERSECT", "EXCEPT", "VALUES", "INSERT INTO", "UPDATE", "SET", "DELETE FROM", "RETURNING", "WINDOW", "ON CONFLICT", "ON DUPLICATE KEY UPDATE", "MERGE INTO", "WHEN MATCHED", "WHEN NOT MATCHED"]) { const w = b.split(" "); BIG.set(w[0], [...(BIG.get(w[0]) ?? []), [b, w]]); }
const JOINS = /^((NATURAL )?((LEFT|RIGHT|FULL)( OUTER)?|INNER|CROSS)? ?JOIN|CROSS APPLY|OUTER APPLY)$/;
const LISTS = new Set(["SELECT", "SET", "GROUP BY", "ORDER BY", "VALUES", "WITH", "RETURNING"]);
const WIDTH = 90;

export function tidySql(src, { caps = "upper", step = "  " } = {}) {
  const list = cutSql(src);
  if (!list.length) problem("There is no SQL in this text.");
  const pair = new Map(), open = []; // brackets, and CASE with its END
  list.forEach((k, i) => {
    if (k.t === "(") open.push(i);
    if (k.t === ")") { if (!open.length) problem(`There is one ) too many in line ${lineAt(src, k.at)}.`, [k.at, k.at + 1]); pair.set(open.pop(), i); }
  });
  if (open.length) problem(`The ( in line ${lineAt(src, list[open.at(-1)].at)} is never closed.`, [list[open.at(-1)].at, list[open.at(-1)].at + 1]);
  const isName = (i) => {
    const k = list[i], a = list[i - 1], z = list[i + 1];
    if (a?.t === ".") return true;
    if (!SOFT.has(k.up) || !a || a.t === ";" || PAIRS.test(`${a.up} ${k.up}`)) return false;
    if (/^(ROWS|RANGE)$/.test(k.up) && z?.up === "BETWEEN") return false;
    if (a.up === "AS") return z?.t !== "(";
    if (a.up === "COLUMN") return true;
    return !z || (!z.word && !z.thing && z.t !== "(" && !z.note) || AFTER_NAME.has(z.up);
  };
  const keyed = (k, i) => k.word && KEY.has(k.up) && !isName(i);
  const word = (i) => { const k = list[i]; return caps !== "keep" && keyed(k, i) ? (caps === "upper" ? k.up : k.t.toLowerCase()) : k.t; };
  const big = (i) => { const k = list[i]; if (!k?.word || list[i - 1]?.t === "." || (SOFT.has(k.up) && isName(i))) return undefined; return BIG.get(k.up)?.find(([, w]) => w.every((x, n) => list[i + n]?.word && list[i + n].up === x))?.[0]; };
  const join = (i) => { let s = ""; if (!list[i]?.word || !/^(NATURAL|LEFT|RIGHT|FULL|INNER|CROSS|OUTER|JOIN)$/.test(list[i].up)) return 0; for (let n = 0; n < 4 && list[i + n]?.word; n++) { s += (s ? " " : "") + list[i + n].up; if (/(JOIN|APPLY)$/.test(s)) return JOINS.test(s) ? n + 1 : 0; } return 0; };

  const done = []; // finished lines, and the one being written
  let line = "", last = "", deep = 0, fresh = true, statements = 0;
  const cases = [];
  const nl = (d = deep) => { if (!fresh) done.push(line.trimEnd()); line = step.repeat(Math.max(0, d)); fresh = true; };
  const put = (s, tight) => { if (!fresh && !tight && last !== "(" && last !== "[") line += " "; line += s; last = s.at(-1); fresh = false; };
  const short = (from, to) => { let n = 0; for (let i = from; i <= to; i++) { n += list[i].t.length + 1; if (n > 60 || list[i].note || list[i].alone || (i > from && big(i) === "SELECT")) return false; } return true; };
  const tight = (k, prev, i) => {
    if (!prev) return true;
    if (/^[,;.)\]]$/.test(k.t) || prev.t === "." || k.t === "::" || prev.t === "::") return true;
    if (prev.space) return false;
    if (k.t === "[" || k.odd || prev.odd) return true;
    if ((k.word || k.thing) && (prev.word || prev.thing)) return true;
    return prev.sign && !k.sign && /^[-+@:$~!]$/.test(prev.t) && !!list[i - 2] && !list[i - 2].thing && !(list[i - 2].word && !keyed(list[i - 2], i - 2)) && !/[)\]]/.test(list[i - 2].t);
  };
  const levels = [{ list: "", flat: false, base: 0 }];
  const restart = () => { statements += 1; levels.length = 1; levels[0] = { list: "", flat: false, base: 0 }; cases.length = 0; deep = 0; };
  for (let i = 0; i < list.length; i++) {
    const k = list[i], prev = list[i - 1], now = levels.at(-1);
    if (k.alone) { nl(0); put(k.t); if (/^(go|\/)/i.test(k.t) && levels[0].verb) restart(); levels[0] = { list: "", flat: false, base: 0 }; deep = 0; if (i < list.length - 1) { nl(0); if (/^go/i.test(k.t)) done.push(""); } continue; }
    if (k.note) { if (k.line) { if (prev && prev.row === k.row) put(k.t.trimEnd()); else { nl(); put(k.t.trimEnd()); } nl(cases.at(-1) ? deep + 1 : now.list ? now.base + 1 : now.base); } else put(k.t); continue; }
    if (k.t === "(") {
      const close = pair.get(i), sub = big(i + 1) === "SELECT" || big(i + 1) === "WITH";
      const call = prev && !prev.space && (prev.word || prev.thing), key = prev && keyed(prev, i - 1);
      put("(", !!prev && (prev.t === "(" || (call && !(key && /^(IN|VALUES|FILTER|OVER|AS|USING|AND|OR|NOT|ON|EXISTS|ANY|ALL|THEN|WHEN|ELSE|SELECT|FROM|WHERE|UNION|EXCEPT|INTERSECT)$/.test(prev.up)))));
      const table = levels[0].verb === "CREATE" && levels.length === 1 && !short(i, close);
      const plain = () => { for (let x = i + 1; x < close; x++) if (list[x].word || list[x].note || !(list[x].thing || list[x].t === "," || /^[-+]$/.test(list[x].t))) return false; return true; };
      if (sub || table || !short(i, close)) { levels.push({ list: table ? "TABLE" : "", flat: false, base: deep + 1, sub, close, wide: !sub, over: prev?.up === "OVER", fill: !sub && plain() }); deep += 1; nl(); } else levels.push({ flat: true, base: deep, close, list: "" });
      continue;
    }
    if (k.t === ")") { const was = levels.pop(); if (!was.flat) { deep = was.base - 1; nl(); } put(")", true); continue; }
    if (k.t === ";" && levels.length === 1) { put(";", true); restart(); if (i < list.length - 1 && !list[i + 1].alone && !(list[i + 1].line && list[i + 1].row === k.row)) { nl(); done.push(""); } continue; }
    if (levels.length === 1 && !now.verb) now.verb = k.up;
    if (k.word && k.up === "CASE" && !now.flat && prev?.up !== "END") {
      let n = 1, x = i + 1;
      for (; x < list.length && n && list[x].t !== ";"; x++) if (list[x].word) { if (list[x].up === "CASE") n += 1; if (list[x].up === "END") n -= 1; }
      cases.push(!n && !short(i, x - 1)); if (cases.at(-1)) deep += 1;
    } else if (cases.length && k.word && !now.flat && /^(WHEN|ELSE|END)$/.test(k.up)) {
      const wide = cases.at(-1);
      if (k.up === "END") { cases.pop(); if (wide) deep -= 1; }
      if (wide) { nl(); put(word(i)); continue; }
    }
    if (!now.flat && !now.wide && !cases.length) {
      const j = join(i), b = j ? null : big(i), verb = levels[0].verb;
      const skip = b && ((b === "FROM" && prev?.up === "DISTINCT") || (b === "FROM" && now.verb === "REVOKE") || (b === "SET" && (/^(ALTER|CREATE)$/.test(now.verb) || (now.verb === "MERGE" && prev?.up === "UPDATE"))) || (b === "UPDATE" && prev && /^(FOR|ON|DO|THEN|OR|KEY|BEFORE|AFTER)$/.test(prev.up)) || (b === "VALUES" && (prev?.t === "=" || now.verb === "MERGE")) || /^(GRANT|REVOKE|DENY)$/.test(verb) || (now.verb === "CREATE" && b === "ON CONFLICT") || (/^WHEN/.test(b) && now.verb !== "MERGE") || (b === "WITH" && now.verb === "CREATE" && list[i + 1]?.t !== "("  && !/^(AS|;)$/.test(prev?.up ?? "")));
      if (j || (b && !skip)) {
        nl(now.base);
        const n = j || b.split(" ").length;
        for (let x = 0; x < n; x++) put(word(i + x));
        i += n - 1;
        if (list[i + 1]?.up === "DISTINCT" && b === "SELECT") { put(word(i + 1)); i += 1; }
        now.list = b ?? "";
        if (LISTS.has(b)) { let deeper = 0, commas = 0, size = 0; for (let x = i + 1; x < list.length; x++) { if (/^[([]$/.test(list[x].t)) deeper += 1; if (/^[)\]]$/.test(list[x].t) && --deeper < 0) break; if (list[x].t === ";" || list[x].alone || (!deeper && x > i + 1 && (big(x) || join(x)))) break; size += list[x].t.length + 1; if (list[x].note || (deeper && big(x) === "SELECT")) size += 100; if (!deeper && list[x].t === ",") commas += 1; } now.split = b === "SELECT" || b === "SET" ? commas > 0 && size > 40 : commas > 0 && size > 70; if (now.split) { deep = now.base + 1; nl(); } else deep = now.base; } else { now.split = false; deep = now.base; }
        continue;
      }
      if ((k.up === "AND" || k.up === "OR") && k.word && (/^(WHERE|HAVING|QUALIFY)$/.test(now.list) || (now.list === "" && !/^(CREATE|DROP|ALTER|IF|WHILE)$/.test(now.verb))) && !between(list, i)) { nl(now.base + 1); put(word(i)); continue; }
    }
    if (now.wide && !cases.length && k.word && prev.t !== "(" && ((!now.over && (k.up === "AND" || k.up === "OR") && !between(list, i)) || (now.over && (big(i) === "ORDER BY" || (/^(ROWS|RANGE)$/.test(k.up) && keyed(k, i)))))) { nl(now.base); put(word(i)); continue; }
    if (prev?.ends && prev.t.endsWith("'") && /'/.test(k.t[0])) nl(); // 'a' and 'b' on two lines are one text, on one line a mistake
    const comma = k.t === ",", lonely = comma && fresh; // a comma after a comment stands before the next one
    put(word(i), tight(k, prev, i));
    if (k.t === "[") levels.push({ flat: true, base: deep, list: "", square: true });
    if (k.t === "]" && now.square) levels.pop();
    if (!comma || now.flat || lonely) continue;
    if (now.fill) { if (line.length > WIDTH) nl(now.base); } else if (now.split || now.list === "TABLE" || (now.wide && !now.over)) nl(now.list === "TABLE" || now.wide ? now.base : now.base + 1);
  }
  nl();
  const out = done.join("\n").trim();
  if (levels[0].verb) statements += 1;
  return { text: `${out}\n`, stats: [["Statements", count(statements)], ["Lines", count(out.split("\n").length)]], note: "Names, values and the order of everything stay as you wrote them." };
}
/** Whether this AND belongs to a BETWEEN. */
function between(list, i) {
  if (list[i].up !== "AND") return false;
  let deep = 0;
  for (let k = i - 1; k >= 0; k--) { const t = list[k]; if (t.t === ")") deep += 1; else if (t.t === "(") { if (!deep) return false; deep -= 1; } else if (!deep && t.word) { if (t.up === "BETWEEN") return true; if (/^(AND|OR|WHERE|ON|HAVING|WHEN|CASE|SELECT)$/.test(t.up)) return false; } else if (!deep && t.t === ";") return false; }
  return false;
}
