const t = (x) => `${x}`.replace('-', '−')
const times = (x, depth) => `${t(x)} · ${depth} = ${t(x * depth)}`
const TEXT = { type: 'row', index: false, label: 'the text, letter by letter' }
const DEPTH = { type: 'row', bars: true, index: false, label: 'how many lists are open at this letter' }
// The depth at each letter. Both brackets of a list count as lying in it.
function depthsOf(text) {
  let open = 0
  return [...text].map((c) => { if (c === '[') open++; const here = open; if (c === ']') open--; return here })
}
// A text of exactly n letters with lists up to `deep` inside each other
function build(r, n, deep, top) {
  let out = '[', open = 1, first = true
  const put = (x) => { out += (first ? '' : ',') + x; first = false }
  while (out.length + open < n - 12) {
    const dice = r.int(1, 10)
    if (dice <= 3 && open < deep) { put('['); open++; first = true } else if (dice <= 6 && open > 1) { out += ']'; open--; first = false } else put(r.int(-top, top))
  }
  const fill = () => n - out.length - open
  if (first && fill() > 0) put('7')
  while (fill() > 0) out += fill() % 2 ? ',[]' : ',7'
  return out + ']'.repeat(open)
}
function small(r) {
  const list = (depth) => `[${r.list(r.int(depth > 1 ? 0 : 1, 3), () => (depth < 4 && r.chance(0.45) ? list(depth + 1) : r.int(-9, r.pick([9, 9, 25])))).join(',')}]`
  for (;;) { const text = list(1); if (text.length <= 18) return text }
}

