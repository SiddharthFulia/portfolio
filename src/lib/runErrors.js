// What a visitor reads when a program of theirs fails: the words of the compiler or of
// the running program, without the names and folders of the place where it ran.
//
//   readRun({ language, ran, stdout, stderr, ms, code, own, limits, compiled, signal })
//     → { stdout, text, note, ended, problems }
//
//   compiled, signal   what our own judge knows and the sandbox doesn't say: whether the program
//             ever started, and what ended it ("Segmentation fault")
//   ended     ok · compile (it never started) · error · slow · loud (printed too much) ·
//             broken (the sandbox itself failed)
//   text      what is left of stderr
//   note      a sentence of ours for what the program could not say itself, else ''.
//             withNote(text, note) puts the two together
//   problems  [{ line, column, kind: 'error' | 'warning', message }], at most 20, errors
//             first. Counted from 1 in the visitor's code; null when it is not known.
//
//   own       for a program that has the visitor's code only as a part: { file, offset, lines }
//             file    the name of that part, when the program names it (#line 1 "your-code")
//             offset  how many lines stand before it
//             lines   how many lines it has; what lies outside is ours and is not shown
//             Left out, a #line 1 "name" in C or C++ is read from the code itself.
//
// What the program printed itself stays as it is. stdout is given back untouched (only the
// C# and TypeScript compilers write there, before the program starts), and in stderr only
// lines change that have exactly the form of a compiler or of a runtime.
//
// The same file is in the website (src/lib/runErrors.js) and on the server
// (services/codeRun/runErrors.js). A test of the server compares the two.

const MOST_PROBLEMS = 20;
const MOST_MESSAGE = 400;

const OURS = /^(?:file0\.code(?:\.\w+)?|main\.(?:c|cpp|py|rs|go)|Main\.java)$/;   // what the sandbox and our judge call every program
const PLACES = /^(?:\/(?:piston|box\/submission|lang|usr|tmp|rustc)\/|node:|<frozen |<anonymous)/;   // where nothing of the visitor is
const KEEPER = /Sandbox keeper received fatal signal \d+[ \t]*(?:\n|$)/;
// The shell of the sandbox about a program that a signal ended
const SHELL = /^\/piston\/packages\/\S+\/run: line \d+: +\d+ ([A-Z][\w/]*(?: [a-z]+)*) *(\(core dumped\) )?\S.*$/;
const NO_BINARY = /^chmod: cannot access '(?:a\.out|binary)': No such file or directory$/;

const oneLine = (s) => s.replace(/\s+/g, ' ').trim().slice(0, MOST_MESSAGE);
const add = (to, list) => { for (const x of list) to.push(x); };
/** Where the last `word` of a line starts, for messages that stand right behind words without an end of line. */
const from = (l, word) => { const at = l.lastIndexOf(word); return at < 0 ? null : [l.slice(0, at), l.slice(at)]; };
const upTo = (n) => `${n.toLocaleString('en-US')} letters`;

// ── Places in the code ─────────────────────────────────────────

/** Tells for a name and a line where that is: { line, column, said }, `hidden` in code of ours,
 *  `library` in somebody else's, and null for a name that no compiler here would write. */
function placesOf({ file, offset = 0, lines = Infinity } = {}, columnOf = (line, column) => column) {
  return (path, line, column) => {
    const name = path.slice(path.lastIndexOf('/') + 1);
    const ours = OURS.test(name), at = Number(line) - offset;
    if (file ? name === file : ours) {
      if (line === undefined) return { said: '' };
      if (at < 1 || at > lines) return { hidden: true, said: '' };
      const col = column ? columnOf(Number(line), Number(column)) : null;
      return { line: at, column: col, said: `line ${at}${col ? `, column ${col}` : ''}` };
    }
    if (ours) return { hidden: true, said: '' };
    if (!PLACES.test(path)) return null;
    return { library: true, said: `${name}${line ? `, line ${line}${column ? `, column ${column}` : ''}` : ''}` };
  };
}

/** gcc and Go count a column in bytes, rustc in characters, an editor in UTF-16 units. */
function columnsOf(language, code, file) {
  const wide = { c: 'bytes', cpp: 'bytes', go: 'bytes', rust: 'characters' }[language];
  if (!wide || !code || !/[^\x00-\x7f]/.test(code)) return undefined;
  const rows = code.split('\n'), before = file ? rows.findIndex((l) => l.startsWith('#line 1 ') && l.includes(`"${file}"`)) + 1 : 0;
  if (file && !before) return undefined;
  return (line, column) => {
    let units = 0, seen = 1;
    for (const c of rows[before + line - 1] ?? '') {
      if (seen >= column) break;
      const n = c.codePointAt(0);
      seen += wide === 'characters' ? 1 : n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4;
      units += c.length;
    }
    return seen >= column ? units + 1 : column;
  };
}

const first = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Line 18, column 17: error: …" */
const headed = (spot, words) => (spot.said ? `${spot.library ? spot.said : first(spot.said)}: ${words}` : words);

// ── Compilers ──────────────────────────────────────────────────
// Each reads from the first line on and gives back the number of lines that were its own.
// With `failed` the program never started, so that every line is the compiler's.

/** The lines of code in a message. Only their numbers change, when code of ours stands before. */
function excerpts({ offset = 0, lines = Infinity } = {}) {
  let skip = false;
  return (l) => {
    const m = /^( *)(\d+)( [|~+-].*| *$)/.exec(l);
    if (!m) return skip ? null : l;
    const at = Number(m[2]) - offset;
    skip = at < 1 || at > lines;
    return skip ? null : offset ? `${String(at).padStart(m[1].length + m[2].length)}${m[3]}` : l;
  };
}

