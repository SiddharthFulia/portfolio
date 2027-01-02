const quoted = (text) => `“${text}”`
const chip = (way) => way.join(' ')
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const WORD = { type: 'row', label: 'word' }
const WAYS = { type: 'set', label: 'ways so far' }
// The parts of the word as brackets below it, each in the same colour every time
const cutsAt = (n, first, second) => ({ first: [0, first - 1, 'pair'], second: [first, second - 1, 'now'], third: [second, n - 1, 'kept'] })

export default {
  rank: 18007,
  title: 'All ways to cut a word in three',
  also: ['split a string into three parts', 'three non-empty parts of a string', 'two cut positions'],
  level: 'easy',
  sections: ['strings'],
  parts: { backtracking: 'split-a-string', strings: 'read-and-rewrite' },
  tags: ['backtracking', 'recursion'],
  topics: ['arrays'],
  about: 'A long word goes onto a narrow sign with three lines. List every way to spread its letters, with no line left empty.',

  task: [
    'A sign painter has a narrow board with three lines and one long `word` to put on it. The letters keep their order: the beginning goes on the first line, the middle on the second, the end on the third. No line may stay empty.',
    'Return all ways to cut the word like this, each as a list of its three parts. Begin with the shortest first part. Among ways with the same first part, the one with the shorter second part comes first.',
  ],
  call: {
    name: 'cutInThree',
    takes: { word: { type: 'string', label: 'Word', least: 3, upTo: 60, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string[][]',
  },
  examples: [
    { in: { word: 'tulip' }, out: [['t', 'u', 'lip'], ['t', 'ul', 'ip'], ['t', 'uli', 'p'], ['tu', 'l', 'ip'], ['tu', 'li', 'p'], ['tul', 'i', 'p']], why: 'Three ways begin with “t”, two with “tu”, one with “tul”. With “tuli” on the first line there is only one letter left for two lines.' },
    { in: { word: 'sun' }, out: [['s', 'u', 'n']], why: 'Three letters for three lines: one letter each.' },
    { in: { word: 'noon' }, out: [['n', 'o', 'on'], ['n', 'oo', 'n'], ['no', 'o', 'n']], why: 'That letters repeat makes no difference. The cuts lie at other places, so these are three ways.' },
  ],
  limits: [
    { is: '3 to 60 letters', so: 'Sixty letters have 59 gaps, and two of them can be picked in 1,711 ways. That is a short list.' },
    { is: 'Small letters from a to z', met: ({ word }) => /a/.test(word) && /z/.test(word) },
  ],
  hints: [
    'Three parts mean two cuts. Hold the first cut still for a moment. Where can the second one lie?',
    'No part may be empty. So how far to the left can the second cut go, and how far to the right?',
    'Take the first cut from left to right, and for each place of it the second one. In which order do the ways come out?',
  ],
  asks: {
    views: { word: { type: 'row', label: 'the word', index: false }, board: { type: 'row', label: 'the three lines', index: false } },
    *steps({ word }) {
      const draw = (say, board, tone) => ({ say, word: { cells: word }, board: { cells: board, tone } })
      yield draw('Five letters, and a board with three lines. Each line gets some of the letters, in their order.', ['', '', ''], {})
      yield draw('One way: t, then ul, then ip. Read one after the other, the lines give the word again.', ['t', 'ul', 'ip'], { good: [0, 1, 2] })
      yield draw('With tuli on the first line, p is the only letter left. One line would stay empty, and that is not allowed.', ['tuli', 'p', ''], { bad: [2] })
      yield draw('In the list, all ways with t on the first line come first. Among them, the one with the shortest second line begins.', ['t', 'u', 'lip'], { good: [0, 1, 2] })
      yield draw('The last way has the longest first line: tul, i and p. Return all six ways.', ['tul', 'i', 'p'], { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'The shortest word', in: { word: 'owl' }, breaks: 'Letting a cut lie in front of the first letter or behind the last one. Three letters have one single way.' },
    { name: 'Four letters', in: { word: 'frog' }, breaks: 'Beginning with the second cut behind the second letter every time. Behind “fr” the middle part would be empty.', catches: ['Begins the second cut at the same place each time'] },
    { name: 'Five letters', in: { word: 'bread' }, breaks: 'Moving the first cut in the inner loop. Then “br, e, ad” comes before “b, rea, d”.', catches: ['Lists by the second cut', 'Begins the second cut at the same place each time'] },
    { name: 'Two equal letters in front', in: { word: 'eel' }, breaks: 'Searching the word for the middle part. The first “e” is found, and the rest becomes “el” instead of “l”.', catches: ['Looks for the middle part by its letters'] },
    { name: 'One letter four times', in: { word: 'zzzz' }, breaks: 'Dropping ways that have the same parts in another order. One z, one z and two z can be written in three orders.', catches: ['Drops ways with the same parts', 'Looks for the middle part by its letters'] },
    { name: 'Two letters in turn', in: { word: 'yoyo' }, breaks: 'Comparing ways by their parts: “y, o, yo” and “yo, y, o” have the same three, but they are two ways.', catches: ['Drops ways with the same parts'] },
    { name: 'A part that comes twice', in: { word: 'cancan' }, breaks: 'Taking the first place where the middle part is found. In “ca, n, can” that works, in “can, c, an” it does not.', catches: ['Looks for the middle part by its letters', 'Lists by the second cut'] },
    { name: 'Sixty letters', size: 60, make: 'random', breaks: 'Deciding at each of the 59 gaps whether to cut, and counting the cuts at the end: that makes 2^59 rows.', catches: ['Lists by the second cut', 'Looks for the middle part by its letters'] },
    { name: 'Sixty equal letters', size: 60, make: (r, n) => ({ word: 'a'.repeat(n) }), breaks: 'Keeping the ways in a set of their parts. All 1,711 ways are asked for, and most share their parts with others.', catches: ['Drops ways with the same parts'] },
  ],
  random: (r, n = r.int(3, 7)) => ({ word: r.word(n, r.pick(n > 7 ? ['abcdefghijklmnopqrstuvwxyz'] : ['ab', 'abc', 'abcdefgh', 'abcdefghijklmnopqrstuvwxyz'])) }),
  worst: (n) => ({ word: 'abcdefghijklmnopqrstuvwxyz'.repeat(Math.ceil(n / 26)).slice(0, n) }),

  approaches: [
    {
      id: 'two-loops',
      name: 'Two cuts, one loop for each',
      time: 'O(n³)', space: 'O(n)',
      cost: 'For n letters there are (n − 1)(n − 2)/2 pairs of cuts, and writing down the three parts of one pair takes n letters. The space is for one way, without the answer.',
      idea: [
        'A way is fixed by two numbers: how many letters lie in front of the first cut, and how many in front of the second. So go through all pairs of them.',
        'The first cut needs a letter on its left. The second needs one between itself and the first cut, and one on its right. These three demands are the bounds of the two loops.',
      ],
      right: 'Each way has exactly one pair of cuts, so each comes once. The outer loop moves the first cut from left to right, which puts short first parts in front. For the same first cut the inner loop makes the second part longer step by step. That is the order asked for.',
      use: 'When the number of parts is fixed and small. For four parts you would write a third loop inside.',
      views: { word: WORD, ways: WAYS },
      *steps({ word }) {
        const n = word.length, ways = []
        const draw = (at, say, first, second) => ({ at, say, vars: { ...(first && { first }), ...(second && { second }) }, word: { cells: word, ...(first && { span: second ? cutsAt(n, first, second) : { first: [0, first - 1, 'pair'] } }) }, ways: { cells: ways.map(chip), tone: { good: second ? [chip(ways.at(-1))] : [] } } })
        yield draw('begin', `${n} letters, two cuts. Each cut is the number of letters in front of it.`)
        for (let first = 1; first < n - 1; first++) {
          const from = ways.length
          for (let second = first + 1; second < n; second++) {
            const way = [word.slice(0, first), word.slice(first, second), word.slice(second)], left = n - second
            ways.push(way)
            const start = first === 1 ? `The first cut lies behind ${quoted(way[0])}` : `Now the first cut moves on, behind ${quoted(way[0])}`
            yield draw([...(ways.length === from + 1 ? ['outer'] : []), 'inner', 'keep'], ways.length === from + 1
              ? `${start}, and the second one letter further. ${left === 1 ? 'One letter is left, so this is the only way.' : `The rest, ${quoted(way[2])}, is the third part.`}`
              : left === 1 ? `The second cut moves on until only ${quoted(way[2])} is left behind it. Further right the third part would be empty.` : `The second cut moves one letter on. The middle part grows to ${quoted(way[1])}.`, first, second)
          }
        }
        yield { at: 'end', say: `The first cut can go no further, because two more parts need a letter each. ${ways.length === 1 ? 'There is 1 way' : `There are ${ways.length} ways`}.`, vars: {}, word: { cells: word }, ways: { cells: ways.map(chip), tone: { good: ways.map(chip) } } }
        return ways
      },
      code: {
        python: `
def cut_in_three(word):
    ways = []                                             #@ begin
    for first in range(1, len(word) - 1):                 #@ outer
        for second in range(first + 1, len(word)):        #@ inner
            ways.append([word[:first], word[first:second], word[second:]])   #@ keep
    return ways                                           #@ end
`,
        js: `
function cutInThree(word) {
  const ways = [];                                        //@ begin
  for (let first = 1; first < word.length - 1; first++) {   //@ outer
    for (let second = first + 1; second < word.length; second++) {   //@ inner
      const middle = word.slice(first, second);           //@ keep
      ways.push([word.slice(0, first), middle, word.slice(second)]);   //@ keep
    }
  }
  return ways;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> cutInThree(String word) {
    List<List<String>> ways = new ArrayList<>();          //@ begin
    for (int first = 1; first < word.length() - 1; first++) {   //@ outer
      for (int second = first + 1; second < word.length(); second++) {   //@ inner
        String middle = word.substring(first, second);    //@ keep
        ways.add(List.of(word.substring(0, first), middle, word.substring(second)));   //@ keep
      }
    }
    return ways;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> cutInThree(const string& word) {
  vector<vector<string>> ways;                            //@ begin
  int n = word.size();
  for (int first = 1; first < n - 1; first++) {           //@ outer
    for (int second = first + 1; second < n; second++) {  //@ inner
      string middle = word.substr(first, second - first);   //@ keep
      ways.push_back({word.substr(0, first), middle, word.substr(second)});   //@ keep
    }
  }
  return ways;                                            //@ end
}
`,
      },
    },
    {
      id: 'parts-to-go',
      name: 'Cut off one part and call itself for the rest',
      time: 'O(n³)', space: 'O(n)',
      cost: 'The same pairs of cuts are made, each written down with its n letters. No call is made in vain, because the loop stops while there is a letter for each part to come.',
      idea: [
        'Cut off the first part. What remains is a shorter word that has to be cut in two, and that is the same task with one part fewer. So one function can do all of it, if it knows where it begins and how many parts are still to come.',
        'With one part to go there is nothing to decide: it takes everything that is left. Otherwise try every length for the next part, from one letter up. But leave a letter for each of the parts behind it.',
        'The parts chosen so far stand in `way`. After a call has come back, its part is taken off again, and a longer one is tried.',
      ],
      right: 'The next part of any way has some length, and the loop tries each possible length once. What may follow depends only on where the rest begins and how many parts are to go, and that is exactly what the call gets. Short parts are tried first at each level, and that gives the order asked for.',
      use: 'When the number of parts comes with the input, or when each part has to keep a rule: then check it before the call.',
      views: { word: WORD, ways: WAYS },
      *steps({ word }) {
        const n = word.length, ways = []
        const draw = (at, say, vars, span, tone = []) => ({ at, say, vars, word: { cells: word, span }, ways: { cells: ways.map(chip), tone: { good: tone } } })
        yield draw('begin', `${quoted(word)} has to be cut into 3 parts. The function begins at place 0 and has 3 parts to go.`, { start: 0, parts: 3 }, { rest: [0, n - 1, 'kept'] })
        for (let first = 1; first < n - 1; first++) {
          const rest = word.slice(first)
          yield draw(['choose', 'call'], first === 1
            ? `The first part is ${quoted(word.slice(0, first))}. The call for the rest gets ${quoted(rest)}, and it has 2 parts to go.`
            : `That call is done. Take the part off and choose a longer one: ${quoted(word.slice(0, first))}. Now ${quoted(rest)} has to be cut in two.`, { start: first, parts: 2 }, { first: [0, first - 1, 'pair'], rest: [first, n - 1, 'kept'] })
          for (let second = first + 1; second < n; second++) {
            const way = [word.slice(0, first), word.slice(first, second), word.slice(second)]
            ways.push(way)
            yield draw(['choose', 'call', 'keep'], `The second part is ${quoted(way[1])}. With 1 part to go, the call takes all that is left: ${quoted(way[2])}.`, { start: second, parts: 1 }, cutsAt(n, first, second), [chip(way)])
          }
        }
        yield draw('end', `A first part of ${letters(n - 1)} would leave 1 letter for 2 parts, so the loop ends before it. Return ${ways.length === 1 ? 'the only way' : `all ${ways.length} ways`}.`, { start: 0, parts: 3 }, {}, ways.map(chip))
        return ways
      },
      code: {
        python: `
def cut_in_three(word):
    ways, way = [], []

    def cut(start, parts):
        if parts == 1:
            ways.append(way + [word[start:]])             #@ keep
            return
        for end in range(start + 1, len(word) - parts + 2):
            way.append(word[start:end])                   #@ choose
            cut(end, parts - 1)                           #@ call
            way.pop()

    cut(0, 3)                                             #@ begin
    return ways                                           #@ end
`,
        js: `
function cutInThree(word) {
  const ways = [], way = [];

  function cut(start, parts) {
    if (parts === 1) {
      ways.push([...way, word.slice(start)]);             //@ keep
      return;
    }
    for (let end = start + 1; end <= word.length - parts + 1; end++) {
      way.push(word.slice(start, end));                   //@ choose
      cut(end, parts - 1);                                //@ call
      way.pop();
    }
  }

  cut(0, 3);                                              //@ begin
  return ways;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> ways;
  static List<String> way;

  static void cut(String word, int start, int parts) {
    if (parts == 1) {
      List<String> whole = new ArrayList<>(way);          //@ keep
      whole.add(word.substring(start));                   //@ keep
      ways.add(whole);                                    //@ keep
      return;
    }
    for (int end = start + 1; end <= word.length() - parts + 1; end++) {
      way.add(word.substring(start, end));                //@ choose
      cut(word, end, parts - 1);                          //@ call
      way.remove(way.size() - 1);
    }
  }

  static List<List<String>> cutInThree(String word) {
    ways = new ArrayList<>();
    way = new ArrayList<>();
    cut(word, 0, 3);                                      //@ begin
    return ways;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> ways;
vector<string> way;

void cut(const string& word, int start, int parts) {
  if (parts == 1) {
    ways.push_back(way);                                  //@ keep
    ways.back().push_back(word.substr(start));            //@ keep
    return;
  }
  for (int end = start + 1; end <= (int)word.size() - parts + 1; end++) {
    way.push_back(word.substr(start, end - start));       //@ choose
    cut(word, end, parts - 1);                            //@ call
    way.pop_back();
  }
}

vector<vector<string>> cutInThree(const string& word) {
  ways.clear();
  way.clear();
  cut(word, 0, 3);                                        //@ begin
  return ways;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Begins the second cut at the same place each time',
      js: `
function cutInThree(word) {
  const ways = [];
  for (let first = 1; first < word.length - 1; first++) {
    for (let second = 2; second < word.length; second++) {
      ways.push([word.slice(0, first), word.slice(first, second), word.slice(second)]);
    }
  }
  return ways;
}
`,
    },
    {
      name: 'Lists by the second cut',
      js: `
function cutInThree(word) {
  const ways = [];
  for (let second = 2; second < word.length; second++) {
    for (let first = 1; first < second; first++) {
      ways.push([word.slice(0, first), word.slice(first, second), word.slice(second)]);
    }
  }
  return ways;
}
`,
    },
    {
      name: 'Looks for the middle part by its letters',
      js: `
function cutInThree(word) {
  const ways = [];
  for (let first = 1; first < word.length - 1; first++) {
    for (let length = 1; first + length < word.length; length++) {
      const middle = word.slice(first, first + length);
      ways.push([word.slice(0, first), middle, word.slice(word.indexOf(middle) + length)]);
    }
  }
  return ways;
}
`,
    },
    {
      name: 'Drops ways with the same parts',
      js: `
function cutInThree(word) {
  const ways = [], seen = new Set();
  for (let first = 1; first < word.length - 1; first++) {
    for (let second = first + 1; second < word.length; second++) {
      const way = [word.slice(0, first), word.slice(first, second), word.slice(second)];
      const name = [...way].sort().join();
      if (!seen.has(name)) ways.push(way);
      seen.add(name);
    }
  }
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'The second cut does not know the first', text: 'If both loops have fixed bounds, the cuts meet or change places. Then the middle part is empty and some letters stand in two parts. The inner loop has to begin one behind the outer one.', wrong: 'Begins the second cut at the same place each time', shows: { word: 'plum' } },
    { title: 'The loops the other way round', text: 'With the second cut outside, every way is found too, but sorted by where the third part begins. Which loop is the outer one decides what the list is sorted by first.', wrong: 'Lists by the second cut', shows: { word: 'grape' } },
    { title: 'Finding a place by its letters', text: 'You know at which place the middle part ends, so cut there. Who searches the word for these letters finds their first place, and that can lie further left.', wrong: 'Looks for the middle part by its letters', shows: { word: 'papa' } },
    { title: 'Treating equal parts as the same way', text: 'Lines on a board have an order. The same three parts on other lines are another way, so there is nothing to throw out. Two different pairs of cuts never give the same list.', wrong: 'Drops ways with the same parts', shows: { word: 'oooo' } },
  ],
  questions: [
    { q: 'How many ways are there, without listing them?', a: 'A word of n letters has n − 1 gaps, and two different ones are picked. That makes (n − 1)(n − 2)/2 ways: 1 for three letters, 6 for five, 1,711 for sixty.' },
    { q: 'What changes if the word is cut into four or five parts?', a: 'In the function that calls itself only the 3 at the start. With loops you need one more loop for each part. Sixty letters in five parts make 455,126 ways, so the list grows fast.' },
    { q: 'Why does the loop stop before the end of the word?', a: 'Because each part that is still to come needs a letter. Without that bound, calls would be made that run out of letters, and they would have to be caught and thrown away.' },
    { q: 'Can the cutting be avoided while searching?', a: 'Yes. Keep the two places only, and cut the word when a way is needed. Two numbers are enough for each way, however long the word is.' },
  ],
  related: ['cut-a-word-into-palindromes', 'cut-digits-into-an-address', 'ways-to-cut-a-list-into-three-growing-parts'],
}
