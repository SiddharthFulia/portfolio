// A small code colourer. It reads one line at a time and carries what is still
// open (a comment, a long string) to the next, so while code streams in only the
// last line is read again. It aims to look right, not to be a parser.
//
// Token = [class, text]: k keyword, s string, n number, c comment, f function,
// t type or tag, p property, v variable, '' the rest.

const words = (s) => new Set(s.split(' '));
const JS = words('abstract any as async await break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield');
const PY = words('and as assert async await break case class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return self True try while with yield');
const SH = words('case do done elif else esac exit export fi for function if in local read return set shift source then unset until while');
const SQL = words('add all alter and as asc between by case constraint create cross default delete desc distinct drop else end exists foreign from full group having in index inner insert into is join key left like limit not null offset on or order outer primary references returning right select set table then union unique update using values view when where with');
const C = words('abstract alignas auto bool boolean break byte case catch char class const constexpr continue default defer delete do double else enum explicit export extends extern false final finally float fn for foreach friend func fun go goto if impl implements import in inline int interface internal is let long loop match mod move mut namespace new nil null nullptr object operator out override package private protected pub public range ref register return sealed select self short signed sizeof static string struct super suspend switch template this throw throws trait true try type typedef typename union unsafe unsigned use using val var virtual void volatile when where while yield chan map');
const RB = words('alias and begin break case class def defined do else elsif end ensure false for if in module next nil not or redo require rescue retry return self super then true undef unless until when while yield');
const PHP = words('abstract and array as break case catch class clone const continue declare default do echo else elseif extends false final finally fn for foreach function global if implements include instanceof interface isset namespace new null or private protected public readonly require return static switch this throw trait true try unset use var while yield');

const slashes = { line: '//', block: ['/*', '*/'] };
const LANGS = {
  js: { kw: JS, ...slashes, long: ['`'], jsx: true },
  py: { kw: PY, line: '#', long: ['"""', "'''"], at: true },
  sh: { kw: SH, line: '#', vars: true, flags: true, first: true },
  sql: { kw: SQL, line: '--', block: ['/*', '*/'], anyCase: true },
  c: { kw: C, ...slashes, hash: true, at: true },
  rb: { kw: RB, line: '#', at: true },
  php: { kw: PHP, ...slashes, vars: true },
  json: { kw: words('true false null'), keys: true },
  yaml: { kw: words('true false null yes no'), line: '#', yaml: true },
  css: { kw: new Set(), block: ['/*', '*/'], css: true },
  html: { markup: true, block: ['<!--', '-->'] },
  diff: { diff: true },
};
const ALIAS = {
  javascript: 'js', jsx: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js', typescript: 'js', node: 'js',
  python: 'py', python3: 'py', bash: 'sh', shell: 'sh', zsh: 'sh', console: 'sh', dockerfile: 'sh', powershell: 'sh', ps1: 'sh',
  mysql: 'sql', postgresql: 'sql', postgres: 'sql', sqlite: 'sql',
  cpp: 'c', 'c++': 'c', cs: 'c', csharp: 'c', 'c#': 'c', java: 'c', go: 'c', golang: 'c', rust: 'c', rs: 'c', swift: 'c', kotlin: 'c', kt: 'c', dart: 'c', scala: 'c',
  ruby: 'rb', yml: 'yaml', toml: 'yaml', ini: 'yaml', jsonc: 'json', json5: 'json', scss: 'css', less: 'css',
  xml: 'html', svg: 'html', vue: 'html', patch: 'diff',
};
const NAMES = {
  js: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', tsx: 'TSX', py: 'Python', sh: 'Shell', bash: 'Bash', shell: 'Shell', zsh: 'Shell', console: 'Terminal', powershell: 'PowerShell', ps1: 'PowerShell',
  sql: 'SQL', c: 'C', cpp: 'C++', 'c++': 'C++', cs: 'C#', csharp: 'C#', 'c#': 'C#', go: 'Go', golang: 'Go', rs: 'Rust', kt: 'Kotlin', rb: 'Ruby', php: 'PHP',
  json: 'JSON', yaml: 'YAML', yml: 'YAML', toml: 'TOML', css: 'CSS', scss: 'SCSS', html: 'HTML', xml: 'XML', svg: 'SVG', md: 'Markdown', text: 'Text', txt: 'Text', plaintext: 'Text', diff: 'Changes', tex: 'LaTeX', latex: 'LaTeX',
};

export const languageName = (lang) => {
  if (!lang) return 'Text';
  const l = lang.toLowerCase();
  return NAMES[l] || lang.charAt(0).toUpperCase() + lang.slice(1);
};
const rulesFor = (lang) => { const l = (lang || '').toLowerCase(); return LANGS[ALIAS[l] || l] || null; };

