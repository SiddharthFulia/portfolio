// What a visitor reads when a program of theirs fails: the words of the compiler or of
// the running program, without the names and folders of the place where it ran.
//
//   readRun({ language, ran, stdout, stderr, ms, code, own, limits })
//     → { stdout, text, note, ended, problems }
//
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
//
// What the program printed itself stays as it is. stdout is given back untouched (only the
// C# and TypeScript compilers write there, before the program starts), and in stderr only
// lines change that have exactly the form of a compiler or of a runtime.
//
// The same file is in the website (src/lib/runErrors.js) and on the server
// (services/codeRun/runErrors.js). A test of the server compares the two.

const MOST_PROBLEMS = 20;
const MOST_MESSAGE = 400;

const OURS = /^file0\.code(?:\.\w+)?$/;                       // what the sandbox calls every program
const PLACES = /^(?:\/(?:piston|box\/submission|usr|tmp|rustc)\/|node:|<frozen |<anonymous)/;   // where nothing of the visitor is
const KEEPER = /Sandbox keeper received fatal signal \d+[ \t]*(?:\n|$)/;
// The shell of the sandbox about a program that a signal ended
const SHELL = /\/piston\/packages\/\S+\/run: line \d+: +\d+ ([A-Z][\w/]*(?: [a-z]+)*) *(\(core dumped\) )?\S.*$/;
const NO_BINARY = /^chmod: cannot access '(?:a\.out|binary)': No such file or directory$/;

const oneLine = (s) => s.replace(/\s+/g, ' ').trim().slice(0, MOST_MESSAGE);
const add = (to, list) => { for (const x of list) to.push(x); };
const upTo = (n) => `${n.toLocaleString('en-US')} letters`;

// ── Places in the code ─────────────────────────────────────────

/** Tells for a name and a line where that is: { line, column, said }, `hidden` in code of ours,
 *  `library` in somebody else's, and null for a name that no compiler here would write. */
