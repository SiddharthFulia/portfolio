// Rust, editions 2021 and 2024. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeIn, typeOf, uses } from '../forms.js'
import { callsOf, stays } from './shared.js'

const full = (text) => text.replace(/\bRc<RefCell</g, 'std::rc::Rc<std::cell::RefCell<')
const PAGE = (lines, tree, list) => `mod page_ {
    use std::io::{BufRead, Write};
    use std::time::Instant;
${tree || list ? '    use std::{cell::RefCell, rc::Rc};\n' : ''}
    pub struct Page {
        line: Vec<u8>,
        at: usize,
        token: String,
        runs: bool,
        spent: u128,
        from: Instant,
        since: Instant,
    }
    thread_local!(static FAULT: std::cell::RefCell<(u32, String)> = std::cell::RefCell::new((0, String::new())));

    impl Page {
        pub fn next(&mut self) -> bool {
            self.line.clear();
            let _ = std::io::stdin().lock().read_until(10, &mut self.line);
            self.since = Instant::now();
            self.spent = 0;
            self.at = 1;
            self.line.len() > 2
        }
        pub fn go(&mut self) {
            self.runs = true;
            self.from = Instant::now();
        }
        pub fn rest(&mut self) {
            let took = self.from.elapsed().as_nanos();
            if self.runs {
                self.spent += took;
            }
            self.runs = false;
        }
        fn put(&self, text: &str) {
            let out = std::io::stdout();
            let mut out = out.lock();
            let _ = out.write_all(format!("\\n@{} {}\\n", self.token, text).as_bytes());
            let _ = out.flush();
        }
        pub fn say(&self, text: &str) {
            self.put(&format!("{} {} {}", self.spent / 1000, self.since.elapsed().as_micros(), text));
        }
        pub fn more(&mut self) -> bool {
            if self.line[self.at] == b',' {
                self.at += 1;
            }
            if self.line[self.at] == b']' {
                self.at += 1;
                return false;
            }
            true
        }
        pub fn open(&mut self) {
            self.at += 1;
        }
        fn piece(&mut self) -> &str {
            let start = self.at;
            while self.line[self.at] != b',' && self.line[self.at] != b']' {
                self.at += 1;
            }
            std::str::from_utf8(&self.line[start..self.at]).unwrap_or("0")
        }
        fn none(&mut self) -> bool {
            let none = self.line[self.at] == b'n';
            if none {
                self.at += 4;
            }
            none
        }
        fn four(&mut self) -> u32 {
            let n = std::str::from_utf8(&self.line[self.at..self.at + 4]).ok().and_then(|s| u32::from_str_radix(s, 16).ok()).unwrap_or(63);
            self.at += 4;
            n
        }
        pub fn take<T: Take>(&mut self) -> T {
            T::take(self)
        }
${list ? `        pub fn ring(&mut self) -> Option<Rc<RefCell<super::ListNode>>> {
            self.open();
            self.more();
            let values: Vec<i32> = self.take();
            self.more();
            let back = if self.none() { None } else { Some(i32::take(self) as usize) };
            self.more();
            chain(values, back)
        }