const STRING = /"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?/y;
const NUMBER = /(?:0[xXbBoO][\da-fA-F_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)[a-zA-Z%]*/y;
const WORD = /[A-Za-z_$][\w$]*/y;
const FLAG = /--?[A-Za-z][\w-]*/y;
const VARIABLE = /\$(?:\{[^}]*\}?|[\w@#?*!-]+)/y;

function readLine(line, rules, open) {
  const out = [];
  const push = (cls, text) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last[0] === cls) last[1] += text; else out.push([cls, text]);
  };
  if (rules.diff) {
    push(/^[+]/.test(line) ? 's' : /^-/.test(line) ? 'd' : /^@@/.test(line) ? 'c' : '', line);
    return { tokens: out, open: null };
  }
  let i = 0;
  const match = (re) => { re.lastIndex = i; const m = re.exec(line); return m ? m[0] : null; };
  let inTag = open?.tag || false;
  let long = open?.end ? open : null;
  let started = false;      // seen the first word of a shell command

  while (i < line.length) {
    if (long) {
      const at = line.indexOf(long.end, i);
      const stop = at < 0 ? line.length : at + long.end.length;
      push(long.cls, line.slice(i, stop));
      i = stop;
      if (at >= 0) long = null;
      continue;
    }
    const c = line[i];
    if (rules.block && line.startsWith(rules.block[0], i)) { push('c', rules.block[0]); i += rules.block[0].length; long = { end: rules.block[1], cls: 'c' }; continue; }
    if (rules.line && line.startsWith(rules.line, i) && (rules.line !== '#' || i === 0 || /[\s;(]/.test(line[i - 1]))) { push('c', line.slice(i)); break; }
    const quote = rules.long?.find((q) => line.startsWith(q, i));
    if (quote) { push('s', quote); i += quote.length; long = { end: quote, cls: 's' }; continue; }

    if (rules.markup) {
      if (!inTag) {
        const tag = /<\/?[\w:-]+|<!\w+/y; const m = match(tag);
        if (m) { push('t', m); i += m.length; inTag = true; continue; }
        const next = line.indexOf('<', i + 1); const stop = next < 0 ? line.length : next;
        push('', line.slice(i, stop)); i = stop; continue;
      }
      if (c === '>' || line.startsWith('/>', i)) { const m = c === '>' ? '>' : '/>'; push('t', m); i += m.length; inTag = false; continue; }
      if (c === '"' || c === "'") { const m = match(STRING); push('s', m); i += m.length; continue; }
      const m = match(/[\w:@.-]+/y);
      if (m) { push('p', m); i += m.length; continue; }
      push('', c); i += 1; continue;
    }

    if (c === '"' || c === "'") {
      const m = match(STRING);
      push(rules.keys && /^\s*:/.test(line.slice(i + m.length)) ? 'p' : 's', m);
      i += m.length; started = true; continue;
    }
    if (rules.vars && c === '$') { const m = match(VARIABLE); if (m) { push('v', m); i += m.length; continue; } }
    if (rules.flags && c === '-' && /\s/.test(line[i - 1] || ' ')) { const m = match(FLAG); if (m) { push('p', m); i += m.length; continue; } }
    if (rules.hash && c === '#' && !line.slice(0, i).trim()) { push('k', line.slice(i)); break; }
    if (rules.at && c === '@') { const m = match(/@[\w.]+/y); if (m) { push('v', m); i += m.length; continue; } }
    if (rules.css) {
      const m = match(/#[\da-fA-F]{3,8}\b/y);
      if (m) { push('n', m); i += m.length; continue; }
      const p = match(/--?[\w-]+|@[\w-]+|[\w-]+/y);
      if (p && !/^\d/.test(p)) {
        const after = line.slice(i + p.length);
        push(p[0] === '@' ? 'k' : /^\s*:(?!:)/.test(after) && !/\{\s*$/.test(after) ? 'p' : /^\(/.test(after) ? 'f' : /^[^;]*\{/.test(after) || line[i - 1] === '.' ? 't' : '', p);
        i += p.length; continue;
      }
    }
    if (rules.yaml && !line.slice(0, i).replace(/^\s*-?\s*/, '')) {
      const m = match(/[\w."'-]+(?=\s*[:=](?:\s|$))|\[[^\]]+\]/y);
      if (m) { push('p', m); i += m.length; continue; }
    }
    if (/\d/.test(c)) { const m = match(NUMBER); push('n', m); i += m.length; continue; }
    const w = match(WORD);
    if (w) {
      const after = line[i + w.length];
      const known = rules.kw.has(rules.anyCase ? w.toLowerCase() : w);
      let cls = '';
      if (rules.jsx && line[i - 1] === '<') cls = 't';
      else if (known && line[i - 1] !== '.') cls = 'k';
      else if (rules.first && !started) cls = 'f';
      else if (after === '(' || (rules === LANGS.c && after === '!' )) cls = 'f';
      else if (/^[A-Z]/.test(w) && w.length > 1) cls = /^[A-Z\d_]+$/.test(w) ? 'v' : 't';
      else if (rules.jsx && after === ':' ) cls = 'p';
      push(cls, w);
      i += w.length;
      started = rules.first ? !/^(?:sudo|then|do|else)$/.test(w) : true;
      continue;
    }
    if (rules.first && /[|&;]/.test(c)) started = false;
    push('', c);
    i += 1;
  }
  return { tokens: out, open: long || (inTag ? { tag: true } : null) };
}

const same = (a, b) => a === b || (a?.end === b?.end && a?.tag === b?.tag && a?.cls === b?.cls);

/**
 * → [{ line, before, tokens, open }]. Pass the last result back in: lines that
 * didn't change keep their object, and so their rendering.
 */
export function highlight(text, lang, previous = []) {
  const rules = rulesFor(lang);
  let open = null;
  return text.split('\n').map((line, i) => {
    const old = previous[i];
    if (old && old.line === line && same(old.before, open)) { open = old.open; return old; }
    const before = open;
    const read = rules ? readLine(line, rules, before) : { tokens: line ? [['', line]] : [], open: null };
    open = read.open;
    return { line, before, ...read };
  });
}
