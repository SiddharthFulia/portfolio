const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// A row of n round brackets in which everything is closed (n even).
function inOrder(r, n) {
  let open = 0, text = ''
  while (text.length < n) {
    if (open && (open >= n - text.length || r.chance(0.5))) { text += ')'; open-- } else { text += '('; open++ }
  }
  return text
}

export default {
  rank: 254,
  title: 'Longest stretch of valid brackets',
  known: ['balanced brackets'],
  also: ['longest valid parentheses', 'longest balanced substring'],
  level: 'hard',
  sections: ['strings', 'dp-sequences'],
  tags: ['stack', 'dynamic programming'],
  topics: ['stacks'],
  about: 'A row of round brackets is full of mistakes. How long is the longest piece in which each one has its partner?',

  task: [
    'A damaged file has left you with a row of round brackets. Some have lost their partner. Find the longest stretch, without a gap, in which everything is opened and closed properly.',
    'A stretch is valid when each opening bracket in it is closed later in the same stretch, and each closing one belongs to an opening one before it. Valid pieces may lie inside each other or side by side. Return the number of letters of the longest valid stretch, or 0 if there is none.',
  ],
  call: {
    name: 'longestValid',
    takes: { text: { type: 'string', label: 'Brackets', least: 0, upTo: 100000, most: 12, letters: '()', lettersSay: 'only the round brackets ( and )' } },
    gives: 'int',
  },
  examples: [
    { in: { text: '(()())(()' }, out: 6, why: 'The first six belong together: one pair around two others. Then one bracket opens that is never closed, so the last pair stands alone.' },
    { in: { text: '((())' }, out: 4, why: 'The very first bracket has no partner. The stretch begins right after it.' },
    { in: { text: ')()())()' }, out: 4, why: 'Two pairs side by side make one stretch of 4. The bracket behind them closes nothing and cuts them off from the last pair.' },
    { in: { text: '))((' }, out: 0, why: 'Two close too early and two open too late. No pair fits.' },
  ],
  limits: [
    { is: '0 to 100,000 brackets', so: 'If you begin anew at every place, that can be 5 billion steps.' },
    { is: 'Only one kind, ( and )', so: 'So a counter is enough to see how many are open. Which kind is open is no question here.', met: ({ text }) => text.includes('(') && text.includes(')') },
  ],
  hints: [
    'Fix the place where the stretch begins and count how many brackets are open. When is the stretch valid, and when can no longer stretch from here ever be valid?',
    'Every bracket without a partner is a wall: no valid stretch reaches across it. The answer is the largest number of brackets between two neighbouring walls. The two ends of the text are walls too.',
    'A closing bracket finds its partner on a stack. If you keep places there and not letters, what does the place that is on top after the pair has gone tell you?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, text: { cells: text, tone } })
      yield draw('Nine brackets. Which piece without a gap is in order, and as long as possible?')
      yield draw('Places 1 and 2 are a pair: opened and closed right away. That is a valid stretch of 2.', { good: [1, 2] })
      yield draw('Side by side with the next pair it is a stretch of 4.', { good: [1, 2, 3, 4] })
      yield draw('And the pair at 0 and 5 closes around them. All six belong together.', { good: range(0, 6) })
      yield draw('It does not go on: the bracket at 6 opens and is never closed.', { good: range(0, 6), bad: [6] })
      yield draw('The pair behind it is valid as well, but it must not be added. A stretch has no gap.', { kept: range(0, 6), bad: [6], pair: [7, 8] })
      yield draw('The longest valid stretch has 6 letters. The length is asked for, not the place.', { good: range(0, 6) }, { answer: 6 })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'A single bracket', in: { text: ')' } },
    { name: 'Closing before opening', in: { text: ')(' } },
    { name: 'The whole text', in: { text: '(())()' } },
    { name: 'The longest one is the last', in: { text: '())((()))' } },
    { name: 'One stays open in the middle', in: { text: '()()(()()()' } },
    { name: 'Joined only by the last bracket', in: { text: ')()(()()))' } },
    { name: 'Two walls, three pieces', in: { text: '()(()()(()' } },
    { name: 'Deep but never closed', in: { text: '((((()' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 12)) {
    let text = ''
    while (text.length < n) text += r.chance(0.35) ? r.pick('()') : inOrder(r, 2 * r.int(1, n > 12 ? 40 : 3))
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: '('.repeat(n - (n >> 1)) + ')'.repeat(n >> 1) }),

  approaches: [
    {
      id: 'begin-at-every-place',
      name: 'Begin at every place and count',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n places to begin at, and from each of them the count can run to the end of the text.',
      idea: [
        'Fix the first bracket of the stretch and walk to the right. Count one up for each bracket that opens and one down for each that closes. The number says how many are open.',
        'Whenever it is 0, the stretch from the beginning to here is valid. If it falls below 0, a bracket closes that was never opened. Then no longer stretch from this beginning can be valid either, so go on with the next one.',
      ],
      right: 'With a single kind of bracket a stretch is valid exactly when the count never falls below 0 and ends at 0. For each beginning every end is looked at, except those behind a point where the count was below 0, and those cannot be valid. So no valid stretch is missed.',
      use: 'For short texts and as a check. For long ones it counts the same brackets thousands of times.',
      views: { text: { type: 'row', label: 'text' }, open: { type: 'row', label: 'how many are open after each', index: false } },
      *steps({ text }) {
        let best = 0
        const n = text.length
        yield { at: 'begin', say: n ? 'Which stretch is the longest in order? Try every place as the beginning, and count how many brackets are open.' : 'The text is empty, so there is no stretch.', vars: { best }, text: { cells: text }, open: { cells: [] } }
        for (let start = 0; start < n; start++) {
          let open = 0, end = start, far = -1, below = false
          const counts = []
          for (; end < n; end++) {
            open += text[end] === '(' ? 1 : -1
            counts.push(open)
            if (open < 0) { below = true; break }
            if (!open) far = end
          }
          const long = far < 0 ? 0 : far - start + 1, more = long > best
          const found = long ? `The last 0 comes at place ${far}, so the stretch has ${long} letters. ${more ? 'That is the longest so far.' : long === best ? 'We already had one as long.' : `We already had ${best}.`}` : ''
          best = Math.max(best, long)
          const say = below && end === start ? `Begin at ${start}: this bracket closes and nothing is open. No stretch can begin here.` : `Begin at ${start}. ${found || (below ? 'The count falls below 0.' : 'The count never comes back to 0.')}`
          yield { at: below && !long ? ['count', 'stop'] : long ? ['count', 'found'] : 'count', say, vars: { start, best }, text: { cells: text, tone: { gone: range(0, start), good: range(start, far + 1), bad: below ? [end] : long ? [] : [start] } }, open: { cells: counts, shift: start, tone: { good: counts.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0), bad: below ? [counts.length - 1] : [] } } }
        }
        yield { at: 'end', say: `Every beginning was tried. The longest valid stretch has ${best} letters.`, vars: { best }, text: { cells: text }, open: { cells: [], shift: 0 } }
        return best
      },
      code: {
        python: `
def longest_valid(text):
    best = 0                                     #@ begin
    for start in range(len(text)):
        count = 0
        for end in range(start, len(text)):      #@ count
            count += 1 if text[end] == "(" else -1   #@ count
            if count < 0:                        #@ stop
                break                            #@ stop
            if count == 0:                       #@ found
                best = max(best, end - start + 1)   #@ found
    return best                                  #@ end
`,
        js: `
function longestValid(text) {
  let best = 0;                                  //@ begin
  for (let start = 0; start < text.length; start++) {
    let count = 0;
    for (let end = start; end < text.length; end++) {   //@ count
      count += text[end] === "(" ? 1 : -1;       //@ count
      if (count < 0) break;                      //@ stop
      if (count === 0 && end - start + 1 > best) {   //@ found
        best = end - start + 1;                  //@ found
      }
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestValid(String text) {
    int best = 0;                                //@ begin
    for (int start = 0; start < text.length(); start++) {
      int count = 0;
      for (int end = start; end < text.length(); end++) {   //@ count
        count += text.charAt(end) == '(' ? 1 : -1;   //@ count
        if (count < 0) break;                    //@ stop
        if (count == 0) {                        //@ found
          best = Math.max(best, end - start + 1);   //@ found
        }
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int longestValid(const string& text) {
  int n = text.size(), best = 0;                 //@ begin
  for (int start = 0; start < n; start++) {
    int count = 0;
    for (int end = start; end < n; end++) {      //@ count
      count += text[end] == '(' ? 1 : -1;        //@ count
      if (count < 0) break;                      //@ stop
      if (count == 0) {                          //@ found
        best = max(best, end - start + 1);       //@ found
      }
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-places',
      name: 'A stack of places, with the last wall below',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each place goes onto the stack at most once and leaves it at most once. If nothing is ever closed, all n places lie there.',
      idea: [
        'Every bracket without a partner is a wall. Keep the places of the open brackets on a stack, and at the very bottom the place of the last closing bracket without a partner. At the start that is -1, the place before the text.',
        'A closing bracket takes the top away. If something is left, everything after the new top is in order, up to here. The distance to it is the length of the valid stretch that ends here.',
        'If nothing is left, the bracket had no partner. Then its place is the new wall at the bottom.',
      ],
      right: 'After a pair has gone, the top is the nearest place to the left that has no partner yet. Everything between it and the current place has found one, otherwise it would still lie on the stack. So the stretch reaches exactly that far, and it cannot reach further, because the top itself is not closed. As this is measured at every closing bracket, the longest stretch is measured at its own end.',
      use: 'As a first choice. The distance to what lies on top of a stack answers many questions about the nearest place that is in the way.',
      views: { text: { type: 'row', label: 'text' }, waiting: { type: 'stack', label: 'places: the wall, then what is open' } },
      *steps({ text }) {
        const waiting = [-1]
        let best = 0
        const draw = (at, say, i, tone = {}, top) => ({ at, say, vars: { best }, text: { cells: text, at: i < text.length ? { i } : {}, tone }, waiting: { cells: waiting, tone: top ? { [top]: [waiting.length - 1] } : {} } })
        yield draw('begin', 'At the bottom of the stack lies a wall: the last place that no stretch can cross. At first it is -1, just before the text.', text.length, {}, 'bad')
        for (let i = 0; i < text.length; i++) {
          if (text[i] === '(') {
            const outer = waiting.length > 1 ? waiting.at(-1) : null
            waiting.push(i)
            yield draw('open', outer === null ? `The bracket at ${i} opens. Its place goes onto the stack, it has no partner yet.` : `The bracket at ${i} opens before ${outer} is closed. Its place goes on top, so it is the next one to be closed.`, i, { now: [i] }, 'good')
            continue
          }
          const from = waiting.pop()
          if (!waiting.length) {
            waiting.push(i)
            yield draw('wall', `The bracket at ${i} closes, but nothing was open: the wall itself came off. So ${i} is the new wall.`, i, { bad: [i] }, 'bad')
            continue
          }
          const top = waiting.at(-1), long = i - top, more = long > best
          best = Math.max(best, long)
          yield draw('close', `${i} closes ${from}. Now ${top} lies on top, so all from ${top + 1} to ${i} is in order: ${long} letters${more ? ', the most so far' : ''}.`, i, { good: range(top + 1, i + 1), pair: [from, i] }, 'now')
        }
        yield draw('end', `The text is read. The longest valid stretch has ${best} letters.`, text.length)
        return best
      },
      code: {
        python: `
def longest_valid(text):
    waiting = [-1]                               #@ begin
    best = 0                                     #@ begin
    for i, bracket in enumerate(text):
        if bracket == "(":                       #@ open
            waiting.append(i)                    #@ open
            continue
        waiting.pop()                            #@ wall close
        if not waiting:                          #@ wall
            waiting.append(i)                    #@ wall
        else:                                    #@ close
            best = max(best, i - waiting[-1])    #@ close
    return best                                  #@ end
`,
        js: `
function longestValid(text) {
  const waiting = [-1];                          //@ begin
  let best = 0;                                  //@ begin
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") {                       //@ open
      waiting.push(i);                           //@ open
      continue;
    }
    waiting.pop();                               //@ wall close
    if (waiting.length === 0) {                  //@ wall
      waiting.push(i);                           //@ wall
    } else {                                     //@ close
      best = Math.max(best, i - waiting.at(-1));   //@ close
    }
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestValid(String text) {
    Deque<Integer> waiting = new ArrayDeque<>();   //@ begin
    waiting.push(-1);                            //@ begin
    int best = 0;                                //@ begin
    for (int i = 0; i < text.length(); i++) {
      if (text.charAt(i) == '(') {               //@ open
        waiting.push(i);                         //@ open
        continue;
      }
      waiting.pop();                             //@ wall close
      if (waiting.isEmpty()) {                   //@ wall
        waiting.push(i);                         //@ wall
      } else {                                   //@ close
        best = Math.max(best, i - waiting.peek());   //@ close
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestValid(string text) {
  vector<int> waiting = {-1};                    //@ begin
  int best = 0;                                  //@ begin
  for (int i = 0; i < (int)text.size(); i++) {
    if (text[i] == '(') {                        //@ open
      waiting.push_back(i);                      //@ open
      continue;
    }
    waiting.pop_back();                          //@ wall close
    if (waiting.empty()) {                       //@ wall
      waiting.push_back(i);                      //@ wall
    } else {                                     //@ close
      best = max(best, i - waiting.back());      //@ close
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'longest-that-ends-here',
      name: 'For each place, the longest that ends there',
      time: 'O(n)', space: 'O(n)',
      cost: 'One step for each place, because the partner is found with a jump and not with a search. The list of lengths needs n numbers.',
      idea: [
        'Write down for each place how long the valid stretch is that ends right there. For an opening bracket that is 0.',
        'A closing bracket jumps over the stretch that ends just before it. What stands in front of that stretch must be its partner. If it is an opening bracket, both close around the stretch, which makes it 2 longer.',
        'Now another valid stretch may end just before the partner. It is joined on, and its length is already written down.',
      ],
      right: 'Take a closing bracket. Everything in the stretch before it already has partners in there, so it cannot be the partner. And if the letter in front of the stretch is no opening bracket, there is none at all. Joining the stretch in front of the partner makes the result as long as possible: if a longer one existed, a longer stretch would end in front of the partner, against what is written down there.',
      use: 'To practise tables over places: what is the best that ends here? With the numbers you can also say where the stretch begins.',
      views: { text: { type: 'row', label: 'text' }, ends: { type: 'row', label: 'longest valid stretch that ends here', index: false } },
      *steps({ text }) {
        const ends = []
        let best = 0
        const draw = (at, say, i, tone = {}, other = {}) => ({ at, say, vars: { best }, text: { cells: text, at: i < text.length ? { i } : {}, tone }, ends: { cells: ends, tone: other } })
        yield draw('begin', text ? 'Below each place we write how long the longest valid stretch is that ends exactly there. The largest number is the answer.' : 'The text is empty, so there is nothing to write down.', text.length)
        for (let i = 0; i < text.length; i++) {
          ends.push(0)
          if (text[i] === '(') {
            yield draw('open', i ? `Place ${i} opens, so no valid stretch ends here. Write 0.` : 'Place 0 opens. A valid stretch cannot end with an opening bracket, so write 0.', i, { now: [i] }, { now: [i] })
            continue
          }
          const inside = i ? ends[i - 1] : 0, partner = i - inside - 1
          if (partner < 0 || text[partner] !== '(') {
            yield draw('none', partner < 0 ? `Place ${i} closes. ${inside ? `Jump over the ${inside} letters before it: there` : 'Before it there'} is nothing, so it has no partner. Write 0.` : `Place ${i} closes. ${inside ? `Jump over the ${inside} letters before it to ${partner}` : `Before it, at ${partner},`} ${inside ? 'and there' : ''} stands no opening bracket. Write 0.`.replace('  ', ' '), i, { bad: [i], gone: range(partner + 1, i) }, { bad: [i] })
            continue
          }
          ends[i] = inside + 2
          const before = partner ? ends[partner - 1] : 0
          if (!before) best = Math.max(best, ends[i])
          yield draw(before ? 'pair' : ['pair', 'best'], `Place ${i} closes. ${inside ? `Jump over the ${inside} letters before it: at ${partner} stands` : `Right before it, at ${partner}, stands`} an opening bracket. ${inside} + 2 = ${ends[i]}.`, i, { pair: [partner, i], good: range(partner + 1, i) }, { now: [i], pair: i ? [i - 1] : [] })
          if (before) {
            ends[i] += before
            best = Math.max(best, ends[i])
            yield draw(['join', 'best'], `Just before ${partner} another valid stretch ends, with ${before} letters. Together that is ${ends[i]}.`, i, { good: range(i - ends[i] + 1, i + 1) }, { good: [i], pair: [partner - 1] })
          }
        }
        yield draw('end', `The largest number in the lower row is ${best}.`, text.length, {}, { good: best ? [ends.indexOf(best)] : [] })
        return best
      },
      code: {
        python: `
def longest_valid(text):
    ends = [0] * len(text)                       #@ begin
    best = 0                                     #@ begin
    for i, bracket in enumerate(text):
        if bracket == "(":                       #@ open
            continue                             #@ open
        inside = ends[i - 1] if i > 0 else 0
        partner = i - inside - 1
        if partner < 0 or text[partner] == ")":  #@ none
            continue                             #@ none
        ends[i] = inside + 2                     #@ pair
        if partner > 0:                          #@ join
            ends[i] += ends[partner - 1]         #@ join
        best = max(best, ends[i])                #@ best
    return best                                  #@ end
`,
        js: `
function longestValid(text) {
  const ends = Array(text.length).fill(0);       //@ begin
  let best = 0;                                  //@ begin
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") continue;               //@ open
    const inside = i > 0 ? ends[i - 1] : 0;
    const partner = i - inside - 1;
    if (partner < 0 || text[partner] === ")") continue;   //@ none
    ends[i] = inside + 2;                        //@ pair
    if (partner > 0) {                           //@ join
      ends[i] += ends[partner - 1];              //@ join
    }
    best = Math.max(best, ends[i]);              //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestValid(String text) {
    int[] ends = new int[text.length()];         //@ begin
    int best = 0;                                //@ begin
    for (int i = 0; i < text.length(); i++) {
      if (text.charAt(i) == '(') continue;       //@ open
      int inside = i > 0 ? ends[i - 1] : 0;
      int partner = i - inside - 1;
      if (partner < 0 || text.charAt(partner) == ')') continue;   //@ none
      ends[i] = inside + 2;                      //@ pair
      if (partner > 0) {                         //@ join
        ends[i] += ends[partner - 1];            //@ join
      }
      best = Math.max(best, ends[i]);              //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestValid(string text) {
  vector<int> ends(text.size());                 //@ begin
  int best = 0;                                  //@ begin
  for (int i = 0; i < (int)text.size(); i++) {
    if (text[i] == '(') continue;                //@ open
    int inside = i > 0 ? ends[i - 1] : 0;
    int partner = i - inside - 1;
    if (partner < 0 || text[partner] == ')') continue;   //@ none
    ends[i] = inside + 2;                        //@ pair
    if (partner > 0) {                           //@ join
      ends[i] += ends[partner - 1];              //@ join
    }
    best = max(best, ends[i]);                   //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-from-both-sides',
      name: 'Two counters, once from each side',
      time: 'O(n)', space: 'O(1)',
      cost: 'The text is read twice, and only a few numbers are kept, however long it is.',
      idea: [
        'Walk from left to right and count opening and closing brackets. When both numbers are equal, a valid stretch ends here. When more have closed than opened, no stretch reaches across this place: set both to 0.',
        'One case slips through. If a bracket is opened and never closed, the two numbers stay unequal from there on, and a valid stretch behind it is not seen.',
        'So walk a second time, from right to left, with the two roles swapped. Now a surplus opening bracket is the wall that sets both to 0.',
      ],
      right: 'All closing brackets without a partner stand before all opening ones without a partner, otherwise two of them would be a pair. The longest stretch lies between two such walls. If no unpaired opening bracket stands to its left, the first walk has set its counters to 0 at the wall just before it, and at its end both are equal. If there is one, then no unpaired closing bracket stands to its right, and the walk from the right finds it in the same way.',
      use: 'When memory counts, or the text can be read from both ends. It works for one kind of bracket only.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        const n = text.length
        let best = 0, most = 0
        const draw = (at, say, opened, closed, tone = {}, pointer = {}) => ({ at, say, vars: { opened, closed, best }, text: { cells: text, at: pointer, tone } })
        for (const right of [true, false]) {
          let opened = 0, closed = 0, from = right ? 0 : n - 1
          const side = right ? 'left' : 'right', reads = range(0, n)
          if (!right) reads.reverse()
          best = 0
          yield draw('begin', right ? 'Count opened and closed brackets from the left. Whenever both numbers are equal, everything since the start is in order.' : 'Seen from the left, one bracket that never closes hides all stretches behind it. So count a second time, from the right, with a best of its own.', 0, 0)
          for (const i of reads) {
            if (text[i] === '(') opened++
            else closed++
            const part = right ? range(from, i + 1) : range(i, from + 1), wall = right ? closed > opened : opened > closed
            if (opened === closed) {
              const more = 2 * closed > most
              best = Math.max(best, 2 * closed)
              most = Math.max(most, best)
              yield draw('equal', `Place ${i}: ${opened} opened and ${closed} closed. Equal, so ${2 * closed} letters in a row are valid${more ? ', the most so far' : ''}.`, opened, closed, { good: part }, { i })
            } else if (wall) {
              yield draw('wall', `Place ${i}: more ${right ? 'closed than opened' : 'opened than closed'}. ${right ? 'This one has no partner to its left' : 'This one has no partner to its right'}, so begin anew ${right ? 'behind it' : 'on its left'}.`, opened, closed, { bad: [i] }, { i })
              opened = closed = 0
              from = right ? i + 1 : i - 1
            } else yield draw(['count', (text[i] === '(') === right ? 'ahead' : 'behind'], `Place ${i} ${text[i] === '(' ? 'opens' : 'closes'}: ${opened} opened, ${closed} closed. Seen from the ${side}, ${Math.abs(opened - closed) === 1 ? 'one is' : `${Math.abs(opened - closed)} are`} still without a partner.`, opened, closed, { now: part }, { i })
          }
        }
        best = most
        yield draw('end', `Both walks are done, and the better result counts. The longest valid stretch has ${best} letters.`, 0, 0)
        return best
      },
      code: {
        python: `
def longest_valid(text):
    return max(walk(text, "("), walk(reversed(text), ")"))   #@ end

def walk(brackets, first):
    ahead = behind = best = 0                    #@ begin
    for bracket in brackets:
        if bracket == first:                     #@ count
            ahead += 1                           #@ ahead
        else:
            behind += 1                          #@ behind
        if ahead == behind:                      #@ equal
            best = max(best, 2 * behind)         #@ equal
        elif behind > ahead:                     #@ wall
            ahead = behind = 0                   #@ wall
    return best
`,
        js: `
function longestValid(text) {
  const n = text.length;
  return Math.max(walk(text, 0, n, 1), walk(text, n - 1, -1, -1));   //@ end
}

function walk(text, from, to, step) {
  const first = step > 0 ? "(" : ")";
  let ahead = 0, behind = 0, best = 0;           //@ begin
  for (let i = from; i !== to; i += step) {
    if (text[i] === first) ahead++;              //@ count ahead
    else behind++;                               //@ behind
    if (ahead === behind) {                      //@ equal
      best = Math.max(best, 2 * behind);         //@ equal
    } else if (behind > ahead) {                 //@ wall
      ahead = behind = 0;                        //@ wall
    }
  }
  return best;
}
`,
        java: `
class Solution {
  static int longestValid(String text) {
    int n = text.length();
    return Math.max(walk(text, 0, n, 1), walk(text, n - 1, -1, -1));   //@ end
  }

  static int walk(String text, int from, int to, int step) {
    char first = step > 0 ? '(' : ')';
    int ahead = 0, behind = 0, best = 0;         //@ begin
    for (int i = from; i != to; i += step) {
      if (text.charAt(i) == first) ahead++;      //@ count ahead
      else behind++;                             //@ behind
      if (ahead == behind) {                     //@ equal
        best = Math.max(best, 2 * behind);       //@ equal
      } else if (behind > ahead) {               //@ wall
        ahead = behind = 0;                      //@ wall
      }
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

template <class Place>
int walk(Place at, Place end, char first) {
  int ahead = 0, behind = 0, best = 0;           //@ begin
  for (; at != end; ++at) {
    if (*at == first) ahead++;                   //@ count ahead
    else behind++;                               //@ behind
    if (ahead == behind) {                       //@ equal
      best = max(best, 2 * behind);              //@ equal
    } else if (behind > ahead) {                 //@ wall
      ahead = behind = 0;                        //@ wall
    }
  }
  return best;
}

int longestValid(const string& text) {
  return max(walk(text.begin(), text.end(), '('), walk(text.rbegin(), text.rend(), ')'));   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up all pairs, also when they lie apart',
      js: `
function longestValid(text) {
  let open = 0, pairs = 0;
  for (const c of text) {
    if (c === "(") open++;
    else if (open) { open--; pairs++; }
  }
  return 2 * pairs;
}
`,
    },
    {
      name: 'Counts from the left only',
      js: `
function longestValid(text) {
  let opened = 0, closed = 0, best = 0;
  for (const c of text) {
    if (c === "(") opened++; else closed++;
    if (opened === closed) best = Math.max(best, 2 * closed);
    else if (closed > opened) opened = closed = 0;
  }
  return best;
}
`,
    },
    {
      name: 'Does not join stretches that stand side by side',
      js: `
function longestValid(text) {
  const waiting = [];
  let best = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") waiting.push(i);
    else if (waiting.length) best = Math.max(best, i - waiting.pop() + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Measures from place 0 when the stack is empty',
      js: `
function longestValid(text) {
  const waiting = [];
  let best = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") waiting.push(i);
    else if (waiting.length) {
      waiting.pop();
      best = Math.max(best, waiting.length ? i - waiting.at(-1) : i + 1);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting pairs in the whole text', text: 'Pairs that are cut off from each other do not make one stretch. Here a bracket without a partner stands between two pairs, so the answer is 2 and not 4.', wrong: 'Adds up all pairs, also when they lie apart', shows: { text: '()(()' } },
    { title: 'Counting from one side only', text: 'After an opening bracket that is never closed the two counters never meet again, and everything behind it is lost. The walk from the other side finds it.', wrong: 'Counts from the left only', shows: { text: '(()' } },
    { title: 'Measuring from the partner', text: 'The stretch does not end at the partner of the closing bracket. What is valid just before the partner belongs to it as well. Measure from what lies on the stack after the partner has gone.', wrong: 'Does not join stretches that stand side by side', shows: { text: '()()' } },
    { title: 'Forgetting where the last wall was', text: 'When the stack is empty, the stretch does not always reach back to the beginning of the text. A closing bracket without a partner has cut it off. Keep the place of this bracket at the bottom of the stack.', wrong: 'Measures from place 0 when the stack is empty', shows: { text: '())()' } },
  ],
  questions: [
    { q: 'Why does a stack hold places and not brackets?', a: 'All brackets that wait are the same, so the letter says nothing. The place tells how far the valid stretch reaches back. The distance between two places is the length that is asked for.' },
    { q: 'What is the -1 at the bottom of the stack for?', a: 'It is the wall before the first letter. For the text () the closing bracket at place 1 takes the 0 away, and 1 − (-1) = 2 is the right length. Without it you would need a special case for every stretch that begins at the front.' },
    { q: 'How do I get the stretch itself?', a: 'Whenever a new longest length is found, write down the place where it ends. The stretch then begins at this place minus the length plus one.' },
    { q: 'Does it work with several kinds of brackets?', a: 'The stack does, if a closing bracket of the wrong kind also becomes a wall and everything below it is thrown away. The two counters do not, because they cannot see that ( and ] do not fit.' },
    { q: 'How few brackets must be taken out to make the whole text valid?', a: 'Exactly those without a partner: the walls. Count them with one walk, those that close while nothing is open, and those that are still open at the end.' },
  ],
}