`.replace(/^[\s\S]*$/, (t) => (list === 'ring' ? t : '')) : ''}    }

    pub trait Take {
        fn take(p: &mut Page) -> Self;
    }
    impl Take for i32 {
        fn take(p: &mut Page) -> Self {
            i64::take(p) as i32
        }
    }
    impl Take for i64 {
        fn take(p: &mut Page) -> Self {
            let minus = p.line[p.at] == b'-';
            if minus {
                p.at += 1;
            }
            let mut x = 0i64;
            while p.line[p.at].is_ascii_digit() {
                x = x.wrapping_mul(10).wrapping_add((p.line[p.at] - b'0') as i64);
                p.at += 1;
            }
            if minus { -x } else { x }
        }
    }
    impl Take for f64 {
        fn take(p: &mut Page) -> Self {
            p.piece().parse().unwrap_or(0.0)
        }
    }
    impl Take for bool {
        fn take(p: &mut Page) -> Self {
            p.piece() == "true"
        }
    }
    impl Take for String {
        fn take(p: &mut Page) -> Self {
            let mut all: Vec<u8> = vec![];
            p.at += 1;
            while p.line[p.at] != b'"' {
                let c = p.line[p.at];
                p.at += 1;
                if c != b'\\\\' {
                    all.push(c);
                    continue;
                }
                let c = p.line[p.at];
                p.at += 1;
                let odd = match c {
                    b'n' => '\\n',
                    b't' => '\\t',
                    b'r' => '\\r',
                    b'b' => '\\u{8}',
                    b'f' => '\\u{c}',
                    b'u' => {
                        let mut n = p.four();
                        if (0xd800..0xdc00).contains(&n) && p.line[p.at] == b'\\\\' {
                            p.at += 2;
                            n = 0x10000 + ((n & 1023) << 10) + (p.four() & 1023);
                        }
                        char::from_u32(n).unwrap_or('?')
                    }
                    _ => c as char,
                };
                all.extend_from_slice(odd.encode_utf8(&mut [0; 4]).as_bytes());
            }
            p.at += 1;
            String::from_utf8(all).unwrap_or_default()
        }
    }
    impl Take for char {
        fn take(p: &mut Page) -> Self {
            String::take(p).chars().next().unwrap_or(' ')
        }
    }
    impl<T: Take> Take for Vec<T> {
        fn take(p: &mut Page) -> Self {
            let mut all = vec![];
            p.at += 1;
            while p.more() {
                all.push(T::take(p));
            }
            all
        }
    }

    pub trait Show {
        fn show(&self, out: &mut String);
    }
    macro_rules! whole { ($($t:ty)*) => { $(impl Show for $t { fn show(&self, out: &mut String) { out.push_str(&self.to_string()); } })* } }
    whole!(i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize bool);
    impl Show for f64 {
        fn show(&self, out: &mut String) {
            if self.is_finite() { out.push_str(&self.to_string()) } else { out.push_str("null") }
        }
    }
    impl Show for f32 {
        fn show(&self, out: &mut String) {
            (*self as f64).show(out)
        }
    }
    impl Show for str {
        fn show(&self, out: &mut String) {
            out.push('"');
            for c in self.chars() {
                match c {
                    '"' | '\\\\' => {
                        out.push('\\\\');
                        out.push(c);
                    }
                    c if (c as u32) < 32 => out.push_str(&format!("\\\\u{:04x}", c as u32)),
                    c => out.push(c),
                }
            }
            out.push('"');
        }
    }
    impl Show for String {
        fn show(&self, out: &mut String) {
            self.as_str().show(out)
        }
    }
    impl Show for char {
        fn show(&self, out: &mut String) {
            self.to_string().show(out)
        }
    }
    impl<T: Show + ?Sized> Show for &T {
        fn show(&self, out: &mut String) {
            (**self).show(out)
        }
    }
    impl<T: Show> Show for [T] {
        fn show(&self, out: &mut String) {
            out.push('[');
            for (i, x) in self.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                x.show(out);
            }
            out.push(']');
        }
    }
    impl<T: Show> Show for Vec<T> {
        fn show(&self, out: &mut String) {
            self.as_slice().show(out)
        }
    }
    impl<T: Show, const N: usize> Show for [T; N] {
        fn show(&self, out: &mut String) {
            self.as_slice().show(out)
        }
    }
    impl<A: Show, B: Show> Show for (A, B) {
        fn show(&self, out: &mut String) {
            out.push('[');
            self.0.show(out);
            out.push(',');
            self.1.show(out);
            out.push(']');
        }
    }
    pub fn text<T: Show + ?Sized>(x: &T) -> String {
        let mut out = String::new();
        x.show(&mut out);
        out
    }
${tree ? `
    type Tree = Option<Rc<RefCell<super::TreeNode>>>;
    impl Take for Tree {
        fn take(p: &mut Page) -> Self {
            let mut all: Vec<Rc<RefCell<super::TreeNode>>> = vec![];
            let mut i = 0;
            p.open();
            while p.more() {
                if !p.none() {
                    let n = Rc::new(RefCell::new(super::TreeNode { value: i32::take(p), left: None, right: None }));
                    if i > 0 {
                        let mut up = all[(i - 1) / 2].borrow_mut();
                        if i % 2 == 1 { up.left = Some(n.clone()) } else { up.right = Some(n.clone()) }
                    }
                    all.push(n);
                }
                i += 1;
            }
            all.first().cloned()
        }
    }
    impl Show for Tree {
        fn show(&self, out: &mut String) {
            let mut all: Vec<Tree> = vec![self.clone()];
            let (mut i, mut last) = (0, 0);
            while i < all.len() && i < 400000 {
                if let Some(n) = all[i].clone() {
                    last = i + 1;
                    all.push(n.borrow().left.clone());
                    all.push(n.borrow().right.clone());
                }
                i += 1;
            }
            all.truncate(last);
            out.push('[');
            for (i, x) in all.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                match x {
                    Some(n) => n.borrow().value.show(out),
                    None => out.push_str("null"),
                }
            }
            out.push(']');
        }
    }
` : ''}${list === 'ring' ? `
    type Chain = Option<Rc<RefCell<super::ListNode>>>;
    fn chain(values: Vec<i32>, back: Option<usize>) -> Chain {
        let all: Vec<_> = values.into_iter().map(|value| Rc::new(RefCell::new(super::ListNode { value, next: None }))).collect();
        for i in 1..all.len() {
            all[i - 1].borrow_mut().next = Some(all[i].clone());
        }
        if let (Some(last), Some(back)) = (all.last(), back) {
            last.borrow_mut().next = Some(all[back].clone());
        }
        all.first().cloned()
    }
    impl Take for Chain {
        fn take(p: &mut Page) -> Self {
            chain(Vec::take(p), None)
        }
    }
    impl Show for Chain {
        fn show(&self, out: &mut String) {
            let mut values = vec![];
            let mut at = self.clone();
            while let Some(n) = at {
                if values.len() == 250000 {
                    break;
                }
                values.push(n.borrow().value);
                at = n.borrow().next.clone();
            }
            values.show(out);
        }
    }