export default {
  rank: 18004,
  title: 'Sum of lists in lists, by depth',
  also: ['nested list weight sum', 'depth sum of nested lists', 'nested integers'],
  level: 'easy',
  sections: ['strings', 'design'],
  parts: { backtracking: 'recursion', strings: 'read-and-rewrite' },
  tags: ['recursion', 'depth-first search', 'stack'],
  topics: ['stacks'],
  about: 'A list holds numbers and further lists. Add up all numbers, each one times the number of lists around it.',

  task: [
    'For a treasure hunt, cards with points are packed into envelopes, and envelopes into envelopes. A text writes this down: a list in square brackets is an envelope, and in it stand numbers and further lists, with commas between them. An envelope can be empty.',
    'The more envelopes you have to open for a card, the more it counts: its number is taken once in the outermost list, twice in a list inside that, and so on. Return the sum of all cards. Cards can be negative. The text has no spaces.',
  ],
  call: {
    name: 'deepSum',
    takes: { text: { type: 'string', label: 'Lists in lists', letters: '0-9,\\-\\[\\]', lettersSay: 'only digits, minus, commas and square brackets, no spaces', least: 2, upTo: 100000, most: 18 } },
    gives: 'long',
    valid({ text }) {
      let list
      try { list = JSON.parse(text) } catch { return 'Every bracket needs its partner, and a comma stands only between two things.' }
      if (!Array.isArray(list)) return 'The text has to be a list, in square brackets.'
      if ((text.match(/\d+/g) ?? []).some((x) => +x > 1000000)) return 'The numbers go from -1,000,000 to 1,000,000.'
      if (Math.max(...depthsOf(text).filter((_, i) => text[i] === '[')) > 5000) return 'At most 5,000 lists inside each other.'
    },
  },
  examples: [
    { in: { text: '[3,[4,[-2]],1]' }, out: 6, why: '3 and 1 count once, 4 counts twice, and −2 counts three times: 3 + 8 − 6 + 1.' },
    { in: { text: '[[5],[],[5]]' }, out: 20, why: 'Both fives lie in two lists each. The empty list adds nothing.' },
    { in: { text: '[10,-10]' }, out: 0, why: 'Both stand in the outermost list and cancel each other.' },
  ],
  limits: [
    { is: 'A text of up to 100,000 letters', so: 'One walk through it is enough. Cutting the rest off and copying it at every list would be slow.' },
    { is: 'Up to 5,000 lists inside each other', so: 'Python allows about 1,000 open calls, so a function that calls itself for each list stops there.', met: ({ text }) => depthsOf(text).includes(5000) },
    { is: 'Numbers from -1,000,000 to 1,000,000', so: 'Five thousand lists deep, the sum can grow beyond 12 trillion. That needs 64 bits.', met: ({ text }) => text.includes('-1000000') && /(?<!-)1000000/.test(text) },
  ],
  hints: [
    'Write sample 1 on paper and put a small number above each card: how many lists are open there?',
    'A list inside a list is the same question again. Only one thing is different there.',
    'What does an opening bracket do to the depth, and what a closing one? Then you need no second look at anything.',
  ],
  asks: {
    views: { text: TEXT, depth: DEPTH },
    *steps({ text }) {
      const depth = depthsOf(text), draw = (say, tone = {}) => ({ say, text: { cells: text, tone }, depth: { cells: depth, tone } })
      yield draw('The text shows a list. In it are numbers and further lists. Below it stands how many lists are open at each letter.')
      yield draw('3 lies in the outermost list only. It counts once.', { now: [1] })
      yield draw('4 lies in a list inside that list. It counts twice, which makes 8.', { now: [4] })
      yield draw('−2 lies in three lists. It counts three times: −6.', { now: [7, 8] })
      yield draw('Behind two closing brackets only the outermost list is open again. So 1 counts once, though it stands last.', { now: [12] })
      yield draw('3 + 8 − 6 + 1 = 6. Return 6.', { good: [1, 4, 7, 8, 12] })
    },
  },
  hidden: [
    { name: 'An empty list', in: { text: '[]' }, breaks: 'Reading a number right behind the first bracket without looking. There is none, and the sum is 0.' },
    { name: 'Numbers with several digits', in: { text: '[12,[305]]' }, breaks: 'Taking each digit as a number of its own. 12 would count 3, and 305 would count 8.', catches: ['Takes every digit as a number'] },
    { name: 'Less than zero', in: { text: '[-5,[2,-3]]' }, breaks: 'Skipping the minus like a comma. Then −5 becomes 5, and −3 becomes 3.', catches: ['Overlooks the minus'] },
    { name: 'A card behind an envelope', in: { text: '[[4],6]' }, breaks: 'Counting opened brackets and never the closed ones. The 6 would still have the depth 2.', catches: ['Never comes back up'] },
    { name: 'Three lists, one card', in: { text: '[[[7]]]' }, breaks: 'Multiplying the sum of an inner list once more on the way out. 7 would count 1 · 2 · 3 times.', catches: ['Multiplies an inner sum again'] },
    { name: 'Nothing but brackets around it', in: { text: '[[],[[],[]],8,[[[]]]]' }, breaks: 'Taking how many lists were opened before the 8 for its depth. It lies in one list only.', catches: ['Never comes back up'] },
    { name: 'The last card of a list', in: { text: '[9,[1,1,20]]' }, breaks: 'Adding a number when a comma comes. Behind 20 stands a bracket, so it would be lost.', catches: ['Adds a number only at a comma'] },
    { name: 'Millions, fifty lists deep', in: { text: `${'['.repeat(50)}${Array(100).fill(1000000).join(',')}${']'.repeat(50)}` }, breaks: 'Adding up in 32 bits. A hundred millions times 50 are 5,000,000,000.', catches: ['Adds up in 32 bits'] },
    { name: 'Five thousand lists inside each other', size: 5000, make: (r, n) => ({ text: `${'[1000000,'.repeat(n - 1)}[-1000000]${']'.repeat(n - 1)}` }), want: ({ text }) => { const n = text.split('[').length - 1; return 1000000 * ((n * (n - 1)) / 2 - n) }, breaks: 'One open call for each open list. In Python that ends at about 1,000, and here are 5,000.', catches: ['a-call-for-each-list: python', 'Adds up in 32 bits'] },
    { name: 'Largest size, one flat list', size: 100000, make: (r, n) => ({ text: build(r, n, 1, 1000000) }), breaks: 'Cutting off the front of the text after each number. The rest would be copied more than ten thousand times.', catches: ['Begins to count at 0'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Anything that goes wrong only after many ups and downs, such as a sum beyond 32 bits.', catches: ['Adds up in 32 bits', 'Multiplies an inner sum again'] },
  ],
  random: (r, n) => ({ text: n ? build(r, n, 300, 1000000) : small(r) }),
  worst: (n) => ({ text: `[${Array.from({ length: Math.max(1, Math.floor((n - 1) / 4)) }, (_, i) => (i % 5 ? '[7]' : '100')).join(',')}]` }),

  approaches: [
    {
      id: 'a-call-for-each-list',
      name: 'One call for each list',
      time: 'O(n)', space: 'O(d)',
      cost: 'Each letter is read once. For every list around the place where you are reading, one call waits, so d is the largest depth.',
      idea: [
        'A list inside a list is the same question with a depth that is larger by one. So write a function that reads one list and gets its depth. When it meets a bracket, it calls itself with `depth + 1`.',
        'All calls share one place in the text. The inner call goes on reading where the outer one stopped, and moves the place behind its own closing bracket. So the outer one continues right there.',
      ],
      right: 'A call multiplies only the numbers that stand directly in its own list, and its depth is the number of lists around them. What an inner list gives back is a finished sum with the right depths in it, so it is added as it is. Each number lies directly in exactly one list, so it is counted once.',
      use: 'The natural way for everything that is packed into itself: folders, formulas, menus. Take care when it can be packed very deep.',
      views: { tree: { type: 'tree', label: 'a list hangs below the one it lies in' }, text: TEXT },
      *steps({ text }) {
        const cells = [], kids = [], notes = {}, open = [], done = []
        // The tree first, so that it stands still while it is walked through.
        const nodeAt = {}
        { const pile = []; for (const m of text.matchAll(/\[|\]|-?\d+/g)) { if (m[0] === ']') { pile.pop(); continue } const v = cells.push(m[0] === '[' ? '[ ]' : m[0]) - 1; nodeAt[m.index] = v; kids.push([]); if (pile.length) kids[pile.at(-1)].push(v); if (m[0] === '[') pile.push(v) } }
        let place = 0
        const draw = (at, say, vars, now, from, to, tone = 'now') => ({ at, say, vars, tree: { cells, kids, notes: { ...notes }, tone: { [tone]: now, pair: open.filter((v) => !now.includes(v)), kept: done.filter((v) => !now.includes(v)) } }, text: { cells: text, tone: { [tone]: from === undefined ? [] : Array.from({ length: to - from }, (_, i) => from + i) } } })
        function* read(depth) {
          const me = nodeAt[place]
          let total = 0
          open.push(me)
          yield draw('open', depth === 1 ? 'The first call reads the outermost list. Its numbers count once.' : `A bracket opens: a new call with the depth ${depth}. It reads this list only, and the others wait.`, { depth, total }, [me], place, place + 1)
          place++
          while (text[place] !== ']') {
            if (text[place] === '[') {
              const inner = yield* read(depth + 1), old = total
              total += inner
              yield draw(['close', 'inner'], `That list is read to its end and gives ${t(inner)}. The call around it, of depth ${depth}, adds this as it is: ${t(old)} becomes ${t(total)}.`, { depth, total }, [me], place - 1, place, 'pair')
            } else if (text[place] === ',') place++
            else {
              const start = place
              while (!',]'.includes(text[place])) place++
              const number = Number(text.slice(start, place))
              total += depth * number
              done.push(nodeAt[start])
              yield draw('number', `${t(number)} stands directly in this list: ${times(number, depth)}. The sum of this call is ${t(total)}.`, { depth, total }, [nodeAt[start]], start, place)
            }
          }
          place++
          open.pop(); done.push(me)
          notes[me] = `gives ${t(total)}`
          return total
        }
        const total = yield* read(1)
        yield draw('close', `The outermost list ends. The first call returns ${t(total)}.`, { total }, [0], text.length - 1, text.length, 'good')
        return total
      },
      code: {
        python: `
def deep_sum(text):
    place = 0

    def read_list(depth):
        nonlocal place
        total = 0                                       #@ open
        place += 1                                      #@ open
        while text[place] != "]":
            if text[place] == "[":
                total += read_list(depth + 1)           #@ inner
            elif text[place] == ",":
                place += 1
            else:
                number = ""                             #@ number
                while text[place] not in ",]":          #@ number
                    number += text[place]               #@ number
                    place += 1                          #@ number
                total += depth * int(number)            #@ number
        place += 1                                      #@ close
        return total                                    #@ close

    return read_list(1)
`,
        js: `
function deepSum(text) {
  let place = 0;

  function readList(depth) {
    let total = 0;                                      //@ open
    place++;                                            //@ open
    while (text[place] !== ']') {
      if (text[place] === '[') {
        total += readList(depth + 1);                   //@ inner
      } else if (text[place] === ',') {
        place++;
      } else {
        let number = '';                                //@ number
        while (text[place] !== ',' && text[place] !== ']') number += text[place++];   //@ number
        total += depth * Number(number);                //@ number
      }
    }
    place++;                                            //@ close
    return total;                                       //@ close
  }

  return readList(1);
}
`,
        java: `
class Solution {
  static int place;

  static long deepSum(String text) {
    place = 0;
    return readList(text, 1);
  }

  static long readList(String text, int depth) {
    long total = 0;                                     //@ open
    place++;                                            //@ open
    while (text.charAt(place) != ']') {
      if (text.charAt(place) == '[') {
        total += readList(text, depth + 1);             //@ inner
      } else if (text.charAt(place) == ',') {
        place++;
      } else {
        int start = place;                              //@ number
        while (text.charAt(place) != ',' && text.charAt(place) != ']') place++;   //@ number
        total += (long) depth * Integer.parseInt(text.substring(start, place));   //@ number
      }
    }
    place++;                                            //@ close
    return total;                                       //@ close
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long readList(const string& text, int& place, int depth) {
  long long total = 0;                                  //@ open
  place++;                                              //@ open
  while (text[place] != ']') {
    if (text[place] == '[') {
      total += readList(text, place, depth + 1);        //@ inner
    } else if (text[place] == ',') {
      place++;
    } else {
      int start = place;                                //@ number
      while (text[place] != ',' && text[place] != ']') place++;   //@ number
      total += (long long)depth * stoi(text.substr(start, place - start));   //@ number
    }
  }
  place++;                                              //@ close
  return total;                                         //@ close
}

long long deepSum(const string& text) {
  int place = 0;
  return readList(text, place, 1);
}
`,
      },
    },
    {
      id: 'count-open-lists',
      name: 'Walk along and count the open lists',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk through the letters and four numbers to remember, however deep the lists lie in each other.',
      idea: [
        'What does a waiting call remember that we need? Only its depth, and that is the number of lists that are open. An opening bracket makes it one more, a closing one makes it one less.',
        'So read the text like a walk over hills. Put a number together digit by digit. When a comma or a bracket ends it, multiply it by the height you are at.',
      ],
      right: 'A list is open from its opening to its closing bracket. So at any letter, opened minus closed brackets is exactly the number of lists around it, and that is what a number there counts. Nothing that is read later can change it, so the number can be added at once and forgotten.',
      use: 'When only the depth matters. If a list needs more than that from the one around it, take calls or a stack of your own.',
      views: { text: TEXT, depth: DEPTH },
      *steps({ text }) {
        const heights = depthsOf(text)
        let total = 0, depth = 0, start = null
        const draw = (at, say, vars, now, end, tone = {}) => ({ at, say, vars, text: { cells: text, tone: { now, ...tone } }, depth: { cells: heights.map((h, i) => (i <= end ? h : '')), tone: { now, ...tone } } })
        yield draw('begin', 'No list is open yet: depth 0. The sum is 0 as well.', { depth, total }, [], -1)
        for (let i = 0; i < text.length; i++) {
          const letter = text[i]
          if (letter === '[') { depth++; yield draw('open', depth === 1 ? 'The outermost list opens: one step up, depth 1.' : `A list opens inside: one step up, depth ${depth}.`, { depth, total }, [i], i) }
          else if (/[-\d]/.test(letter)) start ??= i
          else {
            const closes = letter === ']', here = depth
            if (start !== null) {
              const number = Number(text.slice(start, i)), cells = Array.from({ length: i - start }, (_, k) => start + k)
              total += number * here
              if (closes) depth--
              yield draw([...(number < 0 ? ['minus'] : []), 'digit', 'add', ...(closes ? ['close'] : [])], `${closes ? 'The bracket' : 'The comma'} ends the ${t(number)}. ${here === 1 ? 'One list is' : `${here} lists are`} open here: ${times(number, here)}, and the sum is ${t(total)}.${closes ? ` Then one step down to ${depth}.` : ''}`, { depth, total }, cells, i)
              start = null
            } else if (closes) { depth--; yield draw(['add', 'close'], `A list closes and no number stands right before the bracket. One step down, depth ${depth}.`, { depth, total }, [i], i) }
          }
        }
        const numbers = [...text].flatMap((c, i) => (/[-\d]/.test(c) ? [i] : []))
        yield draw('end', `All lists are closed. Every number was counted at its height, and the sum is ${t(total)}.`, { total }, [], text.length, { good: numbers })
        return total
      },
      code: {
        python: `
def deep_sum(text):
    total = depth = 0                    #@ begin
    number, sign = 0, 1                  #@ begin
    for letter in text:
        if letter == "[":
            depth += 1                   #@ open
        elif letter == "-":
            sign = -1                    #@ minus
        elif letter.isdigit():
            number = 10 * number + int(letter)   #@ digit
        else:
            total += sign * number * depth       #@ add
            number, sign = 0, 1          #@ add
            if letter == "]":
                depth -= 1               #@ close
    return total                         #@ end
`,
        js: `
function deepSum(text) {
  let total = 0, depth = 0;              //@ begin
  let number = 0, sign = 1;              //@ begin
  for (const letter of text) {
    if (letter === '[') {
      depth++;                           //@ open
    } else if (letter === '-') {
      sign = -1;                         //@ minus
    } else if (letter >= '0' && letter <= '9') {
      number = 10 * number + Number(letter);   //@ digit
    } else {
      total += sign * number * depth;    //@ add
      number = 0; sign = 1;              //@ add
      if (letter === ']') depth--;       //@ close
    }
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static long deepSum(String text) {
    long total = 0;                      //@ begin
    int depth = 0, number = 0, sign = 1; //@ begin
    for (char letter : text.toCharArray()) {
      if (letter == '[') {
        depth++;                         //@ open
      } else if (letter == '-') {
        sign = -1;                       //@ minus
      } else if (letter >= '0' && letter <= '9') {
        number = 10 * number + (letter - '0');   //@ digit
      } else {
        total += (long) sign * number * depth;   //@ add
        number = 0; sign = 1;            //@ add
        if (letter == ']') depth--;      //@ close
      }
    }
    return total;                        //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long deepSum(const string& text) {
  long long total = 0;                   //@ begin
  int depth = 0, number = 0, sign = 1;   //@ begin
  for (char letter : text) {
    if (letter == '[') {
      depth++;                           //@ open
    } else if (letter == '-') {
      sign = -1;                         //@ minus
    } else if (letter >= '0' && letter <= '9') {
      number = 10 * number + (letter - '0');   //@ digit
    } else {
      total += (long long)sign * number * depth;   //@ add
      number = 0; sign = 1;              //@ add
      if (letter == ']') depth--;        //@ close
    }
  }
  return total;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins to count at 0',
      js: `
function deepSum(text) {
  const add = (list, depth) => list.reduce((sum, x) => sum + (Array.isArray(x) ? add(x, depth + 1) : x * depth), 0);
  return add(JSON.parse(text), 0);
}
`,
    },
    {
      name: 'Multiplies an inner sum again',
      js: `
function deepSum(text) {
  const add = (list, depth) => depth * list.reduce((sum, x) => sum + (Array.isArray(x) ? add(x, depth + 1) : x), 0);
  return add(JSON.parse(text), 1);
}
`,
    },
    {
      name: 'Never comes back up',
      js: `
function deepSum(text) {
  let total = 0, depth = 0;
  for (const part of text.match(/\\[|-?\\d+/g)) {
    if (part === '[') depth++;
    else total += Number(part) * depth;
  }
  return total;
}
`,
    },
    {
      name: 'Takes every digit as a number',
      js: `
function deepSum(text) {
  let total = 0, depth = 0, sign = 1;
  for (const letter of text) {
    if (letter === '[') depth++;
    else if (letter === ']') { depth--; sign = 1; }
    else if (letter === ',') sign = 1;
    else if (letter === '-') sign = -1;
    else total += sign * Number(letter) * depth;
  }
  return total;
}
`,
    },
    {
      name: 'Overlooks the minus',
      js: `
function deepSum(text) {
  let total = 0, depth = 0;
  for (const part of text.match(/\\[|\\]|\\d+/g)) {
    if (part === '[') depth++;
    else if (part === ']') depth--;
    else total += Number(part) * depth;
  }
  return total;
}
`,
    },
    {
      name: 'Adds a number only at a comma',
      js: `
function deepSum(text) {
  let total = 0, depth = 0, number = 0, sign = 1;
  for (const letter of text) {
    if (letter === '[') depth++;
    else if (letter === ']') { depth--; number = 0; sign = 1; }
    else if (letter === '-') sign = -1;
    else if (letter === ',') { total += sign * number * depth; number = 0; sign = 1; }
    else number = 10 * number + Number(letter);
  }
  return total;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function deepSum(text) {
  let total = 0, depth = 0;
  for (const part of text.match(/\\[|\\]|-?\\d+/g)) {
    if (part === '[') depth++;
    else if (part === ']') depth--;
    else total = (total + Number(part) * depth) | 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving the outermost list the depth 0', text: 'Its numbers would disappear from the sum, and all others would count once too little. Start at 0 before the first bracket, and let that bracket make it 1.', wrong: 'Begins to count at 0', shows: { text: '[10,[3]]' } },
    { title: 'Multiplying on the way out as well', text: 'What an inner list gives back is a finished sum. If the outer call multiplies it again, a card in three lists counts six times. With two lists the mistake cannot be seen, because the outer factor is 1.', wrong: 'Multiplies an inner sum again', shows: { text: '[1,[[2]]]' } },
    { title: 'Only looking at opening brackets', text: 'The depth has to go down again when a list ends. Otherwise everything behind it counts as if it were still inside.', wrong: 'Never comes back up', shows: { text: '[[4],6]' } },
    { title: 'Waiting for a comma', text: 'The last number of a list has no comma behind it but a bracket. Both of them end a number.', wrong: 'Adds a number only at a comma', shows: { text: '[8]' } },
  ],
  questions: [
    { q: 'May I use the JSON reader of my language?', a: 'Yes, the text is valid JSON, so one line turns it into real lists. Then a short function that calls itself is enough. Be careful with very deep lists, where the reader or your function may run out of calls.' },
    { q: 'How do I avoid the limit for calls in Python?', a: 'Keep what a call would remember yourself. Here that is only the depth, one number. If more is needed, put it on a list when a bracket opens and take it off when it closes.' },
    { q: 'What if the outermost numbers should count the most?', a: 'Then you need the largest depth first. Walk once to find it, and a second time with `largest - depth + 1` as the factor.' },
    { q: 'Why does a bracket end a number too?', a: 'Because nothing else stands between the last number of a list and its end. In the second way a bracket without a number before it adds 0, so it needs no case of its own.' },
  ],
  related: ['walk-through-lists-in-lists', 'all-valid-rows-of-brackets', 'depth-of-a-binary-tree'],
}