const scrub = (l) => l
  .replace(/(?:\/box\/submission\/|\.\/)?\bfile0\.code(?:\.\w+)?\b/g, 'your code')
  .replace(/\/tmp\/cc\w+\.\w+: ?/g, '')
  .replace(/\/(?:piston|lang|usr|box|rustc)\/[^\s:'"]*\/([^\s/:'"]+)/g, '$1');

function gcc(lines, { place, own, out, problem }, failed) {
  const excerpt = excerpts(own?.file ? undefined : own);
  let shown = null, before = [], via = null, done = 0;        // shown: null outside of a message, false in one about code of ours
  for (let i = 0; i < lines.length; i++) {
    const say = (words) => { add(out, before); out.push(words); before = []; done = i + 1; };
    const l = failed && /^\/tmp\/cc\w+\.o: /.test(lines[i]) ? `ld: ${lines[i]}` : lines[i];
    // gcc keeps five places for the number; a table of the program right behind a warning has its own width
    if ((failed ? /^ *(?:\d+|\+\+\+)? \|/ : /^(?:[ \d]{5,}| {2}\+\+\+) \|/).test(l) && (shown !== null || failed)) {
      const line = shown && excerpt(l);
      if (line) out.push(line);
      done = i + 1;
      continue;
    }
    const include = /^(?:In file included from| +from) ([^\s:]+):(\d+)(?::\d+)?[,:]$/.exec(l);
    if (include) {
      const spot = place(include[1], include[2]);
      if (!spot && !failed) break;
      if (spot?.line) via = spot;
      shown = null;
      continue;
    }
    if (/^collect2: |^compilation terminated\.$/.test(l) || (failed && NO_BINARY.test(l))) { if (!failed) break; continue; }
    const linker = /^(?:(?:\/\S*\/)?(?:[\w-]+-)?ld(?:\.\w+)?: (?:\/\S+?\.o(?::|: ))?)?(?:([^\s:()]*):)?(?:\(\.[^)]*\): )?(.*)$/.exec(l);
    if (linker && /^(?:\/\S*\/)?(?:[\w-]+-)?ld(?:\.\w+)?: |^[^\s:()]*:?\(\.[a-z][^)]*\): /.test(l)) {
      const words = (linker[2].endsWith('first defined here') ? linker[2].split(';', 1)[0] : linker[2]).replace(/ in \/tmp\/cc\w+\.o$/, '').trim();
      const warning = /^warning: /.test(words);
      if (/^in function `/i.test(words)) before = /`_start'/.test(words) ? [] : [first(words)];
      else if (warning || failed) {
        say(words);
        if (words) problem({}, warning ? 'warning' : 'error', words.replace(/^(?:warning|error): /, ''));
      } else break;
      continue;
    }
    const m = /^([^\s:]+):(?:(\d+):(?:(\d+):)?)? +(.*)$/.exec(l), spot = m && place(m[1], m[2], m[3]);
    const told = m && /^(fatal error|error|warning|note|sorry, unimplemented|internal compiler error|Error|Warning): (.*)$/.exec(m[4]);
    if (spot && told) {
      const wrong = !/^(?:[Ww]arning|note)$/.test(told[1]);
      if (wrong && !failed) break;
      shown = !spot.hidden;
      if (spot.hidden && !wrong) { before = []; done = i + 1; continue; }
      if (spot.hidden) before = [];
      say(headed(spot, m[4]));
      if (told[1] !== 'note') problem(spot.line ? spot : via ?? {}, wrong ? 'error' : 'warning', told[2]);
      if (told[1] !== 'note') via = null;
    } else if (spot && /^(?:In|At) .*[:,]$|^Assembler messages:$|^ *(?:required|recursively required|in 'constexpr'|\[ skipping) /.test(m[4])) {
      if (spot.line) via = spot;
      shown = null;
      if (!spot.hidden) before.push(spot.said ? headed(spot, m[4].trim()) : m[4]);
    } else if (failed && /^(?:cc1|cc1plus|gcc|g\+\+|\/\S+\/(?:cc1|cc1plus|gcc|g\+\+)): /.test(l)) {
      const words = l.replace(/^\S+: /, '');
      say(words);
      if (/error: /.test(words)) problem({}, 'error', words.replace(/^.*?error: /, ''));
    } else if (failed) { shown = null; if (l.trim()) say(scrub(l)); } else break;
  }
  if (failed) add(out, before);
  return failed ? lines.length : done;                         // a heading without a message was the program's
}

function rustc(lines, { place, own, out, problem }, failed) {
  const excerpt = excerpts(own);
  let shown = null, wanting = null, mute = false, i = 0;      // mute: about code of ours
  for (; i < lines.length; i++) {
    const l = /^ *\d+ +[|~+-]/.test(lines[i]) ? lines[i] : lines[i].replace(/ (?:in crate|to) `(?:file0(?:\.code)?|main(?:\.rs)?)`/, '');
    const told = /^(error|warning)(?:\[\w+\])?: (.*)$/.exec(l);
    const arrow = /^( *)(-->|:::) (\S.*):(\d+):(\d+)$/.exec(told ? lines[i + 1] ?? '' : l);
    if (told && /^(?:aborting due to |could not compile|\d+ warnings? emitted)/.test(told[2])) {
      while (lines[i + 1] === '') i += 1;
      if (!failed) { i += 1; break; }                          // from here on the program speaks
    } else if (told) {
      const spot = arrow && place(arrow[3], arrow[4], arrow[5]);
      if (!spot && !failed) break;
      mute = !!spot?.hidden;
      wanting = null;
      if (!mute || told[1] === 'error') {
        if (out.length && out.at(-1) !== '') out.push('');
        out.push(l);
        wanting = problem(spot?.line ? spot : {}, told[1], told[2]);
      }
      shown = false;
    } else if (arrow) {
      const spot = place(arrow[3], arrow[4], arrow[5]);
      if (!spot && !failed) break;
      shown = !!spot && !spot.hidden;
      if (shown) out.push(`${arrow[1]}${arrow[2]} ${spot.said}`);
    } else if (/^(?:For more information about |Some errors have detailed explanations: )/.test(l) || NO_BINARY.test(l)) {
      if (!failed) break;
    } else if (/^ *(?:\d+ )?[|~+-](?: |$)|^ *= (?:note|help): |^\.\.\.(?: +\||$)/.test(l) && (shown !== null || failed)) {
      const line = shown ? excerpt(l) : null;
      if (line !== null) out.push(line);
      // "mismatched types" says little without the words beside the arrow. They belong to the
      // last mark of the line, which may be the dashes under something else.
      const marks = wanting && /^ *\| ([ |/_^-]*)(.*)$/.exec(l);
      if (marks?.[1].includes('^')) { if (line !== null && marks[2] && /\^ $/.test(marks[1]) && !/^(?:help|note): /.test(marks[2])) wanting.message = oneLine(`${wanting.message}: ${marks[2]}`); wanting = null; }
    } else if (l === '' || /^(?:note|help): /.test(l)) {
      if (l) wanting = null;
      if (!mute && (l !== '' || out.at(-1) !== '')) out.push(l);
    } else if (failed) out.push(scrub(l));
    else break;
  }
  return i;
}

function javac(lines, { place, out, problem }, failed) {
  let i = 0;
  while (i < lines.length) {
    const l = lines[i], m = /^([^\s:]+\.java):(\d+): (error|warning): (.*)$/.exec(l), spot = m && place(m[1], m[2]);
    if (spot && (failed || m[3] === 'warning')) {
      // The message, the line of code, the arrow under it, and what belongs to that
      let end = i + 1, arrow = -1;
      while (end < lines.length && !/^\S+\.java:\d+: |^\d+ (?:error|warning)s?$|^error: compilation failed$|^Note: /.test(lines[end])) {
        if (arrow < 0 && /^\s*\^$/.test(lines[end])) arrow = end;
        else if (!failed && arrow >= 0 && !/^ {2}\S/.test(lines[end])) break;
        end += 1;
      }
      const column = arrow > i + 1 ? lines[arrow].length : null, symbol = /^ {2}symbol: +(.*)$/.exec(lines[arrow + 1] ?? '');
      if (spot.line) { out.push(headed(spot, `${m[3]}: ${m[4]}`)); add(out, lines.slice(i + 1, end)); }
      else if (m[3] === 'error') out.push(`error: ${m[4]}`);
      if (spot.line || m[3] === 'error') problem(spot.line ? { line: spot.line, column } : {}, m[3], symbol ? `${m[4]}: ${symbol[1]}` : m[4]);
      i = end;
    } else if (/^Note: \S*(?:file0\.code|Main)\.java (?:uses|has) /.test(l)) {
      const words = l.replace(/^Note: \S+ /, 'This program ');
      out.push(words);
      problem({}, 'warning', words);
      i += 1;
    } else if (/^Note: Recompile with -Xlint:\S+ for details\.$/.test(l) || (failed && l === 'error: compilation failed')) i += 1;
    else if (failed || /^\d+ warnings?$/.test(l)) { out.push(failed ? scrub(l) : l); i += 1; } else break;
  }
  return i;
}

const NOT_OURS_TO_SHOW = / \(\/(?:piston|lang|usr)\/[^()]*\)$/;    // "(/piston/packages/…)" at the end of a message

function goc(lines, { place, out, problem }, failed) {
  if (!failed) return 0;
  let shown = true;
  for (const raw of lines) {
    const l = raw.replace(/^vet: /, '');
    const m = /^([^\s:]+):(\d+)(?::(\d+))?: (.*)$/.exec(l), spot = m && place(m[1], m[2], m[3]);
    if (/^# command-line-arguments$|^\t.*\(from \$GO(?:ROOT|PATH)\)$|^exit status \d+$/.test(l)) continue;
    if (spot) {
      const words = m[4].replace(/ in any of:$/, '').replace(/^go: /, '').replace(NOT_OURS_TO_SHOW, '');
      shown = true;
      if (words === 'too many errors') { out.push(words); continue; }
      out.push(headed(spot, words));
      problem(spot.line ? spot : {}, 'error', words);
    } else if (/^\s/.test(l)) {
      const other = /^(\t.* at )([^\s:]+):(\d+)(?::(\d+))?$/.exec(l), there = other && place(other[2], other[3], other[4]);
      if (shown && !there?.hidden) out.push(there ? `${other[1]}${there.said}` : l);
    } else if (l) {
      const words = scrub(l).replace(/^runtime\.main_main·f: /, '');
      out.push(words);
      if (words !== 'too many errors') problem({}, 'error', words);
    }
  }
  return lines.length;
}

/** C# and TypeScript: "file0.code.cs(7,25): error CS1002: ; expected" */
function numbered(lines, { place, out, problem }) {
  let i = 0;
  for (; i < lines.length; i++) {
    const m = /^([^\s(]+)\((\d+),(\d+)\): (error|warning) (\w+: (.*))$/.exec(lines[i]), spot = m && place(m[1], m[2], m[3]);
    if (spot) {
      if (spot.hidden && m[4] === 'warning') continue;
      out.push(headed(spot, `${m[4]} ${m[5]}`));
      problem(spot.line ? spot : {}, m[4], m[6]);
    } else if (i && /^ +\S/.test(lines[i])) out.push(lines[i]);
    else break;
  }
  return i;
}

const COMPILERS = { c: gcc, cpp: gcc, rust: rustc, java: javac, go: goc };

/** Whether this is a compiler that gave up, and no program ever started. */
function neverStarted(language, text, { twice, keepers, place }) {
  const lines = text.split('\n'), last = lines.findLast((l) => l) ?? '';
  const file = /^(?:In file included from )?([^\s:]+):(?:\d+[:,]| (?:In|At|Assembler messages:)(?: |$)|\(\.)/.exec(lines[0]);
  switch (language) {
    case 'c': case 'cpp': return ((file && place(file[1])) || /^(?:(?:\/\S+\/)?ld|cc1|cc1plus|gcc|g\+\+|\/tmp\/cc\w+\.o): /.test(text))
      && (keepers > 1 || twice || (lines.length > 2 && NO_BINARY.test(last)) || (keepers && /^\S+:\d+:\d+: (?:fatal )?error: |undefined reference to /m.test(text)));
    case 'rust': return /^(?:error|warning)(?:\[\w+\])?: /.test(text)
      && (keepers > 1 || NO_BINARY.test(last) || ((twice || keepers) && /^ *--> file0\.code:\d/.test(lines[1]) && /^error(?:\[\w+\]: |: .*\n *--> )/m.test(text)));
    case 'java': return last === 'error: compilation failed' || (keepers && /^\S*file0\.code\.java:\d+: error: /m.test(text) && !/^\tat /m.test(text));
    case 'go': return /^(?:# command-line-arguments\n|(?:\.\/|\/\S+\/)?file0\.code(?:\.go)?:\d+:\d+: |package command-line-arguments|go run: cannot run )/.test(text) && !/^exit status \d+$/.test(last);
    default: return false;
  }
}

/** The sandbox sends what a compiler said twice. The second copy may have been cut off. */
function once(text) {
  const head = text.slice(0, text.indexOf('\n') + 1 || undefined);
  if (!head || text.length > 400_000) return text;
  // Each place costs a look at all of the text, so a text of equal lines gets only so many.
  for (let at = text.indexOf(head, Math.ceil(text.length / 2)), tries = 100; at > 0 && tries; at = text.indexOf(head, at + 1), tries--) {
    const copy = text.slice(at);                               // its last line may be cut in the middle
    if (text[at - 1] === '\n' && (text.startsWith(copy) || (copy.endsWith('\n') && text.startsWith(copy.slice(0, -1))))) return text.slice(0, at);
  }
  // Cut in the middle of its first line
  const end = text.endsWith('\n') ? text.length - 1 : text.length, last = text.lastIndexOf('\n', end - 1) + 1, start = text.slice(last, end);
  return last && start.includes('file0.code') && start.length < head.length - 1 && head.startsWith(start) ? text.slice(0, last) : text;
}

// ── Running programs ───────────────────────────────────────────

function python(lines, { place, out, problem, code }, cut) {
  let last = null, ended = false, traced = false, fatal = null;
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], frame = /^( *)File "([^"]+)", line (\d+)(,? in .*)?$/.exec(l), spot = frame && place(frame[2], frame[3]);
    const warned = !frame && /^(\/\S+|<\w+>):(\d+): (\w*Warning: .*)$/.exec(l), at = warned && place(warned[1], warned[2]);
    // Several exceptions at once stand in a tree of bars.
    const branch = /^( *\| +)File "([^"]+)", line (\d+)(, in .*)?$/.exec(l), leaf = branch && place(branch[2], branch[3]);
    if (leaf) {
      if (leaf.line) { last ??= { line: leaf.line }; out.push(`${branch[1]}${first(leaf.said)}${branch[4] ?? ''}`); continue; }
      while ((lines[i + 1] ?? '').startsWith(`${branch[1]}  `)) i += 1;
      continue;
    }
    const group = last && /^ {2}\| (\w*ExceptionGroup: .*)$/.exec(l);
    if (group) { found.unshift([last, group[1]]); last = null; }
    if (l === 'Traceback (most recent call last):') { last = null; traced = true; }
    if (/^Fatal Python error: /.test(l)) fatal = { words: l, spot: null };
    if (fatal && spot) {                                        // the newest call comes first here
      if (spot.line) { fatal.spot ??= spot; out.push(`${frame[1]}${first(spot.said)}${frame[4] ?? ''}`); }
      continue;
    }
    if (spot) {
      ended = true;
      const top = i;
      while (i + 1 < lines.length && /^ {4}/.test(lines[i + 1]) && !/^ *File "/.test(lines[i + 1])) i += 1;
      const source = lines.slice(top + 1, i + 1);
      if (/^ {2}\[Previous line repeated \d+ more times?\]$/.test(lines[i + 1] ?? '')) { i += 1; source.push(lines[i]); }
      if (!spot.line) { if (!traced) last = {}; continue; }
      // Python shows the line without what stands before it; the arrow counts from there.
      const arrow = source.findIndex((s) => /^ *\^+$/.test(s)), shown = source[arrow - 1];
      const real = String(code ?? '').split('\n')[spot.line - 1];
      const column = arrow > 0 && real !== undefined && real.trim() === shown.trim() ? source[arrow].indexOf('^') - 3 + real.length - real.trimStart().length : null;
      last = { line: spot.line, column: traced ? null : column };
      out.push(`${frame[1]}${first(spot.said)}${frame[4] ?? ''}`);
      add(out, source);
    } else if (at) {
      while (at.hidden && /^ {2}/.test(lines[i + 1] ?? '')) i += 1;
      if (at.hidden) continue;
      out.push(at.line ? headed(at, warned[3]) : warned[3]);
      if (at.line) problem(at, 'warning', warned[3]);
    } else if (ended && (traced ? /^[\p{L}_](?:[\p{L}\p{N}_.]|<locals>)*(?::|$)/u : /^(?:Syntax|Indentation|Tab)Error(?::|$)/).test(l)) {
      const words = l.replace(NOT_OURS_TO_SHOW, '');
      ended = false;
      out.push(words);
      found.unshift([last ?? {}, words]);                       // the one that ended it comes last
      if (!traced && !found[1] && /^(?:Syntax|Indentation|Tab)Error/.test(l) && last?.line) problem.unread = true;
      last = null;
    } else out.push(l);
  }
  for (const [spot, words] of found) problem(spot, 'error', words);
  if (fatal) problem(fatal.spot ?? {}, 'error', fatal.words);
  return !!found.length || !!fatal || (cut && traced && ended);   // cut off before the last line, which names the error
}

function javascript(lines, { place, out, problem }, language, cut) {
  // A compiled .js has other lines than the TypeScript it was made from.
  const at = (path, ...n) => { const spot = place(path.replace(/^file:\/\//, ''), ...n); return spot?.line && language === 'typescript' && !/\.ts$/.test(path) ? { said: '' } : spot; };
  let head = null, error = null, found = false, broken = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    // file:3, the line of code, and an arrow under it. Words without an end of line may stand before.
    const start = /^(.*?)((?:file:\/\/)?\/box\/submission\/[\w.]+|node:[\w/.-]+|undefined|<anonymous(?:_script)?>|evalmachine\.<anonymous>):(\d+)$/.exec(l);
    const mark = start && [2, 3].find((n) => /^\s*\^+\s*$/.test(lines[i + n] ?? ''));
    if (mark) {
      const spot = at(start[2], start[3]);
      if (start[1]) out.push(start[1]);
      if (spot?.line) out.push(first(spot.said));
      if (spot?.line || !spot || !(spot.library || spot.hidden) || /^</.test(start[2])) add(out, lines.slice(i + 1, i + mark + 1));
      head = { spot: spot?.line ? { line: spot.line, column: lines[i + mark].indexOf('^') + 1 } : null };
      error = null;
      i += mark;
      if (!spot?.line && spot && lines[i + 1] === '') i += /^</.test(start[2]) ? 0 : 1;
      continue;
    }
    if (cut && start && i >= lines.length - 3) {                // the line of code was too long to come through whole
      const spot = at(start[2], start[3]);
      if (start[1]) out.push(start[1]);
      if (spot?.line) out.push(first(spot.said));
      if (spot) { found = true; continue; }
    }
    const frame = /^(\s+)at (?:(.*?) \(|(async) )?((?:file:\/\/)?[^\s()]+?):(\d+):(\d+)\)?( \{)?(,)?$/.exec(l), spot = frame && at(frame[4], frame[5], frame[6]);
    const tail = !spot && /^\s+at /.test(l) && /(\((?:<anonymous>|native|index \d+)\)|\))( \{)?(,)?$/.exec(l);
    const inner = tail && (tail[1] !== ')' || l.includes('(eval at ')) && tail;
    if (spot || inner) {
      const brace = spot ? frame[7] : inner[2], comma = (spot ? frame[8] : inner[3]) ?? '';
      if (spot && !spot.library && !spot.hidden) {
        const name = frame[2] === 'Object.<anonymous>' ? '' : frame[2] ?? frame[3];
        if (spot.said || name) out.push(`${frame[1]}at ${name ? `${name}${spot.said ? ` (${spot.said})` : ''}` : spot.said}${brace ?? ''}${comma}`);
        if (error && spot.line && !error.spot) error.spot = spot;
      } else if ((brace || comma) && out.length) out[out.length - 1] += (brace ?? '') + comma;
      continue;
    }
    if (/^\s+\.\.\. \d+ lines matching cause stack trace \.\.\.$/.test(l)) continue;
    if (/^\(Use `(?:node|\w+) --trace-[\w-]+ \.\.\.` to show where /.test(l) || (head && /^Node\.js v\d+\.\d+\.\d+$/.test(l))) continue;
    if (l === 'Require stack:' && /^- \//.test(lines[i + 1] ?? '')) {
      while (/^- \//.test(lines[i + 1] ?? '')) { i += 1; broken ||= lines[i].startsWith('- /piston/packages/'); }
      continue;
    }
    if (/^ {2}requireStack: \[/.test(l) && /[{,]$/.test(out.at(-1) ?? '')) {
      while (!/\]$/.test(lines[i]) && i + 1 < lines.length) i += 1;
      out.push(out.pop().replace(/,$/, ''));
      continue;
    }
    const warned = /^\(node:\d+\) (?:\[\w+\] )?(\w*Warning: .*)$/.exec(l);
    if (warned) { out.push(warned[1]); problem({}, 'warning', warned[1]); continue; }
    if (head && !error && l.trim()) {
      error = { spot: null, words: l.replace(/^Uncaught /, '') };
      const { spot: seen } = head, mineError = error;
      found = true;
      problem.later(() => {
        const s = mineError.spot;
        return [s && (!seen || seen.line === s.line) ? s : seen ?? {}, 'error', mineError.words];
      });
      if (/^SyntaxError: /.test(l) && seen) problem.unread = () => !mineError.spot;
    }
    out.push(l);
  }
  while (found && out.at(-1) === '') out.pop();
  return { found, broken };
}

function java(lines, { place, out, problem }) {
  let head = null, inside = false, found = false, fresh = true;
  const close = () => { if (head) problem(head.spot ?? {}, 'error', head.words); head = null; };
  for (const [i, line] of lines.entries()) {
    // Words of the program without an end of line may stand before it.
    const whole = from(line, 'Exception in thread "'), split = !found && whole && /^[^"]*"[^"]*" \S/.test(whole[1]) && /^\s+at /.test(lines[i + 1] ?? '') ? whole : ['', line];
    if (split[0]) out.push(split[0]);
    const l = split[1];
    const frame = /^(\s+)at ([^()]+)\((?:([\w$.-]+\.(?:java|kt|scala)|your-code)(?::(\d+))?|Native Method|Unknown Source|<generated>)\)$/.exec(l);
    if (frame) {
      inside = true;
      const spot = frame[3] && !frame[2].includes('/') && place(frame[3], frame[4]);   // java.base/…: a module of Java itself
      if (spot?.line) { out.push(`${frame[1]}at ${frame[2]} (${spot.said})`); if (head) head.spot ??= spot; }
      continue;
    }
    if (inside && /^\s+\.\.\. \d+ (?:more|common frames omitted)$/.test(l)) continue;
    const thrown = /^(?:Exception in thread "[^"]*" |(Caused by: ))(.*)$/.exec(l);
    if (thrown && (inside || !thrown[1])) { close(); found = true; head = { words: `${thrown[1] ?? ''}${thrown[2]}`, spot: null }; }
    if (!thrown) inside = false;
    const launcher = fresh && !found && /^error: (.*)$/.exec(l);
    if (launcher && lines.slice(i + 1).every((x) => !x)) { found = true; problem({}, 'error', launcher[1]); }
    if (l) fresh = false;
    out.push(l);
  }
  close();
  return found;
}

function go(lines, sheet, ran) {
  const { place, out, problem } = sheet, HEAD = /^(?:panic: |fatal error: )/;
  let head = null, found = false;
  // What ended it stands right before the first goroutine; the program may have said "panic: " itself before.
  const dump = ran ? -1 : lines.findIndex((l) => /^(?:goroutine \d+ \[|runtime stack:$)/.test(l));
  let start = lines.findLastIndex((l, i) => i < dump && HEAD.test(l));
  if (start < 0) start = lines.findLastIndex((l, i) => i < dump && /panic: |fatal error: /.test(l));
  for (const [i, line] of lines.entries()) {
    const split = i === start && !HEAD.test(line) ? from(line, line.includes('panic: ') ? 'panic: ' : 'fatal error: ') : ['', line];
    if (split[0]) out.push(split[0]);
    const l = split[1];
    const at = /^\t([^\s:]+):(\d+)(?: \+0x[0-9a-f]+)?(?: fp=0x[0-9a-f]+ sp=0x[0-9a-f]+ pc=0x[0-9a-f]+)?$/.exec(l), spot = at && place(at[1], at[2]);
    if (spot) {
      if (spot.line) { out.push(`\t${spot.said}`); if (head) head.spot ??= spot; } else if (/^\S.*\)$|^created by /.test(out.at(-1) ?? '')) out.pop();
      continue;
    }
    if (!ran && !head && (start < 0 || i === start) && HEAD.test(l)) { head = { words: l, spot: null }; found = true; }
    out.push(l);
  }
  // "go run" adds this when the program has ended by itself, right behind its words.
  const status = !ran && out.at(-1) === '' && /exit status \d+$/.exec(out.at(-2) ?? '');
  if (status) { sheet.finished = true; out.splice(-2, 1, ...(status.index ? [out.at(-2).slice(0, status.index)] : [])); }
  if (head) {
    problem(head.spot ?? {}, 'error', head.words);
    // A goroutine of which nothing is left
    for (let i = out.length - 1; i >= 0; i--) if (/^(?:goroutine \d+ \[.*\]|runtime stack):$/.test(out[i]) && !(out[i + 1] ?? '')) out.splice(i, out[i + 1] === '' ? 2 : 1);
    while (out.at(-1) === '' && out.at(-2) === '') out.pop();
  }
  return found;
}

function rust(lines, { place, out, problem }) {
  let open = null, found = false;
  for (const given of lines) {
    // A newer Rust puts the number of the thread behind its name.
    const line = given.replace(/^(thread '[^']*') \(\d+\)(?= (?:panicked at |has overflowed ))/, '$1');
    // Words of the program without an end of line may stand before it.
    const says = open ? -1 : line.indexOf("' panicked at '"), at = says < 0 ? 0 : line.lastIndexOf("thread '", says);
    const behind = at > 0 && /^thread '[^']*' panicked at '.*', (\S+):(\d+):(\d+)$/.exec(line.slice(at));
    const split = behind && place(behind[1], behind[2], behind[3]) ? [line.slice(0, at), line.slice(at)] : ['', line];
    if (split[0]) out.push(split[0]);
    const l = split[1];
    const start = /^thread '.*' panicked at (.*)$/.exec(l);
    if (start) { open = { words: [], next: false }; found = true; }
    const m = open && (/^(.*', )(\S+):(\d+):(\d+)$/.exec(l) ?? /^(thread '.*' panicked at )(\S+?):(\d+):(\d+):$/.exec(l)), spot = m && place(m[2], m[3], m[4]);
    if (spot) {
      const said = !spot.hidden && spot.said;
      out.push(said ? `${m[1]}${said}${l.endsWith(':') ? ':' : ''}` : m[1].replace(/, $| at $/, ''));
      if (l.endsWith(':')) { open.next = true; open.spot = spot; continue; }
      const words = [...open.words, m[1]].join(' ').replace(/^thread '.*?' panicked at '/, '').replace(/', $/, '');
      problem(spot.line ? spot : {}, 'error', words);
      open = null;
      continue;
    }
    if (open?.next) { problem(open.spot.line ? open.spot : {}, 'error', l); open = null; } else if (open && open.words.length < 20) open.words.push(l);
    if (/^note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace\.?$/.test(l)) continue;
    if (/^thread '.*' has overflowed its stack$/.test(l)) { found = true; problem({}, 'error', l); }
    out.push(l);
  }
  return found;
}

function native(lines, { place, out, problem }) {
  let found = false, thrown = null, debug = false;
  for (const [i, l] of lines.entries()) {
    const own = l.endsWith("' failed.") && l.includes(': Assertion `') ? l.search(/(?:a\.out|\bmain): [^\s:]+:\d+: /) : -1;
    const m = own >= 0 && /^(?:a\.out|main): ([^\s:]+):(\d+): (.*)$/.exec(l.slice(own)), spot = m && place(m[1], m[2]);
    const what = thrown && /^ {2}what\(\): {2}(.*)$/.exec(l);
    if (what) { problem({}, 'error', `${thrown[1]}: ${what[1]}`); thrown = null; }
    if (thrown) { problem({}, 'error', thrown[0]); thrown = null; }
    if (m) {
      if (own) out.push(l.slice(0, own));                       // words of the program without an end of line
      const words = spot ? headed(spot, m[3]) : l.slice(l.indexOf(': ', own) + 2);
      out.push(words);
      problem(spot?.line ? spot : {}, 'error', spot ? m[3] : words);
      found = true;
      continue;
    }
    // The checks of _GLIBCXX_DEBUG
    const header = /^(\/\S+):(\d+):$/.exec(l), where = header && place(header[1], header[2]);
    if (where?.library) { out.push(`${where.said}:`); debug = true; continue; }
    if (debug && l.startsWith('Error: ')) { problem({}, 'error', `${l.slice(7)} ${lines[i + 1] ?? ''}`); found = true; debug = false; }
    thrown = /^terminate called after throwing an instance of '(.*)'$/.exec(l);
    if (thrown || /^terminate called (?:without an active exception|recursively)$/.test(l)) found = true;
    if (/^terminate called (?:w|r)|^\*\*\* .+ \*\*\*: |^(?:free|malloc|realloc|munmap_chunk)\(\): |^(?:corrupted|double free) /.test(l)) { problem({}, 'error', l); found = true; }
    out.push(l);
  }
  if (thrown) problem({}, 'error', thrown[0]);
  return found;
}

function mono(lines, { out, problem }) {
  const at = lines.findIndex((l) => /^Unhandled Exception:$/.test(l));
  for (const l of lines) {
    if (at >= 0 && /^\[ERROR\] FATAL UNHANDLED EXCEPTION: /.test(l)) break;   // the same once more
    const frame = /^(\s+at (.*?\))) \[0x[0-9a-f]+\] in \S+:\d+ *$/.exec(l) ?? /^\s+at \(wrapper .*$/.exec(l);
    if (!frame) out.push(l);
    else if (frame[1] && !/^(?:System|Mono|Microsoft)\./.test(frame[2])) out.push(frame[1]);
  }
  if (at >= 0) problem({}, 'error', lines[at + 1] ?? '');
  return at >= 0;
}

// ── All of it ──────────────────────────────────────────────────

/** Without the word of the sandbox that it cut something off: { text, keepers }, how often it said so.
 *  Twice means a compiler, because only what a compiler said is sent twice. */
export function withoutKeeper(stderr) {
  const parts = stderr.split(KEEPER), keepers = parts.length - 1;
  const text = parts.reduce((all, part) => `${all}${all && !all.endsWith('\n') ? '\n' : ''}${part}`);
  return { text: keepers > 1 ? once(text) : text, keepers };
}

export const withNote = (text, note) => (text && note ? `${text}${text.endsWith('\n') ? '' : '\n'}${note}` : text || note);

// Where the message about endless recursion lists hundreds of calls.
const LONG_FALL = /^(?:java|go|csharp)$/;

const SAYS = {
  loud: (letters, deep) => `The program was stopped because it printed too much. The service that runs it lets about ${upTo(letters)} through in all, error messages included${deep ? '. If your code prints little, look for a function that calls itself without end: the message for that alone is longer.' : ', so print less and run it again.'}`,
  slow: (seconds) => `The program was stopped because it was not done after ${seconds} seconds, which is all the time it gets.`,
  cut: (letters) => `The rest of the message is missing: the service that runs the code lets about ${upTo(letters)} through.`,
  quiet: () => 'The program ended with an error code and left no message.',
  broken: () => 'The service that runs the code could not start this language, so nothing was run.',
};

/** #line 1 "your-code": from there on the compiler calls the file by that name. It has to do so in
 *  this text, because the line may stand in a comment. */
function namedInside(language, code, said) {
  const m = /^c(?:pp)?$/.test(language) && /^#line 1 "([\w.-]+)"\r?$/m.exec(code ?? '');
  return m && (said.startsWith(`${m[1]}:`) || said.includes(`\n${m[1]}:`)) ? { file: m[1] } : undefined;
}

export function readRun({ language, ran, stdout = '', stderr = '', ms = 0, code, own = namedInside(language, code, stderr), limits: { seconds = 3, letters = 1000 } = {}, compiled, signal = null }) {
  const found = [], later = [];
  const problem = ({ line = null, column = null }, kind, message) => found[found.push({ line, column, kind, message: oneLine(message) }) - 1];
  problem.later = (get) => { const at = found.push(null) - 1; later.push(() => { const [spot, kind, message] = get(); found[at] = { line: spot.line ?? null, column: spot.column ?? null, kind, message: oneLine(message) }; }); };
  const out = [], sheet = { place: placesOf(own, columnsOf(language, code, own?.file)), own, code, out, problem };

  let { text, keepers } = ran ? { text: stderr, keepers: 0 } : withoutKeeper(stderr);
  let printed = stdout, failed = compiled === false && language in COMPILERS, known = false, broken = false;

  // Two compilers write to stdout, and the one for C# introduces itself first.
  if (language === 'csharp' || language === 'typescript') {
    const banner = language === 'csharp' ? /^Microsoft \(R\) Visual C# Compiler version .*\nCopyright \(C\) Microsoft Corporation\. .*\n\n?/ : /^/;
    if (banner.test(printed)) {
      const said = (ran ? printed : once(printed)).replace(banner, ''), lines = said.split('\n'), used = numbered(lines, sheet);
      if (used || said !== printed) printed = lines.slice(used).join('\n');
      failed = !ran && !printed.trim() && found.some((p) => p?.kind === 'error');
    }
  }

  const compiler = COMPILERS[language];
  if (compiler && !ran && !stdout && compiled === undefined) {
    const single = once(text);
    failed = neverStarted(language, single, { twice: single !== text, keepers, place: sheet.place });
    if (failed) text = single;
  }
  // Cut off in the middle of the sandbox's name for the file
  if (keepers) text = text.replace(/(^|\n)(?:\.\/|\/box\/submission\/)?file0[.\w]*\n?$/, '$1');
  const lines = text.split('\n');
  let mute = false;                                            // the program itself wrote nothing here
  const used = compiler ? compiler(failed && lines.at(-1) === '' ? lines.slice(0, -1) : lines, sheet, failed) : 0;
  if (!failed) {
    let rest = used ? lines.slice(used) : lines;
    if (!ran && compiled === undefined) {
      // The word of the shell comes last, and right behind words that have no end of line.
      const at = rest.findLastIndex((l) => l), split = at < 0 ? null : from(rest[at], '/piston/packages/'), m = split && SHELL.exec(split[1]);
      if (m) { signal = `${m[1]}${m[2] ? ' (core dumped)' : ''}`; rest = [...rest.slice(0, at), ...(split[0] ? [split[0]] : []), '']; }
    }
    mute = !rest.some((l) => l.trim());
    switch (language) {
      case 'python': known = python(rest, sheet, keepers > 0); break;
      case 'javascript': case 'typescript': ({ found: known, broken } = javascript(rest, sheet, language, keepers > 0)); break;
      case 'java': known = java(rest, sheet); break;
      case 'go': known = go(rest, sheet, ran); break;
      case 'rust': known = rust(rest, sheet); break;
      case 'c': case 'cpp': known = native(rest, sheet); break;
      case 'csharp': known = mono(rest, sheet); break;
      default: add(out, rest);
    }
  }
  later.forEach((settle) => settle());

  const late = !ran && compiled === undefined && ms >= seconds * 1000 && !sheet.finished;
  let words = out.join('\n');
  if (words !== stderr) {
    let end = words.length;
    while (words[end - 1] === '\n') end -= 1;
    if (words.length - end > 1) words = words.slice(0, end + 1);
  }
  if (!words.trim()) words = '';

  const unread = typeof problem.unread === 'function' ? problem.unread() : problem.unread;
  let ended = ran ? 'ok' : failed || compiled === false || (known && unread && !stdout) ? 'compile' : known ? 'error' : keepers ? 'loud' : late && (!signal || /^(?:Killed|Terminated)/.test(signal)) ? 'slow' : 'error';
  if (broken) { ended = 'broken'; words = ''; }
  if (signal && ended === 'error' && !(known && /^Aborted/.test(signal))) {
    words += `${words && !words.endsWith('\n') ? '\n' : ''}${signal}\n`;
    if (!known) problem({}, 'error', signal.replace(/ \(core dumped\)$/, ''));
  }

  const note = ended === 'broken' ? SAYS.broken() : ended === 'loud' ? SAYS.loud(letters, LONG_FALL.test(language) && stdout.length < letters / 2) : ended === 'slow' ? SAYS.slow(seconds)
    : keepers ? SAYS.cut(letters) : ended === 'error' && !signal && !known && (!words || mute) ? SAYS.quiet() : '';
  const failedNow = ended === 'compile' || ended === 'error', seen = new Set();
  const problems = found.filter((p) => {
    const key = `${p.line} ${p.column} ${p.message}`;
    if (!p.message || seen.has(key) || (p.kind === 'error' && !failedNow) || ended === 'broken') return false;
    return seen.add(key);
  }).sort((a, b) => (a.kind === 'warning') - (b.kind === 'warning')).slice(0, MOST_PROBLEMS);

  return { stdout: printed, text: words, note, ended, problems };
}
