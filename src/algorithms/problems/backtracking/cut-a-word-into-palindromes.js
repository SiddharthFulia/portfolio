const mirrored = (text) => [...text].reverse().join('') === text
const chip = (way) => way.join(' ')
const quoted = (text) => `“${text}”`
const waysOf = (n) => (n === 1 ? '1 way' : `${n} ways`)
const upTo = (n) => Array.from({ length: n }, (_, i) => i)

// Every piece that can be cut off next is a node, a bad one too. Nothing hangs below a bad one.
function pieceTree(word) {
  const cells = ['start'], kids = [[]], at = { '': 0 }
  const open = (path, from) => {
    for (let end = from + 1; end <= word.length; end++) {
      const piece = word.slice(from, end), id = cells.push(piece) - 1, longer = [...path, piece]
      kids.push([]); kids[at[chip(path)]].push(id); at[chip(longer)] = id
      if (mirrored(piece)) open(longer, end)
    }
  }
  open([], 0)
  return { cells, kids, at }
}

export default {
  rank: 328,
  title: 'Cut a word into palindromes',
  known: ['palindrome partitioning'],
  also: ['split a string into palindromes', 'partition string palindromic substrings'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'dynamic programming'],
  topics: ['stacks'],
  about: 'List all ways to cut a word into pieces that each read the same from both ends.',

  task: [
    'Letter beads are threaded on a string and spell `word`. You may cut the string between any two beads, as often as you like, or not at all. The beads keep their order.',
    'A piece is called a palindrome if nothing changes when you read it backwards, such as “tt” or “otto”. A single bead always is one. Return every way to cut so that each piece is a palindrome. A way is the list of its pieces from left to right, and the ways can come in any order.',
  ],
  call: {
    name: 'palindromeCuts',
    takes: { word: { type: 'string', label: 'Word', least: 1, upTo: 14, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string[][]',
  },
  examples: [
    { in: { word: 'otto' }, out: [['o', 't', 't', 'o'], ['o', 'tt', 'o'], ['otto']], why: 'Four single beads, or the two t together, or no cut at all. “ot” or “tto” read differently backwards.' },
    { in: { word: 'pump' }, out: [['p', 'u', 'm', 'p']], why: 'It begins and ends with p, but backwards it is “pmup”. So only single beads are left.' },
    { in: { word: 'aaa' }, out: [['a', 'a', 'a'], ['a', 'aa'], ['aa', 'a'], ['aaa']], why: 'Every piece is a palindrome. “a, aa” and “aa, a” are cut at different places, so both count.' },
  ],
  limits: [
    { is: '1 to 14 letters', so: '14 beads have 13 gaps, each cut or not: 8,192 ways. If all letters are equal, every one of them is an answer.' },
    { is: 'Small letters from a to z', met: ({ word }) => /a/.test(word) && /z/.test(word) },
  ],
  hints: [
    'Think only about the first piece. How long can it be, and what is left to do behind it?',
    'The first piece is “ot”. Do you have to look at the ways to cut the rest?',
    'The same piece is checked again and again, each time behind another beginning. A long piece is a palindrome if its two ends are equal and … what about the part in between?',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'the beads', index: false }, pieces: { type: 'row', label: 'the pieces', index: false }, ways: { type: 'set', label: 'ways that count' } },
    *steps({ word }) {
      const all = ['o tt o', 'o t t o', 'otto']
      const draw = (say, pieces, tone, n, good = []) => ({ say, beads: { cells: word }, pieces: { cells: pieces, tone }, ways: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Four beads spell otto. Between two beads you may cut, or not.', ['otto'], {}, 0)
      yield draw('Two cuts make o, tt and o. Each piece reads the same from both ends, so each is a palindrome.', ['o', 'tt', 'o'], { good: [0, 1, 2] }, 1, ['o tt o'])
      yield draw('One cut in the middle makes ot and to. Backwards “ot” is “to”, something else. This way does not count.', ['ot', 'to'], { bad: [0, 1] }, 1)
      yield draw('One bad piece is enough: o is fine, but tto is not. The whole way falls away.', ['o', 'tto'], { bad: [1] }, 1)
      yield draw('All single beads count, and so does the uncut word. These three ways are the answer.', ['otto'], { good: [0] }, 3, all)
    },
  },
  hidden: [
    { name: 'One letter', in: { word: 'z' }, breaks: 'Code that forgets the way without a single cut.', catches: ['Forgets the way without a single cut'] },
    { name: 'Two different letters', in: { word: 'ab' }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Two palindromes that overlap', in: { word: 'abacab' }, breaks: 'Code that compares only the first and the last letter of a piece.', catches: ['Always cuts off the longest palindrome', 'Compares only the first and the last letter of a piece'] },
    { name: 'Equal ends, different inside', in: { word: 'abcaab' }, breaks: 'Code that always cuts off the longest palindrome, or that compares only the first and the last letter of a piece.', catches: ['Always cuts off the longest palindrome', 'Compares only the first and the last letter of a piece'] },
    { name: 'A palindrome of seven letters', in: { word: 'racecar' }, breaks: 'Code that forgets the way without a single cut, or that always cuts off the longest palindrome.', catches: ['Always cuts off the longest palindrome', 'Forgets the way without a single cut'] },
    { name: '14 different letters', in: { word: 'abcdefghijklmz' }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: '14 equal letters, 8,192 ways', in: { word: 'aaaaaaaaaaaaaa' }, breaks: 'Code that forgets the way without a single cut, or that always cuts off the longest palindrome.', catches: ['Always cuts off the longest palindrome', 'Forgets the way without a single cut'] },
  ],
  same: 'any order',
  random: (r) => ({ word: r.word(r.int(1, 5), r.pick(['ab', 'aab', 'abc'])) }),

  approaches: [
    {
      id: 'cut-first-check-later',
      name: 'Make every cut, then check the pieces',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'n letters have n − 1 gaps, so there are 2ⁿ⁻¹ ways to cut. For each of them all n letters are looked at. For 14 letters that is 8,192 ways, also if only one of them is right.',
      idea: [
        'In each gap between two letters you cut or you do not. Write 1 for a cut and 0 for none, and a way becomes a row of zeros and ones, which is a number in base two.',
        'Count through all these numbers. Cut the word as each one says, check every piece, and keep the way if all of them are palindromes.',
      ],
      right: 'Every way to cut is one row of zeros and ones for the gaps, and the counting brings each row once. The check looks at every piece. So exactly the ways without a bad piece are kept, and none comes twice.',
      use: 'As a first solution and to check the others. It makes the full cut even when the first piece is already wrong.',
      views: { beads: { type: 'row', label: 'word' }, pieces: { type: 'row', label: 'pieces of this way', index: false }, ways: { type: 'set', label: 'ways that count' } },
      *steps({ word }) {
        const n = word.length, ways = []
        const draw = (at, say, cuts, pieces, tone, good = []) => ({ at, say, vars: { cuts }, beads: { cells: word }, pieces: { cells: pieces, tone }, ways: { cells: ways.map(chip), tone: { good } } })
        yield draw('begin', `We look for cuts that leave only palindromes. ${n === 1 ? 'There is no gap' : `${n - 1} ${n === 2 ? 'gap' : 'gaps'}, each cut or not`}, so ${waysOf(2 ** (n - 1))}. The number cuts goes through them.`, 0, [word], {})
        for (let cuts = 0; cuts < 2 ** (n - 1); cuts++) {
          const pieces = [word[0]]
          for (let i = 1; i < n; i++) if ((cuts >> (i - 1)) & 1) pieces.push(word[i]); else pieces[pieces.length - 1] += word[i]
          const bad = pieces.findIndex((piece) => !mirrored(piece))
          if (bad < 0) ways.push(pieces)
          yield bad < 0
            ? draw(['cut', 'check', 'keep'], `Way ${cuts}: ${pieces.join(', ')}. ${pieces.length === 1 ? 'It reads' : 'All of them read'} the same backwards, so it counts.`, cuts, pieces, { good: upTo(pieces.length) }, [chip(pieces)])
            : draw(['cut', 'check'], `Way ${cuts}: ${pieces.join(', ')}. Backwards ${quoted(pieces[bad])} is ${quoted([...pieces[bad]].reverse().join(''))}. One bad piece, and the way is out.`, cuts, pieces, { bad: [bad] })
        }
        yield draw('end', `${waysOf(2 ** (n - 1))} cut and checked, ${ways.length} kept.`, 2 ** (n - 1) - 1, ways.at(-1), {}, ways.map(chip))
        return ways
      },
      code: {
        python: `
def palindrome_cuts(word):
    ways = []
    for cuts in range(1 << (len(word) - 1)):              #@ begin
        pieces = [word[0]]
        for i in range(1, len(word)):
            if cuts >> (i - 1) & 1:
                pieces.append(word[i])                    #@ cut
            else:
                pieces[-1] += word[i]
        if all(piece == piece[::-1] for piece in pieces):   #@ check
            ways.append(pieces)                           #@ keep
    return ways                                           #@ end
`,
        js: `
function palindromeCuts(word) {
  const ways = [];
  for (let cuts = 0; cuts < 1 << (word.length - 1); cuts++) {   //@ begin
    const pieces = [word[0]];
    for (let i = 1; i < word.length; i++) {
      if (cuts >> (i - 1) & 1) pieces.push(word[i]);            //@ cut
      else pieces[pieces.length - 1] += word[i];
    }
    if (pieces.every(isPalindrome)) ways.push(pieces);          //@ check keep
  }
  return ways;                                                  //@ end
}

function isPalindrome(piece) {
  return piece === [...piece].reverse().join('');
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> palindromeCuts(String word) {
    List<List<String>> ways = new ArrayList<>();
    for (int cuts = 0; cuts < 1 << (word.length() - 1); cuts++) {   //@ begin
      List<String> pieces = new ArrayList<>();
      int from = 0;
      for (int i = 1; i <= word.length(); i++) {
        if (i < word.length() && (cuts >> (i - 1) & 1) == 0) continue;
        pieces.add(word.substring(from, i));                        //@ cut
        from = i;
      }
      if (pieces.stream().allMatch(Solution::isPalindrome)) {       //@ check
        ways.add(pieces);                                           //@ keep
      }
    }
    return ways;                                                    //@ end
  }

  static boolean isPalindrome(String piece) {
    return piece.contentEquals(new StringBuilder(piece).reverse());
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool isPalindrome(const string& piece) {
  return piece == string(piece.rbegin(), piece.rend());
}

vector<vector<string>> palindromeCuts(const string& word) {
  vector<vector<string>> ways;
  int gaps = word.size() - 1;
  for (int cuts = 0; cuts < 1 << gaps; cuts++) {                    //@ begin
    vector<string> pieces = {word.substr(0, 1)};
    for (int i = 1; i <= gaps; i++) {
      if (cuts >> (i - 1) & 1) pieces.push_back(word.substr(i, 1));   //@ cut
      else pieces.back() += word[i];
    }
    if (all_of(pieces.begin(), pieces.end(), isPalindrome)) {       //@ check
      ways.push_back(pieces);                                       //@ keep
    }
  }
  return ways;                                                      //@ end
}
`,
      },
    },
    {
      id: 'check-each-piece-first',
      name: 'Check a piece before cutting on',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'With 14 equal letters every way is right and nothing can be saved. Otherwise a bad first piece removes half of what is left, or more. For 14 different letters 105 pieces are checked, against 8,192 full ways.',
      idea: [
        'Cut off one piece from the front. It can have one letter, two, or more, up to all that is left. Check it at once.',
        'If it is a palindrome, go on in the same way with the rest of the word. If not, do not look at the rest at all: whatever you do there, this way already has a bad piece.',
        'When nothing is left, the pieces are one answer. Then step back, glue the last piece on again and try a longer one.',
      ],
      right: 'Every way to cut has a first piece, a second one and so on, and the search tries all lengths for each of them. It leaves out only what stands behind a piece that is no palindrome. No answer can hold such a piece, so nothing is lost.',
      use: 'The plain form of the idea behind all these searches: look at a part as soon as it is there, and never build on a bad one.',
      views: { tree: { type: 'tree', label: 'which piece is cut off next' }, ways: { type: 'set', label: 'ways that count' } },
      *steps({ word }) {
        const n = word.length, { cells, kids, at } = pieceTree(word), pieces = [], ways = [], done = [], bad = []
        let checked = 0
        const draw = (mark, say, tone, from, now = null, good = []) => ({
          at: mark, say, vars: { pieces: [...pieces], from },
          tree: { cells, kids, tone: { kept: [...done], gone: [...bad], [tone]: pieces.map((_, i) => at[chip(pieces.slice(0, i + 1))]), ...(now !== null && { bad: [now] }) } },
          ways: { cells: ways.map(chip), tone: { good } },
        })
        yield draw('begin', 'We look for cuts that leave only palindromes. pieces holds what is cut off so far, and the number from says at which place the rest of the word begins.', 'now', 0)
        function* cut(from) {
          for (let end = from + 1; end <= n; end++) {
            const piece = word.slice(from, end), id = at[chip([...pieces, piece])]
            const back = end > from + 1 && mirrored(word.slice(from, end - 1)) && from + 1 < n ? 'Step back and cut later: ' : ''
            checked++
            if (!mirrored(piece)) {
              const lost = 2 ** Math.max(0, n - end - 1)
              yield draw(['next', 'skip'], `${back || 'Cut even later: '}${quoted(piece)} is no palindrome. ${end < n ? `Behind it ${quoted(word.slice(end))} could be cut in ${waysOf(lost)}, none is tried.` : 'So this way is out before it is finished.'}`, 'now', from, id)
              bad.push(id)
              continue
            }
            pieces.push(piece)
            if (end === n) {
              ways.push([...pieces])
              yield draw(['next', 'take', 'full'], `${back || 'Cut off '}${quoted(piece)} is ${piece.length > 1 ? 'a palindrome' : 'one letter, always fine'}. Nothing is left, so ${pieces.join(', ')} is an answer.`.replace('Cut off “', '“'), 'good', n, null, [chip(pieces)])
            } else {
              yield draw(['next', 'take'], `${back || ''}${quoted(piece)} is ${piece.length > 1 ? 'a palindrome' : 'one letter, always fine'}. Cut it off and go on with the rest, ${quoted(word.slice(end))}.`, 'now', end)
              yield* cut(end)
            }
            done.push(id)
            pieces.pop()
          }
        }
        yield* cut(0)
        const all = 2 ** (n - 1)
        yield draw('end', `Every length of the first piece has been tried: ${waysOf(ways.length)}, with ${checked} pieces checked.${all > ways.length ? ` The other ${all - ways.length} ways to cut were never finished.` : ''}`, 'now', 0, null, ways.map(chip))
        return ways
      },
      code: {
        python: `
def palindrome_cuts(word):
    ways = []
    pieces = []                                  #@ begin

    def cut(start):
        if start == len(word):
            ways.append(pieces[:])               #@ full
            return
        for end in range(start + 1, len(word) + 1):
            piece = word[start:end]              #@ next
            if piece != piece[::-1]:
                continue                         #@ skip
            pieces.append(piece)                 #@ take
            cut(end)
            pieces.pop()

    cut(0)
    return ways                                  #@ end
`,
        js: `
function palindromeCuts(word) {
  const ways = [], pieces = [];                  //@ begin

  function cut(from) {
    if (from === word.length) {
      ways.push([...pieces]);                    //@ full
      return;
    }
    for (let end = from + 1; end <= word.length; end++) {
      const piece = word.slice(from, end);       //@ next
      if (!isPalindrome(piece)) continue;        //@ skip
      pieces.push(piece);                        //@ take
      cut(end);
      pieces.pop();
    }
  }

  cut(0);
  return ways;                                   //@ end
}

function isPalindrome(piece) {
  let a = 0, b = piece.length - 1;
  while (a < b) if (piece[a++] !== piece[b--]) return false;
  return true;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> palindromeCuts(String word) {
    List<List<String>> ways = new ArrayList<>();
    cut(word, 0, new ArrayList<>(), ways);       //@ begin
    return ways;                                 //@ end
  }

  static void cut(String word, int from, List<String> pieces, List<List<String>> ways) {
    if (from == word.length()) {
      ways.add(new ArrayList<>(pieces));         //@ full
      return;
    }
    for (int end = from + 1; end <= word.length(); end++) {
      String piece = word.substring(from, end);  //@ next
      if (!isPalindrome(piece)) continue;        //@ skip
      pieces.add(piece);                         //@ take
      cut(word, end, pieces, ways);
      pieces.remove(pieces.size() - 1);
    }
  }

  static boolean isPalindrome(String piece) {
    int a = 0, b = piece.length() - 1;
    while (a < b) if (piece.charAt(a++) != piece.charAt(b--)) return false;
    return true;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool isPalindrome(const string& piece) {
  int a = 0, b = piece.size() - 1;
  while (a < b) if (piece[a++] != piece[b--]) return false;
  return true;
}

void cut(const string& word, size_t from, vector<string>& pieces,
         vector<vector<string>>& ways) {
  if (from == word.size()) {
    ways.push_back(pieces);                      //@ full
    return;
  }
  for (size_t end = from + 1; end <= word.size(); end++) {
    string piece = word.substr(from, end - from);   //@ next
    if (!isPalindrome(piece)) continue;          //@ skip
    pieces.push_back(piece);                     //@ take
    cut(word, end, pieces, ways);
    pieces.pop_back();
  }
}

vector<vector<string>> palindromeCuts(const string& word) {
  vector<vector<string>> ways;
  vector<string> pieces;                         //@ begin
  cut(word, 0, pieces, ways);
  return ways;                                   //@ end
}
`,
      },
    },
    {
      id: 'table-of-palindromes',
      name: 'Find all palindromes first, then cut',
      time: 'O(n · 2ⁿ)', space: 'O(n²)',
      cost: 'The table has n² cells, and each takes one comparison. After that a piece is checked with one look instead of up to n/2 comparisons. The ways themselves still have to be written down, up to 2ⁿ⁻¹ of them.',
      idea: [
        'The search checks the same piece many times, once behind each way to cut what stands before it. So work out once which pieces are palindromes, and write it into a table: one row for the first letter of a piece, one column for its last.',
        'A piece of one letter is a palindrome. A longer one is a palindrome if its first and last letter are equal and the part between them is one too. That part is shorter, so go from short pieces to long ones, and it is in the table already.',
        'Then search as before, but look into the table instead of comparing letters.',
      ],
      right: 'Peel the outer two letters off a palindrome and a palindrome is left, and the other way round: put equal letters around one and you get one. So each entry follows from a shorter piece that is known. The search is the same as without the table, only the check is quicker.',
      use: 'When words are long and full of equal letters, and whenever many questions ask for pieces of the same text. The table also serves to find the fewest cuts.',
      views: { table: { type: 'grid', label: 'is the piece from row to column a palindrome?' }, pieces: { type: 'row', label: 'pieces cut off so far', index: false }, ways: { type: 'set', label: 'ways that count' } },
      *steps({ word }) {
        const n = word.length, same = upTo(n).map(() => Array(n).fill('')), pieces = [], ways = []
        const names = upTo(n).map((i) => `${word[i]}${i}`)
        const draw = (at, say, vars, tone, tones = {}, good = []) => ({ at, say, vars, table: { rows: same, top: names, left: names, tone }, pieces: { cells: pieces.length ? pieces : [''], tone: tones }, ways: { cells: ways.map(chip), tone: { good } } })
        for (let i = 0; i < n; i++) same[i][i] = 'yes'
        yield draw('single', 'First the table: row = first letter, column = last letter of a piece. One letter alone is always a palindrome.', {}, { good: upTo(n).map((i) => [i, i]) })
        for (let length = 2; length <= n; length++) for (let a = 0; a + length <= n; a++) {
          const b = a + length - 1, ends = word[a] === word[b], inside = length < 4 || same[a + 1][b - 1] === 'yes'
          same[a][b] = ends && inside ? 'yes' : 'no'
          const text = quoted(word.slice(a, b + 1)), middle = quoted(word.slice(a + 1, b))
          yield draw('fill', !ends ? `${text}: ${word[a]} and ${word[b]} at the ends differ, so no palindrome, whatever stands between them.`
            : length === 2 ? `${text}: both letters are equal, a palindrome.`
              : `${text}: the ends are equal, so ${middle} inside decides. The table says ${inside ? 'yes' : 'no'}${length === 3 ? ', it is one letter' : ''}.`, { a, b }, { [same[a][b] === 'yes' ? 'good' : 'bad']: [[a, b]], ...(ends && length > 2 && { pair: [[a + 1, b - 1]] }) })
        }
        yield draw('begin', 'Now cut. The number from says where the next piece begins. Go along this row and take every end that says yes.', { from: 0 }, { now: upTo(n).map((b) => [0, b]) })
        function* cut(from) {
          for (let b = from; b < n; b++) {
            if (same[from][b] === 'no') continue
            pieces.push(word.slice(from, b + 1))
            const last = b === n - 1, skipped = upTo(b).filter((c) => c >= from && same[from][c] === 'no').length
            if (last) ways.push([...pieces])
            yield draw(last ? ['take', 'full'] : 'take', `Row ${names[from]}${skipped ? `, past ${skipped === 1 ? 'one no' : `${skipped} times no`}` : ''}: yes at ${names[b]}, so ${quoted(pieces.at(-1))} can be cut off. ${last ? `The word is used up: ${pieces.join(', ')} is an answer.` : `The rest begins at ${names[b + 1]}.`}`, { from }, { [last ? 'good' : 'now']: [[from, b]] }, { [last ? 'good' : 'now']: upTo(pieces.length) }, last ? [chip(pieces)] : [])
            yield* cut(b + 1)
            pieces.pop()
          }
        }
        yield* cut(0)
        yield draw('end', `Every yes of the first row has been followed: ${waysOf(ways.length)}. No letters were compared during the search.`, { from: 0 }, {}, {}, ways.map(chip))
        return ways
      },
      code: {
        python: `
def palindrome_cuts(word):
    n = len(word)
    same = [[a == b for b in range(n)] for a in range(n)]    #@ single
    for length in range(2, n + 1):
        for a in range(n - length + 1):
            b = a + length - 1
            inside = length < 4 or same[a + 1][b - 1]
            same[a][b] = word[a] == word[b] and inside       #@ fill
    ways = []
    pieces = []                                              #@ begin

    def cut(start):
        if start == n:
            ways.append(pieces[:])                           #@ full
            return
        for b in range(start, n):
            if same[start][b]:
                pieces.append(word[start:b + 1])             #@ take
                cut(b + 1)
                pieces.pop()

    cut(0)
    return ways                                              #@ end
`,
        js: `
function palindromeCuts(word) {
  const n = word.length;
  const same = Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, b) => a === b));           //@ single
  for (let length = 2; length <= n; length++) {
    for (let a = 0; a + length <= n; a++) {
      const b = a + length - 1;
      const inside = length < 4 || same[a + 1][b - 1];
      same[a][b] = word[a] === word[b] && inside;            //@ fill
    }
  }
  const ways = [], pieces = [];                              //@ begin

  function cut(from) {
    if (from === n) {
      ways.push([...pieces]);                                //@ full
      return;
    }
    for (let b = from; b < n; b++) {
      if (!same[from][b]) continue;
      pieces.push(word.slice(from, b + 1));                  //@ take
      cut(b + 1);
      pieces.pop();
    }
  }

  cut(0);
  return ways;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> palindromeCuts(String word) {
    int n = word.length();
    boolean[][] same = new boolean[n][n];
    for (int i = 0; i < n; i++) same[i][i] = true;           //@ single
    for (int length = 2; length <= n; length++) {
      for (int a = 0; a + length <= n; a++) {
        int b = a + length - 1;
        boolean inside = length < 4 || same[a + 1][b - 1];
        same[a][b] = word.charAt(a) == word.charAt(b) && inside;   //@ fill
      }
    }
    List<List<String>> ways = new ArrayList<>();
    cut(word, 0, same, new ArrayList<>(), ways);             //@ begin
    return ways;                                             //@ end
  }

  static void cut(String word, int from, boolean[][] same, List<String> pieces,
                  List<List<String>> ways) {
    if (from == word.length()) {
      ways.add(new ArrayList<>(pieces));                     //@ full
      return;
    }
    for (int b = from; b < word.length(); b++) {
      if (!same[from][b]) continue;
      pieces.add(word.substring(from, b + 1));               //@ take
      cut(word, b + 1, same, pieces, ways);
      pieces.remove(pieces.size() - 1);
    }
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void cut(const string& word, int from, const vector<vector<bool>>& same,
         vector<string>& pieces, vector<vector<string>>& ways) {
  int n = word.size();
  if (from == n) {
    ways.push_back(pieces);                                  //@ full
    return;
  }
  for (int b = from; b < n; b++) {
    if (!same[from][b]) continue;
    pieces.push_back(word.substr(from, b - from + 1));       //@ take
    cut(word, b + 1, same, pieces, ways);
    pieces.pop_back();
  }
}

vector<vector<string>> palindromeCuts(const string& word) {
  int n = word.size();
  vector<vector<bool>> same(n, vector<bool>(n, false));
  for (int i = 0; i < n; i++) same[i][i] = true;             //@ single
  for (int length = 2; length <= n; length++) {
    for (int a = 0; a + length <= n; a++) {
      int b = a + length - 1;
      bool inside = length < 4 || same[a + 1][b - 1];
      same[a][b] = word[a] == word[b] && inside;             //@ fill
    }
  }
  vector<vector<string>> ways;
  vector<string> pieces;                                     //@ begin
  cut(word, 0, same, pieces, ways);
  return ways;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always cuts off the longest palindrome',
      js: `
function palindromeCuts(word) {
  const pieces = [];
  for (let from = 0; from < word.length;) {
    let end = word.length;
    while (word.slice(from, end) !== [...word.slice(from, end)].reverse().join('')) end--;
    pieces.push(word.slice(from, end));
    from = end;
  }
  return [pieces];
}
`,
    },
    {
      name: 'Compares only the first and the last letter of a piece',
      js: `
function palindromeCuts(word) {
  const ways = [], pieces = [];
  const cut = (from) => {
    if (from === word.length) { ways.push([...pieces]); return; }
    for (let end = from + 1; end <= word.length; end++) {
      if (word[from] !== word[end - 1]) continue;
      pieces.push(word.slice(from, end)); cut(end); pieces.pop();
    }
  };
  cut(0);
  return ways;
}
`,
    },
    {
      name: 'Forgets the way without a single cut',
      js: `
function palindromeCuts(word) {
  const ways = [], pieces = [];
  const cut = (from) => {
    if (from === word.length) { if (pieces.length > 1) ways.push([...pieces]); return; }
    for (let end = from + 1; end <= word.length; end++) {
      const piece = word.slice(from, end);
      if (piece !== [...piece].reverse().join('')) continue;
      pieces.push(piece); cut(end); pieces.pop();
    }
  };
  cut(0);
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the longest piece each time', text: 'That gives one way only, and all of them are asked for. After a long piece has been followed to the end, the shorter ones need their turn as well.', wrong: 'Always cuts off the longest palindrome', shows: { word: 'aa' } },
    { title: 'Looking at the two ends only', text: '“pump” begins and ends with p, but u and m inside do not match. Equal ends are not enough, what stands between them has to be a palindrome too.', wrong: 'Compares only the first and the last letter of a piece', shows: { word: 'pump' } },
    { title: 'Always making at least one cut', text: 'If the whole word is a palindrome, leaving it whole is a way too. The last piece may reach to the end of the word right from the start.', wrong: 'Forgets the way without a single cut', shows: { word: 'otto' } },
    { title: 'Filling the table row by row from the top', text: 'The entry for a to b needs the one for a + 1 to b − 1, which stands one row further down. Going from the top, that row is still empty. Go by length, or fill the rows from the bottom up.' },
  ],
  questions: [
    { q: 'Is there always an answer?', a: 'Yes. A single letter reads the same from both ends, so cutting in every gap always works. That is why the list is never empty.' },
    { q: 'How many ways can there be?', a: 'A word of n letters has n − 1 gaps, each cut or not, so at most 2ⁿ⁻¹. All of them count when every letter is the same: “aaa” has four, and 14 times the same letter has 8,192.' },
    { q: 'What if I only want the fewest cuts?', a: 'Then do not list the ways. Work out for each beginning of the word how few pieces are enough: the best of all shorter beginnings with one palindrome behind them, plus one. That takes n² steps and no search.' },
    { q: 'Why check a piece before the call and not at the end?', a: 'A bad piece stays bad, whatever comes behind it. With 14 letters and a bad first pair, 2,048 ways to cut the rest would be built and all thrown away. One look at the front saves them.' },
    { q: 'Does the table make the search shorter?', a: 'No, the same pieces are tried. Only the check gets quicker: one look instead of comparing letter by letter. For short words you will not notice it, for long ones with many equal letters you will.' },
  ],
  related: ['all-selections-of-a-list', 'numbers-that-add-up-to-a-target', 'all-valid-rows-of-brackets'],
}
