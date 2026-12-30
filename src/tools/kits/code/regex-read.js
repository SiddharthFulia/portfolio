// A regular expression of JavaScript, taken apart and put into words. Called
// only after the browser said that the pattern is fine, so mistakes are not
// looked for here.
const CLASS = { d: "a digit, 0 to 9", D: "anything but a digit", w: "a letter without accents, a digit or _", W: "anything but a letter without accents, a digit or _", s: "a space, a tab or a line end", S: "anything but a space, a tab or a line end" };
const SIGN = { n: "a line end", r: "a carriage return", t: "a tab", f: "a form feed", v: "a vertical tab", 0: "the character with the number 0" };
const PROPS = { L: "a letter", Letter: "a letter", Lu: "a capital letter", Uppercase_Letter: "a capital letter", Ll: "a small letter", Lowercase_Letter: "a small letter", N: "a number sign", Number: "a number sign", Nd: "a digit of any writing", P: "a punctuation mark", Punctuation: "a punctuation mark", S: "a symbol", Symbol: "a symbol", Sc: "a currency sign", Currency_Symbol: "a currency sign", Z: "a separator", Zs: "a space of any kind", M: "an accent or other mark", Mark: "an accent or other mark", Emoji: "an emoji, a digit, # or *", Emoji_Presentation: "an emoji", Extended_Pictographic: "a picture sign", RGI_Emoji: "a whole emoji", Alphabetic: "a letter or a sign used like one", White_Space: "white space", Uppercase: "an upper case character", Lowercase: "a lower case character", ASCII: "one of the 128 ASCII characters", Any: "any character" };
const shown = (s) => (s === " " ? "a space" : s === "\t" ? "a tab" : s === "\n" ? "a line end" : `“${s}”`);

