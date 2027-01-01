const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const joints = (n) => `${n} ${n === 1 ? 'joint' : 'joints'}`
const shapes = (n) => `${n} ${n === 1 ? 'shape' : 'shapes'}`
const row = (n) => '()'.repeat(n)
// WAYS[s]: shapes with s joints. FIRST[s]: number of the first of them, 0 is the empty hook.
const WAYS = [1], FIRST = [0, 1]
for (let s = 1; s <= 30; s++) { WAYS[s] = range(0, s).reduce((sum, i) => sum + WAYS[i] * WAYS[s - 1 - i], 0); FIRST[s + 1] = FIRST[s] + WAYS[s] }
const sizeOf = (number) => { let s = 0; while (FIRST[s + 1] <= number) s++; return s }
// What hangs on the left and on the right hook of the top joint.
function cut(code) {
  let depth = 0
  for (let i = 0; ; i++) { depth += code[i] === '(' ? 1 : -1; if (!depth) return [code.slice(1, i), code.slice(i + 1)] }
}
function numberOf(code) {
  if (!code) return 0
  const [left, right] = cut(code), a = left.length / 2, b = right.length / 2
  return FIRST[a + b + 1] + range(0, a).reduce((sum, i) => sum + WAYS[i] * WAYS[a + b - i], 0) + (numberOf(left) - FIRST[a]) * WAYS[b] + numberOf(right) - FIRST[b]
}
// A code as a tree, level by level. spot[j] is the place of joint j, counted from 0 in the order of the opening brackets.
function hang(code) {
  const cells = [], spot = [], line = [[code, 0]]
  for (const [part, j] of line) {
    if (!part) { cells.push(null); continue }
    const [left, right] = cut(part)
    spot[j] = cells.length
    cells.push(part.length / 2)
    line.push([left, j + 1], [right, j + 1 + left.length / 2])
  }
  while (cells.at(-1) === null) cells.pop()
  return { cells, spot }
}
// The picture of a code: tones names joints, the same ones are coloured in the tree and in the code.
function picture(code, tones = {}) {
  const { cells, spot } = hang(code), tree = {}, text = {}, open = []
  const pair = []
  ;[...code].forEach((c, i) => { if (c === '(') { open.push(pair.length); pair.push([i]) } else pair[open.pop()].push(i) })
  for (const [tone, list] of Object.entries(tones)) { tree[tone] = list.map((j) => spot[j]); text[tone] = list.flatMap((j) => pair[j]) }
  return { shape: { cells, tone: tree }, code: { cells: [...code], tone: text } }
}
const SHAPE = { type: 'tree', label: 'in each joint: how many its part has' }
const CODE = { type: 'row', label: 'code', index: false }
const LAST = 5175497420902740