function placesOf({ file, offset = 0, lines = Infinity } = {}) {
  return (path, line, column) => {
    const name = path.slice(path.lastIndexOf('/') + 1);
    const ours = OURS.test(name), at = Number(line) - offset;
    if (file ? name === file : ours) {
      if (line === undefined) return { said: '' };
      if (at < 1 || at > lines) return { hidden: true, said: '' };
      return { line: at, column: column ? Number(column) : null, said: `line ${at}${column ? `, column ${column}` : ''}` };
    }
    if (ours) return { hidden: true, said: '' };
    if (!PLACES.test(path)) return null;
    return { library: true, said: `${name}${line ? `, line ${line}${column ? `, column ${column}` : ''}` : ''}` };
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
  .replace(/\/(?:piston|usr|box|rustc)\/[^\s:'"]*\/([^\s/:'"]+)/g, '$1');

function gcc(lines, { place, own, out, problem }, failed) {
  const excerpt = excerpts(own?.file ? undefined : own);
  let shown = null, before = [], via = null, done = 0;        // shown: null outside of a message, false in one about code of ours
  for (let i = 0; i < lines.length; i++) {
    const say = (words) => { add(out, before); out.push(words); before = []; done = i + 1; };
    const l = lines[i];
    if (/^ *(?:\d+|\+\+\+)? \|/.test(l) && (shown !== null || failed)) {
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
    const linker = /^(?:(?:\/\S*\/)?ld(?:\.\w+)?: (?:\/\S+?\.o(?::|: ))?)?(?:([^\s:()]*):)?(?:\(\.[^)]*\): )?(.*)$/.exec(l);
    if (linker && /^(?:\/\S*\/)?ld(?:\.\w+)?: |^[^\s:()]*:?\(\.[a-z][^)]*\): /.test(l)) {
      const words = linker[2].replace(/;.*first defined here$/, '').trim();
      const warning = /^warning: /.test(words);
      if (/^in function `/i.test(words)) before = /`_start'/.test(words) ? [] : [first(words)];
      else if (warning || failed) {
        say(words);
        if (words) problem({}, warning ? 'warning' : 'error', words.replace(/^(?:warning|error): /, ''));
      } else break;
      continue;
    }
    const m = /^([^\s:]+):(?:(\d+):(?:(\d+):)?)? +(.*)$/.exec(l), spot = m && place(m[1], m[2], m[3]);
    const told = m && /^(fatal error|error|warning|note|sorry, unimplemented|internal compiler error): (.*)$/.exec(m[4]);
    if (spot && told) {
      const wrong = !/^(?:warning|note)$/.test(told[1]);
      if (wrong && !failed) break;
      shown = !spot.hidden;
      if (spot.hidden && !wrong) { before = []; done = i + 1; continue; }
      if (spot.hidden) before = [];
      say(headed(spot, m[4]));
      if (told[1] !== 'note') problem(spot.line ? spot : via ?? {}, wrong ? 'error' : 'warning', told[2]);
      if (wrong || told[1] === 'warning') via = null;
    } else if (spot && /^(?:In|At) .*[:,]$|^ *(?:required|recursively required|in 'constexpr') /.test(m[4])) {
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
  let shown = null, wanting = null, i = 0;
  for (; i < lines.length; i++) {
    const l = lines[i].replace(/ (?:in crate|to) `file0(?:\.code)?`/, '');
    const told = /^(error|warning)(?:\[\w+\])?: (.*)$/.exec(l);
    const arrow = /^( *)(-->|:::) (\S.*):(\d+):(\d+)$/.exec(told ? lines[i + 1] ?? '' : l);
    if (told && /^(?:aborting due to |could not compile|\d+ warnings? emitted)/.test(told[2])) {
      while (lines[i + 1] === '') i += 1;
      if (!failed) { i += 1; break; }                          // from here on the program speaks
    } else if (told) {
      const spot = arrow && place(arrow[3], arrow[4], arrow[5]);
      if (!spot && !failed) break;
      if (!spot?.hidden || told[1] === 'error') {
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
    } else if (/^ *(?:\d+ )?[|~+-](?: |$)|^ *= (?:note|help): |^\.\.\.$/.test(l) && (shown !== null || failed)) {
      const line = shown ? excerpt(l) : null;
      if (line !== null) out.push(line);
      // "mismatched types" says little without the words beside the arrow
      const beside = wanting && /^[^\w"]*\^+ (.*)$/.exec(l);
      if (beside) { if (line !== null && !/^(?:help|note): /.test(beside[1])) wanting.message = oneLine(`${wanting.message}: ${beside[1]}`); wanting = null; }
    } else if (l === '' || /^(?:note|help): /.test(l)) {
      if (l !== '' || out.at(-1) !== '') out.push(l);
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
    } else if (/^Note: \S*file0\.code\.java (?:uses|has) /.test(l)) {
      const words = l.replace(/^Note: \S+ /, 'This program ');
      out.push(words);
      problem({}, 'warning', words);
      i += 1;
    } else if (/^Note: Recompile with -Xlint:\S+ for details\.$/.test(l) || (failed && l === 'error: compilation failed')) i += 1;
    else if (failed || /^\d+ warnings?$/.test(l)) { out.push(failed ? scrub(l) : l); i += 1; } else break;
  }
  return i;
}

function goc(lines, { place, out, problem }, failed) {
  if (!failed) return 0;
  let shown = true;
  for (const raw of lines) {
    const l = raw.replace(/^vet: /, '');
    const m = /^([^\s:]+):(\d+)(?::(\d+))?: (.*)$/.exec(l), spot = m && place(m[1], m[2], m[3]);
    if (/^# command-line-arguments$|^\t.*\(from \$GO(?:ROOT|PATH)\)$|^exit status \d+$/.test(l)) continue;
    if (spot) {
      const words = m[4].replace(/ in any of:$/, '').replace(/^go: /, '');
      shown = true;
      out.push(headed(spot, words));
      problem(spot.line ? spot : {}, 'error', words);
    } else if (/^\s/.test(l)) { if (shown) out.push(l); } else if (l) {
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
  const file = /^(?:In file included from )?([^\s:]+):(?:\d+[:,]| (?:In|At) |\(\.)/.exec(lines[0]);
  switch (language) {
    case 'c': case 'cpp': return ((file && place(file[1])) || /^(?:(?:\/\S+\/)?ld|cc1|cc1plus|gcc|g\+\+): /.test(text))
      && (keepers > 1 || twice || (lines.length > 2 && NO_BINARY.test(last)) || (keepers && /^\S+:\d+:\d+: (?:fatal )?error: |undefined reference to /m.test(text)));
    case 'rust': return /^(?:error|warning)(?:\[\w+\])?: /.test(text)
      && (keepers > 1 || NO_BINARY.test(last) || ((twice || keepers) && /^ *--> file0\.code:\d/.test(lines[1]) && /^error(?:\[\w+\])?: /m.test(text)));
    case 'java': return last === 'error: compilation failed' || (keepers && /^\S*file0\.code\.java:\d+: error: /m.test(text) && !/^\tat /m.test(text));
    case 'go': return /^(?:# command-line-arguments\n|(?:\.\/|\/\S+\/)?file0\.code(?:\.go)?:\d+:\d+: |package command-line-arguments)/.test(text) && !/^exit status \d+$/.test(last);
    default: return false;
  }
}

/** The sandbox sends what a compiler said twice. The second copy may have been cut off. */
function once(text) {
  const head = text.slice(0, text.indexOf('\n') + 1 || undefined);
  if (!head || text.length > 400_000) return text;
  // Each place costs a look at all of the text, so a text of equal lines gets only so many.
  for (let at = text.indexOf(head, Math.ceil(text.length / 2)), tries = 100; at > 0 && tries; at = text.indexOf(head, at + 1), tries--) {
    if (text[at - 1] === '\n' && text.startsWith(text.slice(at))) return text.slice(0, at);
  }
  return text;
}

// ── Running programs ───────────────────────────────────────────

function python(lines, { place, out, problem, code }) {
  let last = null, ended = false, traced = false;
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], frame = /^( *)File "([^"]+)", line (\d+)(, in .*)?$/.exec(l), spot = frame && place(frame[2], frame[3]);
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
    if (spot) {
      ended = true;
      const from = i;
      while (i + 1 < lines.length && /^ {4}/.test(lines[i + 1]) && !/^ *File "/.test(lines[i + 1])) i += 1;
      const source = lines.slice(from + 1, i + 1);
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
    } else if (ended && /^[A-Za-z_][\w.]*(?::|$)/.test(l)) {
      const words = l.replace(/ \(\/piston\/[^)]*\)$/, '');
      ended = false;
      out.push(words);
      found.unshift([last ?? {}, words]);                       // the one that ended it comes last
      if (!traced && !found[1] && /^(?:Syntax|Indentation|Tab)Error/.test(l) && last?.line) problem.unread = true;
      last = null;
    } else out.push(l);
  }
  for (const [spot, words] of found) problem(spot, 'error', words);
  return !!found.length || lines.some((l) => /^Fatal Python error: /.test(l));
}

function javascript(lines, { place, out, problem }, language) {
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
    const frame = /^(\s+)at (?:(.*?) \(|(async) )?((?:file:\/\/)?[^\s()]+?):(\d+):(\d+)\)?( \{)?$/.exec(l), spot = frame && at(frame[4], frame[5], frame[6]);
    const inner = !spot && /^\s+at .*(?:\(<anonymous>\)|\(native\)|\(index \d+\)|\(eval at .*\))( \{)?$/.exec(l);
    if (spot || inner) {
      const brace = spot ? frame[7] : inner[1];
      if (spot && !spot.library && !spot.hidden) {
        const name = frame[2] === 'Object.<anonymous>' ? '' : frame[2] ?? frame[3];
        if (spot.said || name) out.push(`${frame[1]}at ${name ? `${name}${spot.said ? ` (${spot.said})` : ''}` : spot.said}${brace ?? ''}`);
        if (error && spot.line && !error.spot) error.spot = spot;
      } else if (brace) out[out.length - 1] += brace;
      continue;
    }
    if (/^\s+\.\.\. \d+ lines matching cause stack trace \.\.\.$/.test(l)) continue;
    if (/^\(Use `(?:node|\w+) --trace-[\w-]+ \.\.\.` to show where /.test(l) || (head && /^Node\.js v\d+\.\d+\.\d+$/.test(l))) continue;
    if (l === 'Require stack:' && /^- \//.test(lines[i + 1] ?? '')) {
      while (/^- \//.test(lines[i + 1] ?? '')) { i += 1; broken ||= lines[i].startsWith('- /piston/packages/'); }
      continue;
    }
    if (/^ {2}requireStack: \[/.test(l)) {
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
  let head = null, inside = false, found = false;
  const close = () => { if (head) problem(head.spot ?? {}, 'error', head.words); head = null; };
  for (const [i, l] of lines.entries()) {
    const frame = /^(\s+)at ([\w$.<>/@ -]+)\((?:([\w$.-]+\.(?:java|kt|scala)|your-code)(?::(\d+))?|Native Method|Unknown Source|<generated>)\)$/.exec(l);
    if (frame) {
      inside = true;
      const spot = frame[3] && place(frame[3], frame[4]);
      if (spot?.line) { out.push(`${frame[1]}at ${frame[2]} (${spot.said})`); if (head) head.spot ??= spot; }
      continue;
    }
    if (inside && /^\s+\.\.\. \d+ (?:more|common frames omitted)$/.test(l)) continue;
    const thrown = /^(?:Exception in thread "[^"]*" |(Caused by: ))(.*)$/.exec(l);
    if (thrown && (inside || !thrown[1])) { close(); found = true; head = { words: `${thrown[1] ?? ''}${thrown[2]}`, spot: null }; }
    if (!thrown) inside = false;
    const launcher = i === 0 && !found && /^error: (.*)$/.exec(l);
    if (launcher && lines.slice(1).every((x) => !x)) { found = true; problem({}, 'error', launcher[1]); }
    out.push(l);
  }
  close();
  return found;
}

function go(lines, { place, out, problem }, ran) {
  let head = null, found = false;
  for (const l of lines) {
    const at = /^\t([^\s:]+):(\d+)(?: \+0x[0-9a-f]+)?$/.exec(l), spot = at && place(at[1], at[2]);
    if (spot) {
      if (spot.line) { out.push(`\t${spot.said}`); if (head) head.spot ??= spot; } else if (/^\S.*\)$|^created by /.test(out.at(-1) ?? '')) out.pop();
      continue;
    }
    const m = !ran && !head && /^(?:panic: |fatal error: )(.*)$/.exec(l);
    if (m) { head = { words: l, spot: null }; found = true; }
    out.push(l);
  }
  if (!ran && /^exit status \d+$/.test(out.at(-2)) && out.at(-1) === '') out.splice(-2, 1);
  if (head) {
    problem(head.spot ?? {}, 'error', head.words);
    // A goroutine of which nothing is left
    for (let i = out.length - 1; i >= 0; i--) if (/^goroutine \d+ \[.*\]:$/.test(out[i]) && !(out[i + 1] ?? '')) out.splice(i, out[i + 1] === '' ? 2 : 1);
    while (out.at(-1) === '' && out.at(-2) === '') out.pop();
  }
  return found;
}

function rust(lines, { place, out, problem }) {
  let open = null, found = false;
  for (const l of lines) {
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
  let found = false, thrown = null;
  for (const l of lines) {
    const m = l.endsWith("' failed.") && l.includes(': Assertion `') && /^a\.out: ([^\s:]+):(\d+): (.*)$/.exec(l), spot = m && place(m[1], m[2]);
    const what = thrown && /^ {2}what\(\): {2}(.*)$/.exec(l);
    if (what) { problem({}, 'error', `${thrown[1]}: ${what[1]}`); thrown = null; }
    if (thrown) { problem({}, 'error', thrown[0]); thrown = null; }
    if (spot) { out.push(headed(spot, m[3])); problem(spot.line ? spot : {}, 'error', m[3]); found = true; continue; }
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

const SAYS = {
  loud: (letters) => `The program was stopped because it printed too much. The service that runs it lets about ${upTo(letters)} through in all, error messages included, so print less and run it again.`,
  slow: (seconds) => `The program was stopped because it was not done after ${seconds} seconds, which is all the time it gets.`,
  cut: (letters) => `The rest of the message is missing: the service that runs the code lets about ${upTo(letters)} through.`,
  quiet: () => 'The program ended with an error code and left no message.',
  broken: () => 'The service that runs the code could not start this language, so nothing was run.',
};

export function readRun({ language, ran, stdout = '', stderr = '', ms = 0, code, own, limits: { seconds = 3, letters = 1000 } = {} }) {
  const found = [], later = [];
  const problem = ({ line = null, column = null }, kind, message) => found[found.push({ line, column, kind, message: oneLine(message) }) - 1];
  problem.later = (get) => { const at = found.push(null) - 1; later.push(() => { const [spot, kind, message] = get(); found[at] = { line: spot.line ?? null, column: spot.column ?? null, kind, message: oneLine(message) }; }); };
  const out = [], sheet = { place: placesOf(own), own, code, out, problem };

  let { text, keepers } = ran ? { text: stderr, keepers: 0 } : withoutKeeper(stderr);
  let printed = stdout, failed = false, known = false, signal = null, broken = false;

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
  if (compiler && !ran && !stdout) {
    const single = once(text);
    failed = neverStarted(language, single, { twice: single !== text, keepers, place: sheet.place });
    if (failed) text = single;
  }
  const lines = text.split('\n');
  const used = compiler ? compiler(failed && lines.at(-1) === '' ? lines.slice(0, -1) : lines, sheet, failed) : 0;
  if (!failed) {
    let rest = used ? lines.slice(used) : lines;
    if (!ran) {
      // The word of the shell comes last, and right behind words that have no end of line.
      const at = rest.findLastIndex((l) => l), m = at < 0 ? null : SHELL.exec(rest[at]);
      if (m) { signal = `${m[1]}${m[2] ? ' (core dumped)' : ''}`; rest = [...rest.slice(0, at), ...(m.index ? [rest[at].slice(0, m.index)] : []), '']; }
    }
    switch (language) {
      case 'python': known = python(rest, sheet); break;
      case 'javascript': case 'typescript': ({ found: known, broken } = javascript(rest, sheet, language)); break;
      case 'java': known = java(rest, sheet); break;
      case 'go': known = go(rest, sheet, ran); break;
      case 'rust': known = rust(rest, sheet); break;
      case 'c': case 'cpp': known = native(rest, sheet); break;
      case 'csharp': known = mono(rest, sheet); break;
      default: add(out, rest);
    }
  }
  later.forEach((settle) => settle());

  const late = !ran && ms >= seconds * 1000;
  let words = out.join('\n');
  if (words !== stderr) words = words.replace(/\n{2,}$/, '\n');
  if (!words.trim()) words = '';

  const unread = typeof problem.unread === 'function' ? problem.unread() : problem.unread;
  let ended = ran ? 'ok' : failed || (known && unread && !stdout) ? 'compile' : known ? 'error' : keepers ? 'loud' : late && (!signal || /^(?:Killed|Terminated)/.test(signal)) ? 'slow' : 'error';
  if (broken) { ended = 'broken'; words = ''; }
  if (signal && ended === 'error' && !(known && /^Aborted/.test(signal))) {
    words += `${words && !words.endsWith('\n') ? '\n' : ''}${signal}\n`;
    if (!known) problem({}, 'error', signal.replace(/ \(core dumped\)$/, ''));
  }

  const note = ended === 'broken' ? SAYS.broken() : ended === 'loud' ? SAYS.loud(letters) : ended === 'slow' ? SAYS.slow(seconds)
    : keepers ? SAYS.cut(letters) : ended === 'error' && !words ? SAYS.quiet() : '';
  const failedNow = ended === 'compile' || ended === 'error', seen = new Set();
  const problems = found.filter((p) => {
    const key = `${p.line} ${p.column} ${p.message}`;
    if (!p.message || seen.has(key) || (p.kind === 'error' && !failedNow) || ended === 'broken') return false;
    return seen.add(key);
  }).sort((a, b) => (a.kind === 'warning') - (b.kind === 'warning')).slice(0, MOST_PROBLEMS);

  return { stdout: printed, text: words, note, ended, problems };
}