export function readRegex(p, flags = "") {
  let i = 0, groups = 0;
  const wide = /[uv]/.test(flags), sets = flags.includes("v");
  const one = () => { const c = wide ? String.fromCodePoint(p.codePointAt(i)) : p[i]; i += c.length; return c; };

  // After a backslash: { text } for one character, { set } for a class
  const escape = (inClass) => {
    const c = p[i];
    if (CLASS[c]) { i += 1; return { set: CLASS[c] }; }
    if ((c === "p" || c === "P") && wide) {
      const m = /^[pP]\{([^}]+)\}/.exec(p.slice(i)); i += m[0].length;
      const [k, v] = m[1].split("="); const name = v ? (/^(sc|scx|Script|Script_Extensions)$/.test(k) ? `a character of the ${v} writing` : PROPS[v] ?? `a character of the kind ${v}`) : PROPS[k] ?? `a character of the kind ${k}`;
      return { set: c === "P" ? `anything but ${name}` : name };
    }
    let m;
    const rest = p.slice(i);
    if ((m = /^u\{([0-9a-f]+)\}/i.exec(rest)) && wide) { i += m[0].length; return { text: String.fromCodePoint(parseInt(m[1], 16)) }; }
    if ((m = /^u(d[89ab][0-9a-f]{2})\\u(d[c-f][0-9a-f]{2})/i.exec(rest)) && wide) { i += m[0].length; return { text: String.fromCharCode(parseInt(m[1], 16), parseInt(m[2], 16)) }; }
    if ((m = /^(?:u([0-9a-f]{4})|x([0-9a-f]{2}))/i.exec(rest))) { i += m[0].length; return { text: String.fromCharCode(parseInt(m[1] ?? m[2], 16)) }; }
    if ((m = /^c([a-z])/i.exec(rest))) { i += 2; return { text: String.fromCharCode(m[1].charCodeAt(0) % 32), named: `Ctrl+${m[1].toUpperCase()}` }; }
    if (inClass && c === "b") { i += 1; return { text: "\b", named: "a backspace" }; }
    if (SIGN[c] && !(c === "0" && /\d/.test(p[i + 1] ?? ""))) { i += 1; return { text: { n: "\n", r: "\r", t: "\t", f: "\f", v: "\v", 0: "\0" }[c], named: SIGN[c] }; }
    if (/[0-7]/.test(c) && !wide && inClass) { m = /^(?:[0-3][0-7]{0,2}|[4-7][0-7]?)/.exec(rest); i += m[0].length; return { text: String.fromCharCode(parseInt(m[0], 8)) }; }
    return { text: one() };
  };

  const set = () => { // the [ is read already
    const from = i - 1, not = p[i] === "^";
    if (not) i += 1;
    const items = [];
    let how = "";
    while (p[i] !== "]") {
      if (sets && p[i] === "[") { i += 1; const inner = set(); items.push(inner.not ? `anything but ${inner.items.join(" and ")}` : inner.items.join(" or ")); continue; }
      if (sets && (p.startsWith("--", i) || p.startsWith("&&", i))) { how = p.startsWith("--", i) ? "but not " : "that is also "; i += 2; items.push(null, how); continue; }
      const get = () => { if (p[i] !== "\\") return { text: one() }; i += 1; if (sets && p[i] === "q") { const m = /^q\{([^}]*)\}/.exec(p.slice(i)); i += m[0].length; return { set: m[1].split("|").map(shown).join(" or ") }; } return escape(true); };
      const a = get();
      if (p[i] === "-" && p[i + 1] !== "]" && !(sets && p[i + 1] === "-") && a.text != null) {
        const back = i; i += 1;
        const b = get();
        if (b.text != null) { items.push(/^[a-zA-Z0-9]$/.test(a.text) && /^[a-zA-Z0-9]$/.test(b.text) ? `${/\d/.test(a.text) ? "a digit" : flags.includes("i") ? "a letter" : /[a-z]/.test(a.text) ? "a small letter" : "a capital letter"} ${a.text} to ${b.text}` : `${a.named ?? shown(a.text)} to ${b.named ?? shown(b.text)}`); continue; }
        i = back;
      }
      items.push(a.set ?? a.named ?? shown(a.text));
    }
    i += 1;
    const said = [];
    for (let k = 0; k < items.length; k++) { if (items[k] === null) { said.push(`${said.pop() ?? ""}, ${items[k + 1]}${items[k + 2]}`); k += 2; } else said.push(items[k]); }
    return { from, to: i, not, items: said };
  };

  const times = () => {
    const m = /^(?:([*+?])|\{(\d+)(?:(,)(\d*))?\})(\?)?/.exec(p.slice(i));
    if (!m) return null;
    i += m[0].length;
    const [min, max] = m[1] ? { "*": [0, Infinity], "+": [1, Infinity], "?": [0, 1] }[m[1]] : [Number(m[2]), m[3] ? (m[4] ? Number(m[4]) : Infinity) : Number(m[2])];
    const how = min === max ? (min === 1 ? "exactly once" : `exactly ${min} times`) : min === 0 && max === 1 ? "once or not at all" : max === Infinity ? (min === 0 ? "any number of times, or not at all" : min === 1 ? "one or more times" : `${min} times or more`) : min === 0 ? `up to ${max} times` : `${min} to ${max} times`;
    return { text: m[0], how: min === max ? how : `${how}${m[5] ? ", as few as possible" : ""}`, lazy: !!m[5], min, max };
  };

  function choices() {
    const all = [[]];
    while (i < p.length && p[i] !== ")") { if (p[i] === "|") { i += 1; all.push([]); } else { const n = item(all.at(-1)); if (n) all.at(-1).push(n); } }
    return all;
  }
  function item(before) {
    const from = i;
    let n;
    if (p[i] === "(") {
      i += 1;
      let m = /^\?(?:(:)|(=)|(!)|(<=)|(<!)|<([^>]+)>|([ims]*)(?:-([ims]*))?:)/.exec(p.slice(i));
      if (m) i += m[0].length; else m = [];
      let what;
      if (m[2]) what = "Only if this comes next, without taking it"; else if (m[3]) what = "Only if this does not come next"; else if (m[4]) what = "Only if this stands right before"; else if (m[5]) what = "Only if this does not stand right before";
      else if (m[1]) what = "These together"; else if (m[7] != null) what = `These together${m[7] ? `, with ${m[7]} switched on` : ""}${m[8] ? `, with ${m[8]} switched off` : ""}`;
      else { groups += 1; what = m[6] ? `Group ${groups}, called ${m[6]}` : `Group ${groups}`; }
      const kids = choices();
      i += 1;
      n = { kind: m[2] || m[3] || m[4] || m[5] ? "look" : m[1] || m[7] != null ? "together" : "group", what, kids, short: `${p.slice(from, from + 1 + (m[0]?.length ?? 0))}…)` };
    } else if (p[i] === "[") {
      i += 1; const s = set();
      n = { kind: "set", what: !s.items.length ? (s.not ? "any character, also a line end" : "nothing, this never fits") : s.not ? `one character that is not ${s.items.join(" or ")}` : s.items.join(" or ") };
    } else if (p[i] === "^") { i += 1; n = { kind: "edge", what: flags.includes("m") ? "the start of a line" : "the start of the text" }; } else if (p[i] === "$") { i += 1; n = { kind: "edge", what: flags.includes("m") ? "the end of a line" : "the end of the text" }; } else if (p[i] === ".") { i += 1; n = { kind: "set", what: flags.includes("s") ? "any character, also a line end" : "any character except a line end" }; } else if (p[i] === "\\") {
      i += 1;
      const c = p[i];
      let m;
      if (c === "b" || c === "B") { i += 1; n = { kind: "edge", what: c === "b" ? "the edge of a word" : "not the edge of a word" }; } else if ((m = /^k<([^>]+)>/.exec(p.slice(i)))) { i += m[0].length; n = { kind: "back", what: `the same text that the group ${m[1]} found` }; } else if ((m = /^[1-9]\d*/.exec(p.slice(i)))) { i += m[0].length; n = { kind: "back", what: `the same text that group ${m[0]} found` }; } else { const e = escape(false); n = e.set ? { kind: "set", what: e.set } : { kind: "text", chars: e.text, named: e.named, what: e.named ?? `the text ${shown(e.text)}` }; }
    } else { const c = one(); n = { kind: "text", chars: c, what: `the text ${shown(c)}` }; }
    n.from = from; n.to = i;
    const t = times();
    if (t) { n.times = t; n.to = i; }
    // Letters next to each other are one text
    const last = before.at(-1);
    if (n.kind === "text" && !n.times && !n.named && last?.kind === "text" && !last.times && !last.named) { last.chars += n.chars; last.to = n.to; last.what = `the text ${shown(last.chars)}`; return null; }
    if (n.kind === "text" && n.chars === " " && !n.times) n.what = "a space";
    return n;
  }
  const kids = choices();
  return { kids, groups };
}

