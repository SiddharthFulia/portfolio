// What is done with a pattern: every match, or a yes or no for each line.
export function work({ source, flags, text, swap, list }) {
  const re = new RegExp(source, flags);
  if (list) return list.map((l) => { re.lastIndex = 0; return re.test(l); });
  const found = [];
  let n = 0, out = "", from = 0;
  for (const m of text.matchAll(re)) {
    n += 1;
    const to = swap === null ? m[0] : fill(swap, m, text);
    out += text.slice(from, m.index);
    if (found.length < 2000) found.push([m.index, m.index + m[0].length, out.length, out.length + to.length]);
    out += to;
    from = m.index + m[0].length;
  }
  return { n, found, text: out + text.slice(from) };
}

/** $1, $<name>, $& and $$ in the replacement, as in JavaScript. */
function fill(swap, m, text) {
  if (!swap.includes("$")) return swap;
  return swap.replace(/\$(?:([$&`'])|(\d{1,2})|<([^>]*)>)/g, (all, sign, digits, name) => {
    if (sign) return { $: "$", "&": m[0], "`": text.slice(0, m.index), "'": text.slice(m.index + m[0].length) }[sign];
    if (digits !== undefined) { const two = Number(digits); if (two && two < m.length) return m[two] ?? ""; const one = Number(digits[0]); return digits.length > 1 && one && one < m.length ? (m[one] ?? "") + digits[1] : all; }
    return m.groups ? m.groups[name] ?? "" : all;
  });
}