` : list ? `
    impl Take for Option<Box<super::ListNode>> {
        fn take(p: &mut Page) -> Self {
            let mut head = None;
            for value in Vec::<i32>::take(p).into_iter().rev() {
                head = Some(Box::new(super::ListNode { value, next: head }));
            }
            head
        }
    }
    impl Show for Option<Box<super::ListNode>> {
        fn show(&self, out: &mut String) {
            let mut values = vec![];
            let mut at = self;
            while let Some(n) = at {
                values.push(n.value);
                at = &n.next;
            }
            values.show(out);
        }
    }
` : ''}
    pub fn run(test: fn(&mut Page)) {
        let now = Instant::now();
        let mut p = Page { line: vec![], at: 0, token: String::new(), runs: false, spent: 0, from: now, since: now };
        p.next();
        p.token = String::from_utf8_lossy(&p.line).trim().to_string();
        std::panic::set_hook(Box::new(|info| {
            let line = info.location().filter(|at| at.file().ends_with("main.rs") && at.line() <= ${lines}).map_or(0, |at| at.line());
            let said = info.payload();
            let words = said.downcast_ref::<&str>().map(|s| s.to_string()).or_else(|| said.downcast_ref::<String>().cloned()).unwrap_or_default();
            FAULT.with(|f| *f.borrow_mut() = (line, words));
        }));
        p.put("ready");
        while p.next() {
            if std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| test(&mut p))).is_err() {
                p.rest();
                let (line, words) = FAULT.with(|f| f.borrow().clone());
                let words: String = words.chars().take(600).collect();
                p.say(&format!("!error {} {}", line, text(&words)));
            }
        }
    }
}
`

export default function build({ problem, code }) {
  const { call } = problem, type = typeIn('rust', problem), F = FORMS.rust, fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t, k]), names = fields.map(([k]) => k).join(', ')
  const list = uses(problem, 'ring') ? 'ring' : uses(problem, 'list') ? 'list' : '', nodes = full(nodesOf('rust', problem))
  const take = ([k, t], own = '') => `p.more();\n${own}    let ${k}: ${full(type(t))} = p.${typeOf(t).base === 'ring' ? 'ring()' : 'take()'};`
  const reads = fields.map((f) => `    ${take(f)}\n`).join('')
  // What was given away whole can't have changed; only nodes may still be in the hands of others.
  const same = stays(problem).map((k) => fields.find((f) => f[2] === k)).filter(([, t]) => ['tree', 'ring'].includes(typeOf(t).base))
  const inside = /\bimpl\s+Solution\b/.test(code)
  const body = isClass(problem)
    ? `${reads}    let mut out = String::from("=[");
    p.more();
    p.open();
    p.go();
    let mut it = ${call.name}::new(${names});
    p.rest();
    while p.more() {
        p.open();
        p.more();
        let verb: String = p.take();
        if out.len() > 2 {
            out.push(',');
        }
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const args = takes.map(([k, t]) => [`${k}_`, t]), run = `it.${F.verb(verb)}(${args.map(([k]) => k).join(', ')})`
    return [`if verb == "${verb}" {`, ...args.flatMap((a) => take(a).split('\n').map((l, i) => (i ? l : `    ${l}`))), '    p.go();', `    ${gives === 'void' ? '' : 'let got = '}${run};`, '    p.rest();', gives === 'void' ? '    out.push_str("null");' : '    page_::Show::show(&got, &mut out);', '}']
  }, '        ', ' else ')}
        p.more();
    }
    out.push(']');
    p.say(&out);
`
    : `${reads}${same.map(([k], i) => `    let (held${i}, was${i}) = (${k}.clone(), page_::text(&${k}));\n`).join('')}    p.go();
    let got = ${inside ? 'Solution::' : ''}${F.name(call.name)}(${names});
    p.rest();
${same.map(([, , k], i) => `    if page_::text(&held${i}) != was${i} {\n        return p.say("~${k}");\n    }\n`).join('')}    p.say(&format!("={}", page_::text(&got)));
`
  return `${code}

// ── Added by the page ──
${inside && !/\bstruct\s+Solution\b/.test(code) ? 'struct Solution;\n' : ''}${nodes}${PAGE(code.split('\n').length, uses(problem, 'tree'), list)}fn page_test(p: &mut page_::Page) {
${body}}
fn main() {
    let _ = std::thread::Builder::new().name("page".into()).stack_size(128 << 20).spawn(|| page_::run(page_test)).unwrap().join();
}
`
}
