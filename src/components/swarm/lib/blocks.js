// Splits markdown into independent blocks, so a streaming answer only ever
// re-parses its last block. Pure.
//
// Block = { key, kind: 'text' | 'list' | 'table' | 'code', text, lang?, open? }
// `key` is the block's offset in the source and never changes while text is
// appended. `open` marks a code block whose closing fence hasn't arrived.

const FENCE = /^( *)(`{3,}|~{3,})[ \t]*([^\s`]*)/;
const LIST_ITEM = /^ {0,3}(?:[-*+]|\d{1,9}[.)])(?:\s|$)/;
const DELIMITER_ROW = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

function scan(text, from) {
  const blocks = [];
  let start = -1;          // offset of the block being read
  let kind = 'text';
  let lang = '';
  let fence = null;        // closing pattern, while inside a fence
  let bodyStart = 0;
  let blank = false;       // a list may continue after a blank line
  let prevStart = -1;      // previous line, in case it turns out to be a table header

  const close = (end) => {
    if (start >= 0) {
      const body = text.slice(start, end).replace(/\s+$/, '');
      if (body) blocks.push({ key: start, kind, text: body });
    }
    start = -1;
    kind = 'text';
    blank = false;
  };

  let at = from;
  while (at < text.length) {
    let end = text.indexOf('\n', at);
    if (end < 0) end = text.length;
    const line = text.slice(at, end);
    const next = end + 1;

    if (fence) {
      if (fence.test(line)) {
        fence = null;
        if (kind === 'code') {
          blocks.push({ key: start, kind, lang, text: text.slice(bodyStart, Math.max(bodyStart, at - 1)) });
          start = -1;
          kind = 'text';
        }
      }
    } else if (!line.trim()) {
      if (kind === 'list') blank = true; else close(at);
    } else {
      const f = FENCE.exec(line);
      if (f) {
        fence = new RegExp(`^ *${f[2][0]}{${f[2].length},}[ \\t]*$`);
        blank = false;
        if (!(kind === 'list' && start >= 0 && f[1].length >= 2)) {   // a fence inside a list item stays in the list
          close(at);
          start = at;
          kind = 'code';
          lang = f[3];
          bodyStart = Math.min(next, text.length);
        }
      } else {
        const item = LIST_ITEM.test(line);
        if (kind === 'list' && blank && !item && !/^ {2,}|^\t/.test(line)) close(at);
        if (kind === 'table' && !line.includes('|')) close(at);
        blank = false;
        if (start < 0) {
          start = at;
          kind = item ? 'list' : 'text';
        } else if (kind === 'text' && prevStart >= start && line.includes('|') && DELIMITER_ROW.test(line)
          && text.slice(prevStart, at).includes('|')) {
          const header = prevStart;
          close(header);
          start = header;
          kind = 'table';
        }
      }
    }
    prevStart = at;
    at = next;
  }

  if (fence && kind === 'code') blocks.push({ key: start, kind, lang, text: text.slice(bodyStart), open: true });
  else close(text.length);
  return blocks;
}

const DEFINITION = /^ {0,3}\[[^\]\n]+\]:\s+\S+.*$/gm;

// Same words keep their object, and so their rendering.
function reuse(fresh, old) {
  const known = new Map(old.map((b) => [b.key, b]));
  return fresh.map((b) => {
    const was = known.get(b.key);
    return was && was.text === b.text && was.kind === b.kind && was.lang === b.lang && !was.open === !b.open ? was : b;
  });
}

/** Pass the previous result back in and only the unfinished tail is read again. */
export function splitBlocks(text, previous) {
  if (!previous?.blocks.length || !text.startsWith(previous.text)) {
    return { text, blocks: reuse(scan(text, 0), previous?.blocks || []) };
  }
  // A last block of one unfinished line can still join the one before it:
  // "3" after a list becomes its third item once the "." arrives.
  const old = previous.blocks;
  const lastLine = previous.text.lastIndexOf('\n') + 1;
  const keep = Math.max(0, old.length - (old[old.length - 1].key >= lastLine ? 2 : 1));
  return { text, blocks: [...old.slice(0, keep), ...reuse(scan(text, old[keep].key), old.slice(keep))] };
}

/** Reference links are written once but used anywhere, so every block needs them. */
export function definitionsIn(text) {
  return text.includes(']: ') ? (text.match(DEFINITION) || []).join('\n') : '';
}

/** Closes what the model hasn't finished writing, so **bold never flashes as asterisks. */
export function healTail(text) {
  let out = text;
  // A table header with no body yet would show as raw pipes.
  const lineStart = out.lastIndexOf('\n') + 1;
  if (/^\s*\|/.test(out.slice(lineStart))) out = out.slice(0, lineStart);
  // [label](https://exa…  →  label
  out = out.replace(/!?\[([^\]\n]*)\]\([^)\n]*$/, '$1').replace(/!?\[([^\]\n]*)$/, '$1');
  out = out.replace(/(^|\s)(\*{1,3}|_{1,3}|~{1,2}|`+)$/, '$1');
  const ticks = (out.match(/`/g) || []).length;
  if (ticks % 2) return `${out}\``;
  const bold = (out.match(/\*\*/g) || []).length;
  if (bold % 2) return out.endsWith('*') && !out.endsWith('**') ? `${out}*` : `${out.replace(/\s+$/, '')}**`;
  return out;
}

export function splitRow(line) {
  const cells = [''];
  const body = line.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1');
  let code = false;
  for (let i = 0; i < body.length; i += 1) {
    const c = body[i];
    if (c === '\\' && body[i + 1] === '|') { cells[cells.length - 1] += '|'; i += 1; continue; }
    if (c === '`') code = !code;
    if (c === '|' && !code) cells.push(''); else cells[cells.length - 1] += c;
  }
  return cells.map((s) => s.trim());
}

export function parseTable(text) {
  const [head, rule, ...rows] = text.split('\n').filter((l) => l.trim());
  const align = splitRow(rule || '').map((c) => (/^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : 'left'));
  return { head: splitRow(head), align, rows };
}