export default {
  rank: 12018,
  title: 'The k-th tree of all shapes',
  known: ['Catalan numbers'],
  also: ['unranking binary trees', 'k-th binary tree', 'binary tree from its number', 'ranking of binary trees', 'n-th shape of a tree'],
  level: 'hard',
  sections: ['number-theory'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['combinations', 'recursion', 'counting', 'tree'],
  topics: ['trees'],
  about: 'A catalogue numbers every binary tree, the small ones first. Write down the shape of a given number without listing the others.',

  task: [
    'A workshop builds chandeliers from a single kind of part: a brass joint with a hook on the left and a hook on the right. On each hook hangs another joint or nothing. The catalogue has every possible shape once, numbered from 1.',
    'Shapes with fewer joints come first. Of two with equally many joints, compare what hangs on the left hook of the top joint: the part with the smaller catalogue number comes first, and an empty hook counts as 0. If the left parts are the same, the right parts decide in the same way.',
    'Each shape has a code. An empty hook is written as nothing at all. A joint is written as `(`, then its left part, then `)`, then its right part.',
    'Return the code of the shape with the given `number`.',
  ],
  call: {
    name: 'catalogueCode',
    takes: { number: { type: 'long', label: 'Number in the catalogue', min: 1, max: LAST, most: 64 } },
    gives: 'string',
  },
  examples: [
    { in: { number: 17 }, out: '((()))()', why: 'Shapes with four joints begin at number 9. Numbers 9 to 13 have nothing on the left hook, 14 and 15 one joint, 16 and 17 two. In 16 these two are ()(), in 17 they are (()).' },
    { in: { number: 43 }, out: '(()())(())', why: 'Five joints, two on each side. Number 42 has ()() on both hooks. In number 43 the left part is still the same, and the right one has moved on to (()).' },
    { in: { number: 5 }, out: '()(())', why: 'Number 4 is ()()(), three joints that all hang to the right. In number 5 the third one hangs on the left hook of the second.' },
  ],
  limits: [
    { is: 'The number lies between 1 and 5,175,497,420,902,740', so: 'The largest one is the last shape with 30 joints. At ten million shapes a second, reading up to it would take 16 years.' },
    { is: 'A number can have 16 digits', so: 'In Java and C++ it needs 64 bits. In JavaScript it is still exact, but not once `| 0` has touched it.', met: ({ number }) => number >= 1e15 },
  ],
  hints: [
    'How many shapes have one joint, how many two, three and four? That tells how many joints number 17 has.',
    'Of the shapes with four joints, how many have an empty left hook? How many have one joint on it? Whole groups can be skipped without writing one of them down.',
    'In a group, every left part is combined with every right part. If there are 5 right parts, the same left part stays for 5 numbers in a row. What do quotient and remainder tell you then?',
  ],
  asks: {
    views: { shape: SHAPE, code: CODE },
    *steps() {
      const show = (say, number, tones) => ({ say, ...picture({ 9: '()()()()', 14: '(())()()', 15: '(())(())', 17: '((()))()', 18: '(()()())' }[number], tones) })
      yield show('Number 9 is the first shape with four joints. Everything hangs to the right.', 9, {})
      yield show('Number 14 has one joint on the left hook of the top one. In the code it stands inside the first pair of brackets.', 14, { pair: [1] })
      yield show('Number 15 has the same on the left, so the right side decides. There (()) comes after ()().', 15, { pair: [1], now: [2, 3] })
      yield show('Number 18 has three joints on the left. That is already too far.', 18, { bad: [1, 2, 3] })
      yield show('Number 17 comes just before it: two on the left, one on the right. Its code is ((()))().', 17, { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'The smallest number', in: { number: 1 }, breaks: 'Going on although both hooks are empty. Number 1 is a single joint, and number 0 is written as nothing.' },
    { name: 'Two joints, the second way', in: { number: 3 }, breaks: 'The second shape with two joints hangs on the left. Whoever lets the right part decide first turns the two around.', catches: ['Lets the right part count more'] },
    { name: 'Three joints, the third way', in: { number: 6 }, breaks: 'Two shapes of its size come before it, and the first group has just two. With `>` in place of `>=` that group is never left.', catches: ['Stays in a group that is used up'] },
    { name: 'The first one with four joints', in: { number: 9 }, breaks: 'Nothing of its size comes before it, so quotient and remainder are 0. If the first number of each size is not added, both hooks stay empty.', catches: ['Takes the place in a group for a number'] },
    { name: 'The last one with four joints', in: { number: 22 }, breaks: 'The last of 5 left parts, with an empty right hook. Dividing by 5 instead of 1 sends the place to the wrong side.', catches: ['Divides by the shapes of the left part'] },
    { name: 'Three below the left hook', in: { number: 18 }, breaks: 'Three joints on the left come last, even if they all hang to the right there. Read as a word, this code would stand before ((()))().', catches: ['Sorts the codes like words'] },
    { name: 'One on the left, three on the right', in: { number: 39 }, breaks: 'One joint on the left has a single shape, three on the right have 5. The place belongs to the right part alone.', catches: ['Divides by the shapes of the left part', 'Takes the place in a group for a number'] },
    { name: 'Three on the left, two on the right', in: { number: 136 }, breaks: 'Five left parts with two right ones each, so every left part comes twice in a row. This is the third left part with the second right one.', catches: ['Divides by the shapes of the left part', 'Lets the right part count more'] },
    { name: 'More than 32 bits can hold', size: 8987427467, make: (r, n) => ({ number: n }), want: () => row(21), breaks: 'Almost nine billion, the first shape with 21 joints. A 32-bit number can\'t hold it, and turning shape into shape needs nine billion turns.', catches: ['from-one-to-the-next'] },
    { name: 'All thirty to the right', size: 1360510918810437, make: (r, n) => ({ number: n }), want: () => row(30), breaks: 'The first shape of the largest size. The place is 0 all the way down, and each right hook gets the first number of its size.', catches: ['from-one-to-the-next', 'Takes the place in a group for a number'] },
    { name: 'Left and right in turn', size: 4381994045194489, make: (r, n) => ({ number: n }), breaks: 'The chain swings from side to side, so the quotient is large, then the remainder. Cut down to 32 bits, the very first quotient is wrong.', catches: ['from-one-to-the-next', 'Cuts the decimals off with | 0'] },
    { name: 'Evenly spread', size: 3280968310515808, make: (r, n) => ({ number: n }), breaks: 'Fifteen joints on one side, fourteen on the other, and so on down. Millions of left parts meet millions of right ones, and only the right divisor parts them.', catches: ['from-one-to-the-next', 'Divides by the shapes of the left part'] },
    { name: 'Large number, by chance', size: LAST, make: 'random', breaks: 'A number in the upper half of the catalogue. Counting up to it one by one would take years.', catches: ['from-one-to-the-next', 'Sorts the codes like words'] },
    { name: 'The last one with thirty joints', size: LAST, make: (r, n) => ({ number: n }), want: () => '('.repeat(30) + ')'.repeat(30), breaks: '29 joints on the left, below them 28, down to none. The first quotient has 16 digits and doesn\'t survive being cut to 32 bits.', catches: ['from-one-to-the-next', 'Cuts the decimals off with | 0', 'Stays in a group that is used up'] },
  ],
  random: (r, n) => ({ number: n ? r.int(Math.ceil(n / 2), n) : r.int(1, 64) }),
  worst: (n) => ({ number: n }),

  approaches: [
    {
      id: 'from-one-to-the-next',
      name: 'Turn each shape into the next one',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Number n takes n turns. A turn mostly changes only a small part on the far right, but there are 5 quadrillion of them for the largest number.',
      idea: [
        'Begin with nothing and go from each shape to the one after it, as many times as the number says. What comes after a shape? Change as little as possible, and that as far to the right as possible.',
        'If the right part has a next shape with equally many joints, take it. If not, the left part moves on and the right one begins again with all joints to the right. If the left part is at its end too, one joint moves over from the right hook to the left. If none is left on the right, the next shape has one joint more.',
      ],
      right: 'The order asks for the left part first and for the right part only when the left ones are equal. So as long as the right part can grow, every shape with a later left part comes after that. When it can\'t, the nearest later left part is its own next shape, or the first one with one joint more, and with it the smallest right part. Nothing fits in between, so no number is skipped.',
      use: 'When you want to see the whole catalogue up to some number, or as a check for a faster way on small numbers.',
      views: { shape: SHAPE, code: CODE },
      *steps({ number }) {
        const after = (code) => {
          if (!code) return ''
          const [left, right] = cut(code), on = after(right)
          if (on) return `(${left})${on}`
          const over = after(left)
          if (over) return `(${over})${row(right.length / 2)}`
          return right ? `(${row(left.length / 2 + 1)})${row(right.length / 2 - 1)}` : ''
        }
        let code = ''
        yield { at: 'begin', say: 'Begin before the first shape, with nothing at all.', vars: { count: 0, number }, shape: { cells: [] }, code: { cells: [] } }
        for (let count = 1; count <= number; count++) {
          const old = code, next = after(old)
          code = next || row(old.length / 2 + 1)
          const [left, right] = cut(code), a = left.length / 2, size = code.length / 2
          const onLeft = range(1, a + 1), onRight = range(a + 1, size)
          if (!next) {
            yield { at: 'grow', say: old ? `${old} has no next shape of its size. Go on with ${joints(size)}, all of them to the right.` : 'The first shape is a single joint.', vars: { count }, ...picture(code, { now: range(0, size) }) }
            continue
          }
          const [was, beside] = cut(old)
          if (was === left) yield { at: 'right', say: `The right part moves on from ${beside} to ${right}. ${left ? `On the left ${left} stays.` : 'The left hook stays empty.'}`, vars: { count }, ...picture(code, { now: onRight }) }
          else if (was.length === left.length) yield { at: 'left', say: `The left part moves on from ${was} to ${left}. ${right ? `On the right it begins again with ${right}.` : 'The right hook is empty anyway.'}`, vars: { count }, ...picture(code, { now: onLeft, pair: onRight }) }
          else yield { at: 'move', say: `${was ? `Neither ${was} nor ${beside} has a next shape` : `${beside} on the right has no next shape, and the left hook is empty`}. One joint moves over: ${a} on the left, ${size - 1 - a} on the right.`, vars: { count }, ...picture(code, { now: onLeft, pair: onRight }) }
        }
        yield { at: 'end', say: `That was turn ${number}, so this is the shape. Its code is ${code}.`, ...picture(code, { good: range(0, code.length / 2) }) }
        return code
      },
      code: {
        python: `
def catalogue_code(number):
    def halves(code):
        depth = 1
        end = 0
        while depth:
            end += 1
            depth += 1 if code[end] == '(' else -1
        return code[1:end], code[end + 1:]

    def after(code):
        if not code:
            return ''
        left, right = halves(code)
        more = after(right)
        if more:
            return '(' + left + ')' + more                          #@ right
        more = after(left)
        if more:
            return '(' + more + ')' + '()' * (len(right) // 2)      #@ left
        if not right:
            return ''
        a, b = len(left) // 2, len(right) // 2
        return '(' + '()' * (a + 1) + ')' + '()' * (b - 1)          #@ move

    code = ''                                                       #@ begin
    for count in range(1, number + 1):
        joints = len(code) // 2
        code = after(code)
        if not code:
            code = '()' * (joints + 1)                              #@ grow
    return code                                                     #@ end
`,
        js: `
function catalogueCode(number) {
  const halves = (code) => {
    let depth = 1, end = 0;
    while (depth) depth += code[++end] === '(' ? 1 : -1;
    return [code.slice(1, end), code.slice(end + 1)];
  };
  const after = (code) => {
    if (!code) return '';
    const [left, right] = halves(code);
    let more = after(right);
    if (more) return '(' + left + ')' + more;                       //@ right
    more = after(left);
    if (more) return '(' + more + ')' + '()'.repeat(right.length / 2);   //@ left
    if (!right) return '';
    const a = left.length / 2, b = right.length / 2;
    return '(' + '()'.repeat(a + 1) + ')' + '()'.repeat(b - 1);     //@ move
  };
  let code = '';                                                    //@ begin
  for (let count = 1; count <= number; count++) {
    const joints = code.length / 2;
    code = after(code);
    if (!code) code = '()'.repeat(joints + 1);                      //@ grow
  }
  return code;                                                      //@ end
}
`,
        java: `
class Solution {
  static String[] halves(String code) {
    int depth = 1, end = 0;
    while (depth > 0) depth += code.charAt(++end) == '(' ? 1 : -1;
    return new String[] {code.substring(1, end), code.substring(end + 1)};
  }

  static String after(String code) {
    if (code.isEmpty()) return "";
    String[] half = halves(code);
    String left = half[0], right = half[1];
    String more = after(right);
    if (!more.isEmpty()) return "(" + left + ")" + more;            //@ right
    more = after(left);
    if (!more.isEmpty()) return "(" + more + ")" + "()".repeat(right.length() / 2);   //@ left
    if (right.isEmpty()) return "";
    int a = left.length() / 2, b = right.length() / 2;
    return "(" + "()".repeat(a + 1) + ")" + "()".repeat(b - 1);     //@ move
  }

  static String catalogueCode(long number) {
    String code = "";                                               //@ begin
    for (long count = 1; count <= number; count++) {
      int joints = code.length() / 2;
      code = after(code);
      if (code.isEmpty()) code = "()".repeat(joints + 1);           //@ grow
    }
    return code;                                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
using namespace std;

string row(int joints) {
  string out;
  while (joints-- > 0) out += "()";
  return out;
}

pair<string, string> halves(const string& code) {
  int depth = 1, end = 0;
  while (depth) depth += code[++end] == '(' ? 1 : -1;
  return {code.substr(1, end - 1), code.substr(end + 1)};
}

string after(const string& code) {
  if (code.empty()) return "";
  auto [left, right] = halves(code);
  string more = after(right);
  if (!more.empty()) return "(" + left + ")" + more;                //@ right
  more = after(left);
  if (!more.empty()) return "(" + more + ")" + row(right.size() / 2);   //@ left
  if (right.empty()) return "";
  int a = left.size() / 2, b = right.size() / 2;
  return "(" + row(a + 1) + ")" + row(b - 1);                       //@ move
}

string catalogueCode(long long number) {
  string code;                                                      //@ begin
  for (long long count = 1; count <= number; count++) {
    int joints = code.size() / 2;
    code = after(code);
    if (code.empty()) code = row(joints + 1);                       //@ grow
  }
  return code;                                                      //@ end
}
`,
      },
    },
    {
      id: 'number-of-a-shape',
      name: 'Hang joints over while the number allows it',
      time: 'O((log n)^4)', space: 'O(log n)',
      cost: 'The shape of number n has about half as many joints as n has binary digits, at most 30. Up to 450 attempts are made, and working out the number of each takes up to a thousand steps.',
      idea: [
        'The other direction is easier to think through: which number has a given shape? Count what stands before it. These are all smaller shapes, then those with fewer joints on the left, then those with an earlier left part, then those with an earlier right part.',
        'With that, feel your way to the shape you want. Begin with all joints to the right, the first shape of its size. At each joint, from the top on, hang one joint after the other from the right hook over to the left one, as long as the number doesn\'t become larger than the wanted one.',
      ],
      right: 'While a joint is being settled, everything below it still has its first shape. So the number you measure is the smallest one with this many joints on the left. If it is not too large, the wanted shape has at least that many there. If it is too large, it has fewer. Each joint therefore ends with exactly the count that the wanted shape has, and once all counts are right, so is the shape.',
      use: 'When you need the way from a shape to its number anyway, or don\'t trust your divisions.',
      views: { shape: SHAPE, code: CODE },
      *steps({ number }) {
        const size = sizeOf(number)
        let code = row(size)
        yield { at: 'count', say: `Shapes with ${joints(size)} have the numbers ${FIRST[size]} to ${FIRST[size + 1] - 1}. Number ${number} is one of them.`, vars: { number, size }, shape: { cells: [] }, code: { cells: [] } }
        yield { at: 'row', say: `Begin with number ${FIRST[size]}, where ${size === 1 ? 'there is a single joint' : `all ${size} joints hang to the right`}.`, ...picture(code, { now: range(0, size) }) }
        for (let i = 0, j = 0; i < code.length; i++) {
          if (code[i] === ')') continue
          const top = j++
          for (;;) {
            let end = i, depth = 1
            while (depth) depth += code[++end] === '(' ? 1 : -1
            if (code[end + 1] !== '(') break
            const tried = `${code.slice(0, end)}())${code.slice(end + 3)}`, own = numberOf(tried), over = top + (end - i + 1) / 2, far = own > number
            const where = top ? 'the marked joint' : 'the top joint', more = end > i + 1, fits = own === number ? `exactly number ${own}` : `number ${own}, not more than ${number}`
            yield { at: far ? 'far' : 'keep', say: far ? `One more on the left of ${where} gives number ${own}, too far. Leave it on the right.` : more ? `Hang another one over. That is ${fits}, so it stays there too.` : `Hang one joint over to the left of ${where}. That is ${fits}, so it stays.`, ...picture(tried, { now: [top], [far ? 'bad' : 'pair']: [over] }) }
            if (far) break
            code = tried
          }
        }
        yield { at: 'end', say: `Every joint is settled, and this is number ${number}. Its code is ${code}.`, ...picture(code, { good: range(0, size) }) }
        return code
      },
      code: {
        python: `
def catalogue_code(number):
    ways, first, size = [1], [0, 1], 0
    while first[size + 1] <= number:
        size += 1
        ways.append(sum(ways[i] * ways[size - 1 - i] for i in range(size)))
        first.append(first[size] + ways[size])                      #@ count

    def closing(code, i):
        depth = 1
        while depth:
            i += 1
            depth += 1 if code[i] == '(' else -1
        return i

    def number_of(code):
        if not code:
            return 0
        end = closing(code, 0)
        left, right = code[1:end], code[end + 1:]
        a, b = len(left) // 2, len(right) // 2
        before = sum(ways[i] * ways[a + b - i] for i in range(a))
        before += (number_of(left) - first[a]) * ways[b] + number_of(right) - first[b]
        return first[a + b + 1] + before

    code = '()' * size                                              #@ row
    for i in range(len(code)):
        while code[i] == '(':
            end = closing(code, i)
            if code[end + 1:end + 2] != '(':
                break
            tried = code[:end] + '())' + code[end + 3:]
            if number_of(tried) > number:
                break                                               #@ far
            code = tried                                            #@ keep
    return code                                                     #@ end
`,
        js: `
function catalogueCode(number) {
  const ways = [1], first = [0, 1];
  let size = 0;
  while (first[size + 1] <= number) {
    size++;
    ways[size] = 0;
    for (let i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
    first[size + 1] = first[size] + ways[size];                     //@ count
  }
  const closing = (code, i) => {
    for (let depth = 1; depth; ) depth += code[++i] === '(' ? 1 : -1;
    return i;
  };
  const numberOf = (code) => {
    if (!code) return 0;
    const end = closing(code, 0), left = code.slice(1, end), right = code.slice(end + 1);
    const a = left.length / 2, b = right.length / 2;
    let before = (numberOf(left) - first[a]) * ways[b] + numberOf(right) - first[b];
    for (let i = 0; i < a; i++) before += ways[i] * ways[a + b - i];
    return first[a + b + 1] + before;
  };
  let code = '()'.repeat(size);                                     //@ row
  for (let i = 0; i < code.length; i++) {
    while (code[i] === '(') {
      const end = closing(code, i);
      if (code[end + 1] !== '(') break;
      const tried = code.slice(0, end) + '())' + code.slice(end + 3);
      if (numberOf(tried) > number) break;                          //@ far
      code = tried;                                                 //@ keep
    }
  }
  return code;                                                      //@ end
}
`,
        java: `
class Solution {
  static long[] ways, first;

  static int closing(String code, int i) {
    for (int depth = 1; depth > 0; ) depth += code.charAt(++i) == '(' ? 1 : -1;
    return i;
  }

  static long numberOf(String code) {
    if (code.isEmpty()) return 0;
    int end = closing(code, 0);
    String left = code.substring(1, end), right = code.substring(end + 1);
    int a = left.length() / 2, b = right.length() / 2;
    long before = (numberOf(left) - first[a]) * ways[b] + numberOf(right) - first[b];
    for (int i = 0; i < a; i++) before += ways[i] * ways[a + b - i];
    return first[a + b + 1] + before;
  }

  static String catalogueCode(long number) {
    ways = new long[32];
    first = new long[33];
    ways[0] = first[1] = 1;
    int size = 0;
    while (first[size + 1] <= number) {
      size++;
      for (int i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
      first[size + 1] = first[size] + ways[size];                   //@ count
    }
    String code = "()".repeat(size);                                //@ row
    for (int i = 0; i < 2 * size; i++) {
      while (code.charAt(i) == '(') {
        int end = closing(code, i);
        if (end + 1 == 2 * size || code.charAt(end + 1) == ')') break;
        String tried = code.substring(0, end) + "())" + code.substring(end + 3);
        if (numberOf(tried) > number) break;                        //@ far
        code = tried;                                               //@ keep
      }
    }
    return code;                                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<long long> ways, first_;

int closing(const string& code, int i) {
  for (int depth = 1; depth; ) depth += code[++i] == '(' ? 1 : -1;
  return i;
}

long long numberOf(const string& code) {
  if (code.empty()) return 0;
  int end = closing(code, 0);
  string left = code.substr(1, end - 1), right = code.substr(end + 1);
  int a = left.size() / 2, b = right.size() / 2;
  long long before = (numberOf(left) - first_[a]) * ways[b] + numberOf(right) - first_[b];
  for (int i = 0; i < a; i++) before += ways[i] * ways[a + b - i];
  return first_[a + b + 1] + before;
}

string catalogueCode(long long number) {
  ways = {1};
  first_ = {0, 1};
  int size = 0;
  while (first_[size + 1] <= number) {
    size++;
    ways.push_back(0);
    for (int i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
    first_.push_back(first_[size] + ways[size]);                    //@ count
  }
  string code;
  for (int i = 0; i < size; i++) code += "()";                      //@ row
  for (int i = 0; i < 2 * size; i++) {
    while (code[i] == '(') {
      int end = closing(code, i);
      if (end + 1 == 2 * size || code[end + 1] == ')') break;
      string tried = code.substr(0, end) + "())" + code.substr(end + 3);
      if (numberOf(tried) > number) break;                          //@ far
      code = tried;                                                 //@ keep
    }
  }
  return code;                                                      //@ end
}
`,
      },
    },
    {
      id: 'split-the-number',
      name: 'Split the number into one for each hook',
      time: 'O(log² n)', space: 'O(log n)',
      cost: 'The shape of number n has about half as many joints as n has binary digits, at most 30. For each joint at most 30 sizes and 30 groups are passed, together less than 2,000 steps.',
      idea: [
        'What hangs on a hook is a shape from the same catalogue. So a number splits into two smaller numbers, one for the left hook and one for the right, and each of them is taken apart in the same way until only 0 is left.',
        'First the size: 1, 2, 5, 14, … shapes have one, two, three, four joints. Then the group: with a joints on the left and b on the right there are ways[a] · ways[b] shapes, so pass whole groups until the number lies inside one. There every left part stays for ways[b] numbers. The quotient picks the left part, the remainder the right one.',
      ],
      right: 'In the order, equal counts on the left stand together, and inside such a group equal left parts do, each once with every right part. So the group is a table: one line for each left part, one column for each right part, read line by line. A place in it, counted from 0, has exactly one line and one column, and division by the length of a line finds both. Both parts have fewer joints than before, so this comes to an end.',
      use: 'For every kind of thing that is put together from smaller ones and listed in a fixed order: count the groups, pass them, and split the rest by division.',
      views: {
        counts: { type: 'grid', look: 'table', label: 'by number of joints' },
        shape: { type: 'tree', label: 'in each joint: the number of its part' },
        code: { type: 'row', label: 'code, a number stands for a part', index: false },
      },
      *steps({ number }) {
        const size = sizeOf(number), top = { n: number }, done = []
        const counts = (tone) => ({ rows: [WAYS.slice(0, size + 1), FIRST.slice(0, size + 1)], top: range(0, size + 1).map(String), left: ['shapes', 'from no.'], tone })
        const write = (t) => (!t.n ? [] : t.left ? [['(', t], ...write(t.left), [')', t], ...write(t.right)] : [[t.n, t]])
        const draw = (tones) => {
          const cells = [], spot = new Map(), line = [top], text = write(top)
          for (const t of line) { if (!t || !t.n) { cells.push(null); continue } spot.set(t, cells.length); cells.push(t.n); line.push(t.left, t.right) }
          while (cells.at(-1) === null) cells.pop()
          const of = (f) => Object.fromEntries(Object.entries(tones).map(([tone, list]) => [tone, list.filter((t) => t.n).flatMap(f)]))
          return { shape: { cells, tone: of((t) => [spot.get(t)]) }, code: { cells: text.map((x) => x[0]), tone: of((t) => range(0, text.length).filter((i) => text[i][1] === t)) } }
        }
        yield { at: 'count', say: `Shapes with ${joints(size)} begin at number ${FIRST[size]}${size > 1 ? `, those with ${size - 1} at number ${FIRST[size - 1]}` : ''}. An empty hook has number 0.`, vars: { number }, counts: counts({ now: [[0, size], [1, size]] }), shape: { cells: [] }, code: { cells: [] } }
        const go = function* (t) {
          const s = sizeOf(t.n)
          if (s === 1) {
            Object.assign(t, { left: { n: 0 }, right: { n: 0 } })
            yield { at: 'write', say: done.some((d) => d.n === 1) ? 'Another number 1, so another single joint.' : 'Number 1 is a single joint. Both of its hooks get number 0 and stay empty.', vars: { number: 1 }, counts: counts({ kept: [[0, 1], [1, 1]] }), ...draw({ now: [t], kept: done }) }
            done.push(t)
            return
          }
          let place = t.n - FIRST[s], a = 0
          yield { at: 'size', say: `Number ${t.n} has ${s} joints. They begin at number ${FIRST[s]}, so ${place === 0 ? 'no shape of this size comes' : place === 1 ? '1 shape of this size comes' : `${place} shapes of this size come`} before it.`, vars: { number: t.n, place }, counts: counts({ now: [[1, s]] }), ...draw({ now: [t], kept: done }) }
          for (; place >= WAYS[a] * WAYS[s - 1 - a]; a++) {
            const b = s - 1 - a, group = WAYS[a] * WAYS[b]
            place -= group
            yield { at: 'skip', say: `With ${a || 'nothing'} on the left and ${b || 'nothing'} on the right there ${group === 1 ? 'is' : 'are'} ${WAYS[a]} · ${WAYS[b]} = ${shapes(group)}. Pass ${group === 1 ? 'it' : 'them'}: ${place + group} - ${group} = ${place}.`, vars: { place }, counts: counts({ pair: [[0, a], [0, b]] }), ...draw({ now: [t], kept: done }) }
          }
          const b = s - 1 - a, by = WAYS[b], up = Math.floor(place / by)
          t.left = { n: FIRST[a] + up }
          t.right = { n: FIRST[b] + place % by }
          yield { at: 'split', say: `So it has ${a || 'nothing'} on the left and ${b || 'nothing'} on the right. ${place} : ${by} = ${up}, remainder ${place % by}. The left hook gets number ${FIRST[a]} + ${up} = ${t.left.n}, the right one ${FIRST[b]} + ${place % by} = ${t.right.n}.`, vars: { place }, counts: counts({ now: [[1, a], [1, b]], pair: [[0, b]] }), ...draw({ now: [t], pair: [t.left, t.right], kept: done }) }
          done.push(t)
          if (t.left.n) yield* go(t.left)
          if (t.right.n) yield* go(t.right)
        }
        yield* go(top)
        const code = write(top).map((x) => x[0]).join('')
        yield { at: 'end', say: `No number is left to split. The code is ${code}.`, vars: { number }, counts: counts({}), ...draw({ good: done }) }
        return code
      },
      code: {
        python: `
def catalogue_code(number):
    ways, first, size = [1], [0, 1], 0
    while first[size + 1] <= number:
        size += 1
        ways.append(sum(ways[i] * ways[size - 1 - i] for i in range(size)))
        first.append(first[size] + ways[size])                      #@ count

    def write(number):
        if number == 0:
            return ''
        joints = 1
        while first[joints + 1] <= number:
            joints += 1
        place = number - first[joints]                              #@ size
        a, b = 0, joints - 1
        while place >= ways[a] * ways[b]:
            place -= ways[a] * ways[b]                              #@ skip
            a, b = a + 1, b - 1
        left = first[a] + place // ways[b]                          #@ split
        right = first[b] + place % ways[b]                          #@ split
        return '(' + write(left) + ')' + write(right)               #@ write

    return write(number)                                            #@ end
`,
        js: `
function catalogueCode(number) {
  const ways = [1], first = [0, 1];
  let size = 0;
  while (first[size + 1] <= number) {
    size++;
    ways[size] = 0;
    for (let i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
    first[size + 1] = first[size] + ways[size];                     //@ count
  }
  const write = (number) => {
    if (number === 0) return '';
    let joints = 1;
    while (first[joints + 1] <= number) joints++;
    let place = number - first[joints];                             //@ size
    let a = 0, b = joints - 1;
    while (place >= ways[a] * ways[b]) {
      place -= ways[a] * ways[b];                                   //@ skip
      a++;
      b--;
    }
    const left = first[a] + Math.floor(place / ways[b]);            //@ split
    const right = first[b] + place % ways[b];                       //@ split
    return '(' + write(left) + ')' + write(right);                  //@ write
  };
  return write(number);                                             //@ end
}
`,
        java: `
class Solution {
  static long[] ways, first;

  static String write(long number) {
    if (number == 0) return "";
    int joints = 1;
    while (first[joints + 1] <= number) joints++;
    long place = number - first[joints];                            //@ size
    int a = 0, b = joints - 1;
    while (place >= ways[a] * ways[b]) {
      place -= ways[a] * ways[b];                                   //@ skip
      a++;
      b--;
    }
    long left = first[a] + place / ways[b];                         //@ split
    long right = first[b] + place % ways[b];                        //@ split
    return "(" + write(left) + ")" + write(right);                  //@ write
  }

  static String catalogueCode(long number) {
    ways = new long[32];
    first = new long[33];
    ways[0] = first[1] = 1;
    int size = 0;
    while (first[size + 1] <= number) {
      size++;
      for (int i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
      first[size + 1] = first[size] + ways[size];                   //@ count
    }
    return write(number);                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<long long> ways, first_;

string write(long long number) {
  if (number == 0) return "";
  int joints = 1;
  while (first_[joints + 1] <= number) joints++;
  long long place = number - first_[joints];                        //@ size
  int a = 0, b = joints - 1;
  while (place >= ways[a] * ways[b]) {
    place -= ways[a] * ways[b];                                     //@ skip
    a++;
    b--;
  }
  long long left = first_[a] + place / ways[b];                     //@ split
  long long right = first_[b] + place % ways[b];                    //@ split
  return "(" + write(left) + ")" + write(right);                    //@ write
}

string catalogueCode(long long number) {
  ways = {1};
  first_ = {0, 1};
  int size = 0;
  while (first_[size + 1] <= number) {
    size++;
    ways.push_back(0);
    for (int i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
    first_.push_back(first_[size] + ways[size]);                    //@ count
  }
  return write(number);                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    ...[
      ['Divides by the shapes of the left part', { left: 'first[a] + Math.floor(place / ways[a])', right: 'first[b] + place % ways[a]' }],
      ['Stays in a group that is used up', { pass: 'place > ways[a] * ways[b]' }],
      ['Lets the right part count more', { left: 'first[b] + place % ways[b]', right: 'first[a] + Math.floor(place / ways[b])' }],
      ['Takes the place in a group for a number', { left: 'Math.floor(place / ways[b])', right: 'place % ways[b]' }],
      ['Cuts the decimals off with | 0', { left: 'first[a] + ((place / ways[b]) | 0)' }],
    ].map(([name, { pass = 'place >= ways[a] * ways[b]', left = 'first[a] + Math.floor(place / ways[b])', right = 'first[b] + place % ways[b]' }]) => ({
      name,
      js: `
function catalogueCode(number) {
  const ways = [1], first = [0, 1];
  for (let size = 1; first[size] <= number; size++) {
    ways[size] = 0;
    for (let i = 0; i < size; i++) ways[size] += ways[i] * ways[size - 1 - i];
    first[size + 1] = first[size] + ways[size];
  }
  const write = (number) => {
    if (number <= 0) return '';
    let joints = 1;
    while (first[joints + 1] <= number) joints++;
    let place = number - first[joints], a = 0, b = joints - 1;
    while (${pass}) {
      place -= ways[a] * ways[b];
      a++;
      b--;
    }
    return '(' + write(${left}) + ')' + write(${right});
  };
  return write(number);
}
`,
    })),
    {
      name: 'Sorts the codes like words',
      js: `
function catalogueCode(number) {
  // ends[n][d]: ways to finish a code when n signs are missing and d brackets are open
  const ends = [[1]];
  const count = (n, d) => (d < 0 || d > n ? 0 : ends[n][d] || 0);
  let joints = 0, place = number;
  for (;;) {
    while (ends.length <= 2 * joints) {
      const n = ends.length;
      ends.push([]);
      for (let d = 0; d <= n; d++) ends[n].push(count(n - 1, d - 1) + count(n - 1, d + 1));
    }
    if (place < count(2 * joints, 0)) break;
    place -= count(2 * joints, 0);
    joints++;
  }
  let code = '', open = 0;
  for (let n = 2 * joints - 1; n >= 0; n--) {
    const closed = count(n, open - 1);
    if (place < closed) { code += ')'; open--; } else { place -= closed; code += '('; open++; }
  }
  return code;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing by the wrong side', text: 'The left part stays the same while the right one runs through all its shapes. So the length of such a run is the count of **right** parts. In number 17 two joints hang on the left and one on the right: the left part changes with every number, not with every second.', wrong: 'Divides by the shapes of the left part', shows: { number: 17 } },
    { title: 'Leaving a group one number too late', text: 'The place is counted from 0. In a group of 2 shapes the places are 0 and 1, and place 2 is already the first one of the next group. With `>` instead of `>=` the quotient points behind the last left part, and the shape gets a joint too many.', wrong: 'Stays in a group that is used up', shows: { number: 6 } },
    { title: 'Sorting the codes like words', text: 'Up to three joints the catalogue looks like a dictionary in which the closing bracket comes before the opening one. With four it no longer does: ((()))() has two joints on the left and comes before (()()()) with three, although its second sign is the same and its third one is larger.', wrong: 'Sorts the codes like words', shows: { number: 17 } },
    { title: 'Numbers that don\'t fit', text: 'From 20 joints on the numbers need more than 32 bits. In Java and C++ every count and every place has to be a 64-bit number, also in between. In JavaScript `| 0` and `~~` cut a large quotient down to 32 bits, while `Math.floor` keeps it.' },
  ],
  questions: [
    { q: 'How many binary trees with n nodes are there?', a: '1, 2, 5, 14, 42, 132 for one to six nodes. Add up over the size of the left part: shapes on the left times shapes on the right. Each number is nearly four times the one before, so 30 nodes already give 3.8 quadrillion shapes.' },
    { q: 'How do I get from a shape back to its number?', a: 'Count what stands before it: all shapes with fewer nodes, all groups with fewer nodes on the left, and inside the group the place of the left part times the count of right parts, plus the place of the right part. The second way here does exactly that.' },
    { q: 'How do I draw a random binary tree so that every shape is equally likely?', a: 'Take a random number between the first and the last one of the size you want and build that shape. Hanging nodes in at random places is not fair: it makes balanced shapes far more frequent than long thin ones.' },
    { q: 'Why does the catalogue stop at 30 joints?', a: 'JavaScript keeps whole numbers exact up to 9,007,199,254,740,991. With 31 joints the numbers would go up to 19,720,133,460,129,649. Java and C++ could go on to 35 joints with 64 bits, Python as far as you like.' },
  ],
  related: ['how-many-search-trees-from-n-values', 'k-th-arrangement'],
}