const up = (s) => s[0].toUpperCase() + s.slice(1);
/** The parts as rows: { code, what, times, deep, kind, or }. */
export function explainRegex(p, flags) {
  const rows = [];
  const walk = (kids, deep) => kids.forEach((list, k) => {
    if (kids.length > 1) rows.push({ code: k ? "|" : "", what: k ? "or" : "Either", deep, kind: "or" });
    const at = kids.length > 1 ? deep + 1 : deep;
    if (!list.length) rows.push({ code: "", what: "Nothing at all", deep: at, kind: "text" });
    for (const n of list) { rows.push({ code: n.kids ? `${n.short}${n.times?.text ?? ""}` : p.slice(n.from, n.to), what: up(n.what), times: n.times?.how, deep: at, kind: n.kind }); if (n.kids) walk(n.kids, at + 1); }
  });
  walk(readRegex(p, flags).kids, 0);
  return rows;
}

/** What the browser says about a pattern, in plain words. */
/** The names of the groups in their order, null for one without a name. */
export function groupNames(pattern, flags = "") {
  const out = [];
  let deep = 0; // inside of [ ]
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") i += 1;
    else if (c === "[") deep = flags.includes("v") ? deep + 1 : 1;
    else if (c === "]") deep = flags.includes("v") ? Math.max(0, deep - 1) : 0;
    else if (c === "(" && !deep) { const name = /^\(\?<([^=!>][^>]*)>/.exec(pattern.slice(i, i + 300)); if (name || pattern[i + 1] !== "?") out.push(name?.[1] ?? null); }
  }
  return out;
}
export function regexMistake(message) {
  const m = message.replace(/^Invalid regular expression:\s*(?:\/.*\/[a-z]*:\s*)?/s, "");
  const said = [
    [/nothing to repeat/i, "There is a *, + or ? with nothing in front of it that could be repeated. For the sign itself write \\*, \\+ or \\?."],
    [/unterminated group|missing \)/i, "A bracket ( is never closed. For the sign itself write \\(."], [/unmatched '?\)|unmatched \)/i, "There is a ) without a ( before it. For the sign itself write \\)."],
    [/unterminated character class|missing \]/i, "A [ is never closed. For the sign itself write \\[."], [/\\ at end/i, "The pattern ends with a single \\. For the sign itself write \\\\."],
    [/range out of order/i, "A range in [ ] runs backwards, such as z-a. Write the smaller character first."], [/numbers out of order/i, "In {n,m} the first number has to be the smaller one."],
    [/lone quantifier/i, "With u or v a { needs a \\ in front when you mean the sign itself."], [/incomplete quantifier/i, "A { } is not complete. Write {2}, {2,} or {2,5}, or \\{ for the sign."],
    [/duplicate capture group/i, "Two groups have the same name."], [/invalid capture group name/i, "The name of a group may only have letters, digits and _, and starts with a letter: (?<year>…)."],
    [/invalid named (?:reference|capture referenced)/i, "\\k<name> points to a group that is not there."], [/invalid property name/i, "There is no such class of characters. Known ones are \\p{L}, \\p{Lu}, \\p{N}, \\p{P}, \\p{Emoji}, \\p{Script=Greek}."],
    [/invalid escape|invalid unicode escape|invalid class escape|invalid decimal escape/i, "There is a \\ before a character that needs none. With u or v that is a mistake."], [/invalid character in character class|invalid set operation/i, "With v these signs need a \\ inside of [ ]: ( ) [ ] { } / - | and doubled signs such as &&."],
    [/invalid group/i, "A group starts with (? in a way JavaScript does not know. It knows (?:…), (?=…), (?!…), (?<=…), (?<!…) and (?<name>…)."], [/invalid flags/i, "These flags do not go together. u and v can't be used at the same time."],
  ].find(([r]) => r.test(m));
  return said?.[1] ?? `The browser does not take this pattern: ${m.slice(0, 120)}.`;
}
