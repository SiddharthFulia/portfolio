const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const short = (text) => (text.length > 14 ? `${text.slice(0, 13)}…` : text || 'an empty text')
const signs = (text, places) => places.map((i) => text[i]).join('')

// Several texts are right: in order, as long as possible, and made by leaving signs out
function isRepair(got, want, { text }) {
  if (typeof got !== 'string' || got.length !== want.length) return false
  let open = 0, from = 0
  for (const c of got) {
    if (c === '(') open++
    if (c === ')' && --open < 0) return false
    from = text.indexOf(c, from) + 1
    if (!from) return false
  }
  return open === 0
}

export default {
  rank: 737,
  title: 'Remove the fewest brackets',
  known: ['balanced brackets'],
  also: ['minimum remove to make valid parentheses', 'delete the fewest parentheses'],
  level: 'medium',
  tags: ['stack', 'greedy'],
  topics: ['stacks'],
  about: 'Some brackets in a text have no partner. Take out as few signs as possible, so that all the others are in order.',

  task: [
    'A program has deleted all colons from old messages. Of a smiley only a lonely round bracket is left, and it now stands between the real ones. You get such a message as `text`, with small letters and round brackets.',
    'Take out as few brackets as possible, so that the rest is in order: each `(` is closed by a `)` further right, and no `)` comes without a `(` before it. The letters stay, and nothing changes its place in the order. Return the text that is left. If several are possible with equally few removals, each of them is right.',
  ],
  call: {
    name: 'withoutLonely',
    takes: { text: { type: 'string', label: 'Message', least: 0, upTo: 100000, most: 10, letters: 'a-z()', lettersSay: 'only small letters and the brackets ( and\u00a0)' } },
    gives: 'string',
  },
  same: isRepair,
  examples: [
    { in: { text: '(a)b)(c(d)' }, out: '(a)bc(d)', why: 'One\u00a0) and one\u00a0( are too many. Here the ones at 4 and 5 are gone. “(ab)(cd)” loses two as well and is just as right.' },
    { in: { text: '((x)' }, out: '(x)', why: 'One of the two\u00a0( has to go. Both choices give the same text.' },
    { in: { text: 'no)way(' }, out: 'noway', why: 'There is one of each, but in the wrong order. Both go.' },
    { in: { text: 'a(b(c)d)e' }, out: 'a(b(c)d)e', why: 'Every bracket has its partner, so nothing is taken out.' },
  ],
  limits: [
    { is: '0 to 100,000 signs', so: 'If 50,000 brackets have to go, and each time you read from the front again, that is billions of steps.' },
    { is: 'Small letters and round brackets', so: 'Letters are never taken out. They only stand between the brackets.', met: ({ text }) => /[a-z]/.test(text) && /[()]/.test(text) },
  ],
  hints: [
    'There are two kinds of brackets that have to go. For one kind you know it as soon as you read them. For the other?',
    'A\u00a0( is only too many if it has not been closed when the text is over. So you have to remember which ones are still waiting, and where they stand.',
    'When a\u00a0) comes, it closes the last\u00a0( that is still waiting. If you keep places and not signs, what lies there at the end tells you exactly what to take out.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the message' } },
    *steps({ text }) {
      const all = range(0, text.length), but = (...out) => all.filter((i) => !out.includes(i))
      const draw = (say, tone = {}) => ({ say, text: { cells: text, tone } })
      yield draw('Letters and round brackets. Some brackets are left over from smileys whose colons are gone.')
      yield draw('The first two belong together, and so do the last two. Such pairs should stay.', { pair: [0, 2, 7, 9] })
      yield draw('Three open and three close, but that does not mean that all is well. The\u00a0) at 4 closes nothing.', { kept: [0, 2], bad: [4] })
      yield draw('And one\u00a0( is too many: of the two at 5 and 7 only one can be closed by the\u00a0) at 9.', { kept: [0, 2, 9], bad: [4], now: [5, 7] })
      yield draw('Without the ones at 4 and 5 the rest is in order: (a)bc(d). Two is the fewest possible.', { bad: [4, 5], good: but(4, 5) })
      yield draw('Without 2 and 7 it is (ab)(cd). That loses two as well, so it is just as right.', { bad: [2, 7], good: but(2, 7) })
      yield draw('Without all six brackets it would be in order too. But that is more than needed, so it does not count.', { bad: [0, 2, 4, 5, 7, 9] })
    },
  },
  cases: [
    { name: 'Empty message', in: { text: '' } },
    { name: 'Only letters', in: { text: 'hello' } },
    { name: 'Everything has to go', in: { text: '))((' } },
    { name: 'A good pair before a lonely one', in: { text: '()u(' } },
    { name: 'The lonely one is in the middle', in: { text: '(a)((b)' } },
    { name: 'Too many closed, more than once', in: { text: 'a)(b))c)' } },
    { name: 'Deep, but one is not closed', in: { text: '((((k)))' } },
    { name: 'Lonely ones on both sides', in: { text: ')(z)(' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 10)) {
    const open = r.pick([0.5, 0.35, 0.65]), letters = n > 10 ? 0.5 : 0.25
    return { text: r.list(n, () => (r.chance(letters) ? r.pick([...'abc']) : r.chance(open) ? '(' : ')')).join('') }
  },
  worst: (n) => ({ text: '('.repeat(n >> 1) + ')'.repeat(n >> 2) + 'a'.repeat(n - (n >> 1) - (n >> 2)) }),

  approaches: [
    {
      id: 'mend-one-mistake',
      name: 'Mend one mistake, then read again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each round reads the text from the front and takes out one bracket. Up to n brackets can be lonely, so there are up to n rounds.',
      idea: [
        'Read the text and count how many brackets are open. If a `)` comes when none is open, it has no partner. Take it out and begin again.',
        'If you get to the end and some are still open, a `(` is too many. Take out the last `(` of the text and begin again. When a round finds nothing wrong, the text is finished.',
      ],
      right: 'Where a\u00a0) comes with nothing open, one\u00a0) up to there has to go in any case, and without this one the part before it is in order. If some are open at the end, one\u00a0( has to go. The last one is a safe choice: behind it the count only falls, and it ends above 0. So it is above 0 there all the time, and with one less nothing gets below 0. No round takes out more than is needed.',
      use: 'For short texts. The rule about the last\u00a0( is worth remembering, because it needs no list of places.',
      views: { text: { type: 'row', label: 'what is left of the message' } },
      *steps({ text }) {
        let round = 0
        yield { at: 'begin', say: 'Read from the front and count the open brackets. At the first mistake one bracket goes.', vars: {}, text: { cells: text } }
        for (;;) {
          let open = 0, out = -1
          round++
          for (let i = 0; i < text.length && out < 0; i++) {
            if (text[i] === '(') open++
            else if (text[i] === ')' && open === 0) out = i
            else if (text[i] === ')') open--
          }
          const early = out >= 0
          if (!early && open > 0) out = text.lastIndexOf('(')
          if (out < 0) break
          yield { at: early ? 'early' : 'late', say: early ? `Nothing is open when the\u00a0) at place ${out} comes. It has no partner, so it goes.` : `The end is reached and ${open === 1 ? 'one is' : `${open} are`} still open. So a\u00a0( is too many. Take out the last one, at place ${out}.`, vars: { round, open }, text: { cells: text, at: { out }, tone: { bad: [out], kept: range(0, early ? out : 0) } } }
          text = text.slice(0, out) + text.slice(out + 1)
          yield { at: ['close', 'begin'], say: 'The gap closes. Read again from the front, because one mistake may hide another.', vars: { round }, text: { cells: text } }
        }
        yield { at: 'end', say: `${round > 1 ? 'This time nothing' : 'Nothing'} is wrong. The answer is ${text.length ? short(text) : 'an empty text'}.`, vars: { round }, text: { cells: text, tone: { good: range(0, text.length) } } }
        return text
      },
      code: {
        python: `
def without_lonely(text):
    while True:
        count, out = 0, -1                         #@ begin
        for i, sign in enumerate(text):
            if sign == "(":
                count += 1
            elif sign == ")" and count == 0:       #@ early
                out = i                            #@ early
                break
            elif sign == ")":
                count -= 1
        if out < 0 and count > 0:                  #@ late
            out = text.rfind("(")                  #@ late
        if out < 0:
            return text                            #@ end
        text = text[:out] + text[out + 1:]         #@ close
`,
        js: `
function withoutLonely(text) {
  while (true) {
    let open = 0, out = -1;                        //@ begin
    for (let i = 0; i < text.length && out < 0; i++) {
      if (text[i] === "(") open++;
      else if (text[i] === ")" && open === 0) out = i;   //@ early
      else if (text[i] === ")") open--;
    }
    if (out < 0 && open > 0) {                     //@ late
      out = text.lastIndexOf("(");                 //@ late
    }
    if (out < 0) return text;                      //@ end
    text = text.slice(0, out) + text.slice(out + 1);   //@ close
  }
}
`,
        java: `
class Solution {
  static String withoutLonely(String text) {
    while (true) {
      int open = 0, out = -1;                      //@ begin
      for (int i = 0; i < text.length() && out < 0; i++) {
        char sign = text.charAt(i);
        if (sign == '(') open++;
        else if (sign == ')' && open == 0) out = i;   //@ early
        else if (sign == ')') open--;
      }
      if (out < 0 && open > 0) {                   //@ late
        out = text.lastIndexOf('(');               //@ late
      }
      if (out < 0) return text;                    //@ end
      text = text.substring(0, out) + text.substring(out + 1);   //@ close
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string withoutLonely(string text) {
  while (true) {
    int open = 0, out = -1;                        //@ begin
    for (int i = 0; i < (int)text.size() && out < 0; i++) {
      if (text[i] == '(') open++;
      else if (text[i] == ')' && open == 0) out = i;   //@ early
      else if (text[i] == ')') open--;
    }
    if (out < 0 && open > 0) {                     //@ late
      out = text.rfind('(');                       //@ late
    }
    if (out < 0) return text;                      //@ end
    text.erase(out, 1);                            //@ close
  }
}
`,
      },
    },
    {
      id: 'once-from-each-side',
      name: 'Read once from each side',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over the text with one step for each sign. Apart from the texts that are built, only one number is needed.',
      idea: [
        'Walk from the left and count the open brackets. A `)` with nothing open is not copied. After this walk every `)` has a partner, but some `(` may still be alone.',
        'Seen from the right, a `(` is what a `)` was before: the end of a pair. So walk from the right and do the same with the roles swapped. Count the `)`, and leave out each `(` that finds none.',
      ],
      right: 'The first walk leaves out a\u00a0) only when no\u00a0( before it is free, and there one\u00a0) has to go in any case. After that each\u00a0) has a partner. The second walk gives every\u00a0) the nearest free\u00a0( before it and leaves out only a\u00a0( that no\u00a0) needs. So both walks together take out just what cannot have a partner.',
      use: 'When you want to do without a stack. Many questions on brackets become easy when the text is read a second time from the other end.',
      views: { text: { type: 'row', label: 'the message' }, walk: { type: 'row', label: 'count in this walk', index: false } },
      *steps({ text }) {
        const n = text.length, out = [], place = range(0, n)
        const draw = (at, say, i, count, counts, tone = {}) => ({ at, say, vars: { count }, text: { cells: text, at: i === undefined ? {} : { i }, tone: { gone: out.slice(), ...tone } }, walk: { cells: counts, tone: i === undefined ? {} : { now: [i] } } })
        let count = 0, counts = Array(n).fill(null)
        yield draw('begin', text ? 'First walk, from the left. It looks for a\u00a0) that has no\u00a0( before it.' : 'The message is empty, so there is nothing to do.', undefined, 0, counts)
        for (const i of place) {
          const c = text[i]
          if (c === '(') count++
          else if (c === ')' && count > 0) count--
          else if (c === ')') { counts[i] = 0; yield draw('early', `The\u00a0) at place ${i} finds nothing open. It is left out.`, i, count, counts, { bad: [i] }); out.push(i); continue } else { counts[i] = count; continue }
          counts[i] = count
          yield draw('left', c === '(' ? `The\u00a0( at place ${i} opens. ${count === 1 ? 'One is' : `${count} are`} open.` : `The\u00a0) at place ${i} closes one. ${count === 0 ? 'None is left' : count === 1 ? 'One is still' : `${count} are still`} open.`, i, count, counts, { good: [i] })
        }
        count = 0; counts = Array(n).fill(null)
        yield draw('turn', 'Second walk, from the right. Now a\u00a0) opens and a\u00a0( closes. It looks for a\u00a0( that has no\u00a0) behind it.', undefined, 0, counts)
        for (const i of [...place].reverse()) {
          const c = text[i]
          if (out.includes(i)) continue
          if (c === ')') count++
          else if (c === '(' && count > 0) count--
          else if (c === '(') { counts[i] = 0; yield draw('late', `The\u00a0( at place ${i} finds no\u00a0) behind it that is still free. It is left out.`, i, count, counts, { bad: [i] }); out.push(i); continue } else { counts[i] = count; continue }
          counts[i] = count
          yield draw('right', c === ')' ? `The\u00a0) at place ${i} waits for its (. ${count === 1 ? 'One is' : `${count} are`} waiting.` : `The\u00a0( at place ${i} finds a\u00a0). ${count === 0 ? 'None is left' : count === 1 ? 'One is still' : `${count} are still`} waiting.`, i, count, counts, { good: [i] })
        }
        const rest = place.filter((i) => !out.includes(i)), answer = signs(text, rest)
        yield draw('end', `Both walks are done. ${out.length ? `Without ${out.length === 1 ? 'the sign at place' : 'the signs at'} ${listed([...out].sort((a, b) => a - b))} it reads` : 'Nothing was left out:'} ${short(answer)}.`, undefined, 0, counts, { good: rest })
        return answer
      },
      code: {
        python: `
def without_lonely(text):
    first, count = [], 0                           #@ begin
    for sign in text:
        if sign == ")" and count == 0:
            continue                               #@ early
        count += (sign == "(") - (sign == ")")     #@ left
        first.append(sign)
    second, count = [], 0                          #@ turn
    for sign in reversed(first):
        if sign == "(" and count == 0:
            continue                               #@ late
        count += (sign == ")") - (sign == "(")     #@ right
        second.append(sign)
    return "".join(reversed(second))               #@ end
`,
        js: `
function withoutLonely(text) {
  const first = [], second = [];
  let count = 0;                                   //@ begin
  for (const sign of text) {
    if (sign === ")" && count === 0) continue;     //@ early
    if (sign === "(") count++;                     //@ left
    if (sign === ")") count--;                     //@ left
    first.push(sign);
  }
  count = 0;                                       //@ turn
  for (const sign of first.reverse()) {
    if (sign === "(" && count === 0) continue;     //@ late
    if (sign === ")") count++;                     //@ right
    if (sign === "(") count--;                     //@ right
    second.push(sign);
  }
  return second.reverse().join("");                //@ end
}
`,
        java: `
class Solution {
  static String withoutLonely(String text) {
    StringBuilder first = new StringBuilder(), second = new StringBuilder();
    int count = 0;                                 //@ begin
    for (char sign : text.toCharArray()) {
      if (sign == ')' && count == 0) continue;     //@ early
      if (sign == '(') count++;                    //@ left
      if (sign == ')') count--;                    //@ left
      first.append(sign);
    }
    count = 0;                                     //@ turn
    for (char sign : first.reverse().toString().toCharArray()) {
      if (sign == '(' && count == 0) continue;     //@ late
      if (sign == ')') count++;                    //@ right
      if (sign == '(') count--;                    //@ right
      second.append(sign);
    }
    return second.reverse().toString();            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string withoutLonely(const string& text) {
  string first, second;
  int count = 0;                                   //@ begin
  for (char sign : text) {
    if (sign == ')' && count == 0) continue;       //@ early
    if (sign == '(') count++;                      //@ left
    if (sign == ')') count--;                      //@ left
    first.push_back(sign);
  }
  count = 0;                                       //@ turn
  reverse(first.begin(), first.end());
  for (char sign : first) {
    if (sign == '(' && count == 0) continue;       //@ late
    if (sign == ')') count++;                      //@ right
    if (sign == '(') count--;                      //@ right
    second.push_back(sign);
  }
  reverse(second.begin(), second.end());
  return second;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-lonely-places',
      name: 'A stack of all places without a partner',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each place goes onto the stack once and leaves it at most once. At the end one more walk copies the signs that stay.',
      idea: [
        'The stack holds the places of all brackets that have **no partner so far**. Every new bracket asks one question: is a `(` on top?',
        'If a `)` finds a `(` on top, both have a partner now, and the place comes off. In every other case the new bracket has no partner yet, so its own place goes on top.',
        'When the text is over, nobody can find a partner any more. What lies on the stack is exactly what has to go.',
      ],
      right: 'On the stack all\u00a0) lie below all\u00a0(, because a\u00a0) never goes on top of a\u00a0(. A\u00a0) on the stack had only\u00a0) below it when it came, so no\u00a0( before it was free. A\u00a0( on the stack was never closed, because each\u00a0) behind it took a later one. So nothing on the stack can find a partner, everything else has one, and to take out fewer would leave one alone.',
      use: 'The usual way, and the one that also tells you which brackets they are, for example to mark them in an editor.',
      views: { text: { type: 'row', label: 'the message' }, lonely: { type: 'stack', label: 'no partner so far: bracket and place' } },
      *steps({ text }) {
        const lonely = [], n = text.length, done = [], cells = () => lonely.map((i) => `${text[i]} ${i}`)
        const draw = (at, say, i, tone = {}, look) => ({ at, say, vars: {}, text: { cells: text, at: i === undefined ? {} : { i }, tone: { kept: done.slice(), ...tone } }, lonely: { cells: cells(), tone: look && lonely.length ? { [look]: [lonely.length - 1] } : {} } })
        yield draw('begin', text ? 'The stack is empty. It will hold the place of each bracket that has no partner so far.' : 'The message is empty, so there is nothing to do.')
        for (let i = 0; i < n; i++) {
          const c = text[i], top = lonely.at(-1)
          if (c !== '(' && c !== ')') continue
          if (c === ')' && top !== undefined && text[top] === '(') {
            lonely.pop()
            yield draw('pair', `The\u00a0) at place ${i} finds a\u00a0( on top, the one at ${top}. Both have a partner now, so ${top} comes off.`, i, { good: [top, i] })
            done.push(top, i)
            continue
          }
          lonely.push(i)
          if (c === '(') yield draw('wait', `The\u00a0( at place ${i} has no partner yet. Its place goes on top.`, i, { now: [i] }, 'now')
          else yield draw('wait', `The\u00a0) at place ${i} finds ${top === undefined ? 'an empty stack' : 'no\u00a0( on top'}. Nothing before it can be its partner, so its place goes on the stack.`, i, { bad: [i] }, 'bad')
        }
        const all = range(0, lonely.length), rest = range(0, n).filter((i) => !lonely.includes(i)), answer = signs(text, rest)
        yield { ...draw('over', lonely.length ? `The text is over, so nobody finds a partner any more. ${lonely.length === 1 ? 'The sign at place' : 'The signs at'} ${lonely.length > 9 ? 'these places' : listed(lonely)} must go.` : 'The text is over and the stack is empty. Nothing has to go.', undefined, { bad: lonely }), lonely: { cells: cells(), tone: { bad: all } } }
        yield { ...draw('end', `Copy everything else: ${short(answer)}.`, undefined, { kept: [], gone: lonely, good: rest }), lonely: { cells: cells(), tone: { gone: all } } }
        return answer
      },
      code: {
        python: `
def without_lonely(text):
    lonely = []                                    #@ begin
    for i, sign in enumerate(text):
        if sign == ")" and lonely and text[lonely[-1]] == "(":   #@ pair
            lonely.pop()                           #@ pair
        elif sign in "()":
            lonely.append(i)                       #@ wait
    out = set(lonely)                              #@ over
    return "".join(sign for i, sign in enumerate(text) if i not in out)   #@ end
`,
        js: `
function withoutLonely(text) {
  const lonely = [];                               //@ begin
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ")" && text[lonely.at(-1)] === "(") {   //@ pair
      lonely.pop();                                //@ pair
    } else if (text[i] === "(" || text[i] === ")") {
      lonely.push(i);                              //@ wait
    }
  }
  const out = new Set(lonely);                     //@ over
  return [...text].filter((_, i) => !out.has(i)).join("");   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String withoutLonely(String text) {
    Deque<Integer> lonely = new ArrayDeque<>();    //@ begin
    for (int i = 0; i < text.length(); i++) {
      char sign = text.charAt(i);
      boolean free = !lonely.isEmpty() && text.charAt(lonely.peek()) == '(';
      if (sign == ')' && free) {                   //@ pair
        lonely.pop();                              //@ pair
      } else if (sign == '(' || sign == ')') {
        lonely.push(i);                            //@ wait
      }
    }
    boolean[] out = new boolean[text.length()];
    for (int i : lonely) out[i] = true;            //@ over
    StringBuilder left = new StringBuilder();
    for (int i = 0; i < text.length(); i++) if (!out[i]) left.append(text.charAt(i));
    return left.toString();                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string withoutLonely(const string& text) {
  vector<int> lonely;                              //@ begin
  for (int i = 0; i < (int)text.size(); i++) {
    if (text[i] == ')' && !lonely.empty() && text[lonely.back()] == '(') {   //@ pair
      lonely.pop_back();                           //@ pair
    } else if (text[i] == '(' || text[i] == ')') {
      lonely.push_back(i);                         //@ wait
    }
  }
  vector<bool> out(text.size());
  for (int i : lonely) out[i] = true;              //@ over
  string left;
  for (int i = 0; i < (int)text.size(); i++) if (!out[i]) left += text[i];
  return left;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only compares how many there are of each kind',
      js: `
function withoutLonely(text) {
  const signs = [...text], count = (c) => signs.filter((x) => x === c).length;
  let over = count("(") - count(")");
  while (over > 0) { signs.splice(signs.lastIndexOf("("), 1); over--; }
  while (over < 0) { signs.splice(signs.indexOf(")"), 1); over++; }
  return signs.join("");
}
`,
    },
    {
      name: 'Forgets those that are never closed',
      js: `
function withoutLonely(text) {
  let open = 0, left = "";
  for (const sign of text) {
    if (sign === ")" && open === 0) continue;
    if (sign === "(") open++;
    if (sign === ")") open--;
    left += sign;
  }
  return left;
}
`,
    },
    {
      name: 'Takes out the first\u00a0( when some stay open',
      js: `
function withoutLonely(text) {
  let open = 0;
  const left = [];
  for (const sign of text) {
    if (sign === ")" && open === 0) continue;
    if (sign === "(") open++;
    if (sign === ")") open--;
    left.push(sign);
  }
  while (open-- > 0) left.splice(left.indexOf("("), 1);
  return left.join("");
}
`,
    },
    {
      name: 'Takes out every bracket as soon as one is lonely',
      js: `
function withoutLonely(text) {
  let open = 0, fine = true;
  for (const sign of text) {
    if (sign === "(") open++;
    if (sign === ")" && --open < 0) fine = false;
  }
  return fine && open === 0 ? text : text.replace(/[()]/g, "");
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting both kinds and comparing', text: 'As many\u00a0( as\u00a0) says nothing about the order. In )( both are lonely, although the numbers are equal.', wrong: 'Only compares how many there are of each kind', shows: { text: ')x(' } },
    { title: 'Stopping when the text is read', text: 'A walk from the left finds only the\u00a0) without a partner. Which ( are never closed is known when the text is over, so something has to be done after the loop.', wrong: 'Forgets those that are never closed', shows: { text: '(a(' } },
    { title: 'Taking out the wrong\u00a0(', text: 'If one\u00a0( stays open, not just any of them may go. The first one may be the partner of a\u00a0) that comes soon after it. Safe are the ones that still wait on the stack, or the last ones in the text.', wrong: 'Takes out the first\u00a0( when some stay open', shows: { text: '()(' } },
    { title: 'Taking out more than needed', text: 'Without any brackets every text is in order. But the task asks for as few removals as possible, so a pair that is complete has to stay.', wrong: 'Takes out every bracket as soon as one is lonely', shows: { text: '(b))' } },
  ],
  questions: [
    { q: 'Why are several answers right?', a: 'If ) comes too often, any of the\u00a0) up to that place may go, not only the last one. The same holds for\u00a0( from the other side. What is fixed is how many of each kind have to go, not which. The tests accept every text that is in order, keeps all letters and loses the fewest brackets.' },
    { q: 'What must I change to list all possible texts?', a: 'Then one walk is not enough, because the choices multiply. You count first how many of each kind have to go, and then try the places one after the other. There can be very many results, so that only works for short texts.' },
    { q: 'Why keep places on the stack and not the brackets?', a: 'From a place you can look up the bracket, but not the other way round. At the end you have to know which signs to leave out, and all\u00a0( look the same.' },
    { q: 'Does it work with square and curly brackets too?', a: 'Not with the fewest removals. In ([)] a stack sees that\u00a0) does not fit on [, but whether\u00a0( and\u00a0) should go or [ and ] depends on what else is there. For several kinds you need a table over all stretches of the text.' },
  ],
  related: ['fewest-brackets-to-add', 'all-repairs-of-a-bracket-row', 'are-the-brackets-closed-properly'],
}
