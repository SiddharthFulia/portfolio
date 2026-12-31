const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 685,
  title: 'Right place and wrong place',
  known: ['bulls and cows'],
  also: ['word guessing game', 'code breaker hints'],
  level: 'easy',
  tags: ['counting', 'hash map', 'simulation'],
  topics: ['hash-tables'],
  about: 'Rate a guess against a secret word: how many letters are in the right place, and how many more are in a wrong one.',

  task: [
    'Two children play with pencil and paper. One has written down a `secret` word, the other makes a `guess` with the same number of letters. Any row of letters may be a word.',
    'The answer to a guess is two numbers. The first says how many letters stand in the right place. The second says how many of the other letters occur in the secret as well, only in another place. Each letter of the secret can be used for one letter of the guess, not more.',
    'Return the two numbers.',
  ],
  call: {
    name: 'rateGuess',
    takes: {
      secret: { type: 'string', label: 'Secret word', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      guess: { type: 'string', label: 'Guess', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int[]',
    valid: ({ secret, guess }) => (secret.length === guess.length ? undefined : 'The secret and the guess need the same number of letters.'),
  },
  examples: [
    { in: { secret: 'canoe', guess: 'cocoa' }, out: [2, 1], why: 'The c at the front and the second o are in the right place. The a is in a wrong one. For the other c and the other o nothing is left in the secret.' },
    { in: { secret: 'lemon', guess: 'melon' }, out: [3, 2], why: 'e, o and n are right. The m and the l have changed places.' },
    { in: { secret: 'abba', guess: 'aabb' }, out: [2, 2], why: 'The first a and the third letter b are right. The other a and the other b are in a wrong place.' },
    { in: { secret: 'tree', guess: 'moss' }, out: [0, 0], why: 'None of these letters occurs in the secret.' },
  ],
  limits: [
    { is: 'Both words have 1 to 100,000 letters', so: 'Searching the whole secret for each letter of the guess can take 10 billion looks.' },
    { is: 'Only small letters from a to z', met: ({ secret, guess }) => /a/.test(secret + guess) && /z/.test(secret + guess), so: 'Once the hits are found, 26 numbers are enough to write down what is left over in a word.' },
  ],
  hints: [
    'The two numbers are not equally hard. Which of them can you find by looking at one place after the other?',
    'Cross out the letters that are in the right place, in both words. What do you have to know about the letters that are left? Does their order still matter?',
    'Say 3 times e is left over in the secret and 2 times in the guess. How many e are in a wrong place?',
  ],
  asks: {
    views: { secret: { type: 'row', label: 'secret' }, guess: { type: 'row', label: 'guess' } },
    *steps({ secret, guess }) {
      const draw = (say, right = [], wrong = [], bad = [], vars = {}) => ({ say, vars, secret: { cells: secret, tone: { good: right, kept: wrong.map(([s]) => s) } }, guess: { cells: guess, tone: { good: right, kept: wrong.map(([, g]) => g), bad } } })
      yield draw('The secret is canoe, and the guess is cocoa. How good is the guess?')
      yield draw('Place 0 has a c in both words, and place 3 has an o in both. So two letters are in the right place.', [0, 3])
      yield draw('The guess ends with a. The secret has an a too, but at place 1. Right letter, wrong place.', [0, 3], [[1, 4]])
      yield draw('The guess has one more o, at place 1. But the only o of the secret belongs to the hit at place 3. This one gets nothing.', [0, 3], [[1, 4]], [1])
      yield draw('The same with the second c: the secret has only one, and it is used up.', [0, 3], [[1, 4]], [1, 2])
      yield draw('Two right, one in a wrong place: the answer is 2 and 1.', [0, 3], [[1, 4]], [1, 2], { answer: '2, 1' })
    },
  },
  cases: [
    { name: 'One letter, right', in: { secret: 'a', guess: 'a' } },
    { name: 'One letter, wrong', in: { secret: 'a', guess: 'z' } },
    { name: 'All letters in a wrong place', in: { secret: 'abcd', guess: 'dabc' } },
    { name: 'More in the guess than in the secret', in: { secret: 'ladder', guess: 'dddddd' } },
    { name: 'Two of a kind in wrong places', in: { secret: 'eexaa', guess: 'aabee' } },
    { name: 'Three left here, two left there', in: { secret: 'eeexx', guess: 'xxyee' } },
    { name: 'The hit comes after the same letter', in: { secret: 'xxa', guess: 'aya' } },
    { name: 'The hit comes before the same letter', in: { secret: 'axx', guess: 'aya' } },
    { name: 'Everything right', in: { secret: 'puzzle', guess: 'puzzle' } },
    { name: 'Two words with the same letters', in: { secret: 'listen', guess: 'silent' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const from = n > 8 ? 'abcdefghijklmnopqrstuvwxyz' : r.pick(['ab', 'abc', 'abcde'])
    return { secret: r.word(n, from), guess: r.word(n, from) }
  },
  worst: (n) => ({ secret: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), guess: 'c'.repeat(n >> 1) + 'd'.repeat(n - (n >> 1)) }),

  approaches: [
    {
      id: 'cross-out',
      name: 'Cross out one letter after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The hits take one walk. After that each letter left in the guess may have to look through the whole secret.',
      idea: [
        'That is how you would do it on paper. First compare the words place by place. Where the letters are equal, cross out both and count one hit.',
        'Then take each letter of the guess that is left and look for the same letter in the secret, among those not crossed out. If you find one, cross it out and count one more letter in a wrong place.',
      ],
      right: 'A letter of the secret is crossed out as soon as it is used, so it cannot count twice. The hits come first, because a letter in the right place must not be used up by another one before. For the rest it does not matter which of several equal letters is taken: one is gone either way.',
      use: 'With words of ordinary length, as in the game. For long rows of letters count instead.',
      views: { secret: { type: 'row', label: 'secret, crossed out when used' }, guess: { type: 'row', label: 'guess' } },
      *steps({ secret, guess }) {
        const n = secret.length, usedS = new Set(), usedG = new Set()
        let right = 0, wrong = 0
        const draw = (at, say, i, tone, vars = {}) => ({ at, say, vars: { right, wrong, ...vars }, secret: { cells: secret, at: tone.j === undefined ? {} : { j: tone.j }, tone: { ...tone.secret, gone: [...usedS].filter((x) => !Object.values(tone.secret ?? {}).flat().includes(x)) } }, guess: { cells: guess, at: i === undefined ? {} : { i }, tone: { ...tone.guess, gone: [...usedG].filter((x) => !Object.values(tone.guess ?? {}).flat().includes(x)) } } })
        yield draw('begin', 'First walk: look for letters in the right place.', undefined, {})
        for (let i = 0; i < n; i++) {
          const hit = secret[i] === guess[i]
          if (hit) { right++; usedS.add(i); usedG.add(i) }
          yield draw(hit ? ['compare', 'hit'] : 'compare', hit ? `Place ${i}: ${guess[i]} in both words. One more in the right place. Cross out both.` : `Place ${i}: ${secret[i]} in the secret, ${guess[i]} in the guess. No hit.`, i, { secret: { [hit ? 'good' : 'now']: [i] }, guess: { [hit ? 'good' : 'now']: [i] } })
        }
        for (let i = 0; i < n; i++) {
          if (usedG.has(i)) continue
          const j = range(0, n).find((x) => secret[x] === guess[i] && !usedS.has(x))
          if (j === undefined) {
            yield draw('search', `Second walk, place ${i}: no ${guess[i]} is free in the secret. This letter gets nothing.`, i, { guess: { bad: [i] } })
            continue
          }
          usedS.add(j)
          wrong++
          yield draw(['search', 'found'], `Second walk, place ${i}: ${guess[i]} is still free in the secret, at place ${j}. One more in a wrong place. Cross it out.`, i, { secret: { pair: [j] }, guess: { pair: [i] }, j })
        }
        yield draw('end', `${right} in the right place, ${wrong} in a wrong one.`, undefined, {})
        return [right, wrong]
      },
      code: {
        python: `
def rate_guess(secret, guess):
    free = list(secret)                  #@ begin
    rest = []
    right = wrong = 0                    #@ begin
    for i in range(len(guess)):
        if secret[i] == guess[i]:        #@ compare
            right += 1                   #@ hit
            free[i] = ""                 #@ hit
        else:
            rest.append(guess[i])
    for letter in rest:
        if letter in free:               #@ search
            free[free.index(letter)] = ""   #@ found
            wrong += 1                   #@ found
    return [right, wrong]                #@ end
`,
        js: `
function rateGuess(secret, guess) {
  const free = [...secret], rest = [];   //@ begin
  let right = 0, wrong = 0;              //@ begin
  for (let i = 0; i < guess.length; i++) {
    if (secret[i] === guess[i]) {        //@ compare
      right++;                           //@ hit
      free[i] = '';                      //@ hit
    } else {
      rest.push(guess[i]);
    }
  }
  for (const letter of rest) {
    const j = free.indexOf(letter);      //@ search
    if (j >= 0) {
      free[j] = '';                      //@ found
      wrong++;                           //@ found
    }
  }
  return [right, wrong];                 //@ end
}
`,
        java: `
class Solution {
  static int[] rateGuess(String secret, String guess) {
    StringBuilder free = new StringBuilder(secret);   //@ begin
    StringBuilder rest = new StringBuilder();
    int right = 0, wrong = 0;            //@ begin
    for (int i = 0; i < guess.length(); i++) {
      if (secret.charAt(i) == guess.charAt(i)) {   //@ compare
        right++;                         //@ hit
        free.setCharAt(i, '-');          //@ hit
      } else {
        rest.append(guess.charAt(i));
      }
    }
    for (int i = 0; i < rest.length(); i++) {
      String letter = rest.substring(i, i + 1);
      int j = free.indexOf(letter);      //@ search
      if (j >= 0) {
        free.setCharAt(j, '-');          //@ found
        wrong++;                         //@ found
      }
    }
    return new int[] {right, wrong};     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> rateGuess(const string& secret, const string& guess) {
  string free = secret, rest;            //@ begin
  int right = 0, wrong = 0;              //@ begin
  for (size_t i = 0; i < guess.size(); i++) {
    if (secret[i] == guess[i]) {         //@ compare
      right++;                           //@ hit
      free[i] = '-';                     //@ hit
    } else {
      rest += guess[i];
    }
  }
  for (char letter : rest) {
    size_t j = free.find(letter);        //@ search
    if (j != string::npos) {
      free[j] = '-';                     //@ found
      wrong++;                           //@ found
    }
  }
  return {right, wrong};                 //@ end
}
`,
      },
    },
    {
      id: 'count-the-rest',
      name: 'Count what is left over in both words',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over both words, then one look at each of the 26 letters.',
      idea: [
        'Once the hits are gone, the places do not matter any more. A letter left in the guess is in a wrong place as soon as the secret has one of its kind left over.',
        'So only count. In the walk, equal letters add one to `right`. Otherwise the letter of the secret goes into one count and the letter of the guess into another.',
        'If 3 e are left in the secret and 2 in the guess, two pairs can be made. Always the smaller of the two numbers. Add these up over all letters.',
      ],
      right: 'Letters of different kinds never use up each other, so each kind can be looked at alone. With s left in the secret and g in the guess, no more than s and no more than g pairs are possible, and the smaller number can always be reached. The hits are not in the counts, so none of them is counted a second time.',
      use: 'The usual way. It is easy to explain and works for words of any length.',
      views: { secret: { type: 'row', label: 'secret' }, guess: { type: 'row', label: 'guess' }, left: { type: 'map', label: 'left over in the secret' }, over: { type: 'map', label: 'left over in the guess' } },
      *steps({ secret, guess }) {
        const n = secret.length, inSecret = new Map(), inGuess = new Map(), hits = []
        let right = 0, wrong = 0
        const add = (map, c) => map.set(c, (map.get(c) ?? 0) + 1)
        const draw = (at, say, i, now, tones = {}) => ({ at, say, vars: { right, wrong }, secret: { cells: secret, at: i === undefined ? {} : { i }, tone: { good: hits, now } }, guess: { cells: guess, tone: { good: hits, now } }, left: { pairs: inSecret, tone: tones.left ?? {} }, over: { pairs: inGuess, tone: tones.over ?? {} } })
        yield draw('begin', 'Nothing is counted yet.', undefined, [])
        for (let i = 0; i < n; i++) {
          if (secret[i] === guess[i]) {
            right++
            hits.push(i)
            yield draw('hit', `Place ${i}: ${guess[i]} in both words, a letter in the right place. It is not left over.`, i, [])
          } else {
            add(inSecret, secret[i])
            add(inGuess, guess[i])
            yield draw('rest', `Place ${i}: ${secret[i]} is left over in the secret and ${guess[i]} in the guess. Count both.`, i, [i], { left: { now: [secret[i]] }, over: { now: [guess[i]] } })
          }
        }
        for (const [c, g] of inGuess) {
          const s = inSecret.get(c) ?? 0, pairs = Math.min(s, g)
          wrong += pairs
          yield draw('pair', s ? `${c}: ${s} left in the secret, ${g} in the guess. The smaller number counts: ${pairs} more in a wrong place.` : `${c}: none is left in the secret. Nothing to add.`, undefined, [], { left: s ? { good: [c] } : {}, over: { [s ? 'good' : 'bad']: [c] } })
        }
        yield draw('end', `${right} in the right place, ${wrong} in a wrong one.`, undefined, [])
        return [right, wrong]
      },
      code: {
        python: `
def rate_guess(secret, guess):
    in_secret, in_guess = {}, {}         #@ begin
    right = wrong = 0                    #@ begin
    for s, g in zip(secret, guess):
        if s == g:
            right += 1                   #@ hit
        else:
            in_secret[s] = in_secret.get(s, 0) + 1   #@ rest
            in_guess[g] = in_guess.get(g, 0) + 1     #@ rest
    for letter, many in in_guess.items():
        wrong += min(many, in_secret.get(letter, 0))   #@ pair
    return [right, wrong]                #@ end
`,
        js: `
function rateGuess(secret, guess) {
  const inSecret = {}, inGuess = {};     //@ begin
  let right = 0, wrong = 0;              //@ begin
  for (let i = 0; i < secret.length; i++) {
    const s = secret[i], g = guess[i];
    if (s === g) {
      right++;                           //@ hit
    } else {
      inSecret[s] = (inSecret[s] ?? 0) + 1;   //@ rest
      inGuess[g] = (inGuess[g] ?? 0) + 1;     //@ rest
    }
  }
  for (const letter in inGuess) {
    const s = inSecret[letter] ?? 0;
    wrong += Math.min(s, inGuess[letter]);   //@ pair
  }
  return [right, wrong];                 //@ end
}
`,
        java: `
class Solution {
  static int[] rateGuess(String secret, String guess) {
    int[] inSecret = new int[26], inGuess = new int[26];   //@ begin
    int right = 0, wrong = 0;            //@ begin
    for (int i = 0; i < secret.length(); i++) {
      char s = secret.charAt(i), g = guess.charAt(i);
      if (s == g) {
        right++;                         //@ hit
      } else {
        inSecret[s - 'a']++;             //@ rest
        inGuess[g - 'a']++;              //@ rest
      }
    }
    for (int c = 0; c < 26; c++) {
      wrong += Math.min(inSecret[c], inGuess[c]);   //@ pair
    }
    return new int[] {right, wrong};     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> rateGuess(const string& secret, const string& guess) {
  vector<int> inSecret(26), inGuess(26);   //@ begin
  int right = 0, wrong = 0;              //@ begin
  for (size_t i = 0; i < secret.size(); i++) {
    char s = secret[i], g = guess[i];
    if (s == g) {
      right++;                           //@ hit
    } else {
      inSecret[s - 'a']++;               //@ rest
      inGuess[g - 'a']++;                //@ rest
    }
  }
  for (int c = 0; c < 26; c++) {
    wrong += min(inSecret[c], inGuess[c]);   //@ pair
  }
  return {right, wrong};                 //@ end
}
`,
      },
    },
    {
      id: 'one-balance',
      name: 'One walk with one balance for each letter',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with two updates at each place, and one list with 26 numbers. No second pass.',
      idea: [
        'Keep one number for each letter: `balance`. A letter left over in the secret adds one, a letter left over in the guess takes one off. Above zero means that the secret has some to give, below zero that the guess is waiting for some.',
        'Now a pair is noticed at the moment when its second half comes. If the letter of the secret meets a balance below zero, a letter of the guess was waiting for it. If the letter of the guess meets a balance above zero, one of the secret was free.',
      ],
      right: 'For each letter the balance is what the secret had so far minus what the guess had. If both had some, each new one that brings the balance closer to zero closes exactly one pair. So the closed pairs are always the smaller of the two numbers, the same as with two counts, and they are known after every single place.',
      use: 'When the letters arrive one by one and the numbers are wanted at any time.',
      views: { secret: { type: 'row', label: 'secret' }, guess: { type: 'row', label: 'guess' }, balance: { type: 'map', label: 'balance: secret +1, guess −1' } },
      *steps({ secret, guess }) {
        const n = secret.length, balance = new Map(), hits = []
        let right = 0, wrong = 0
        const signed = () => [...balance].map(([c, b]) => [c, b])
        const draw = (at, say, i, tone = {}, now = {}) => ({ at, say, vars: { right, wrong }, secret: { cells: secret, at: i === undefined ? {} : { i }, tone: { good: hits, ...now.secret } }, guess: { cells: guess, tone: { good: hits, ...now.guess } }, balance: { pairs: signed(), tone } })
        yield draw('begin', 'All balances are 0, so none is written down yet.')
        for (let i = 0; i < n; i++) {
          const s = secret[i], g = guess[i]
          if (s === g) {
            right++
            hits.push(i)
            yield draw('hit', `Place ${i}: ${g} in both words, a letter in the right place. The balance stays as it is.`, i)
            continue
          }
          const bs = balance.get(s) ?? 0, bg = balance.get(g) ?? 0
          if (bs < 0) wrong++
          if (bg > 0) wrong++
          balance.set(s, bs + 1)
          balance.set(g, bg - 1)
          const first = bs < 0 ? `${s} in the secret: the guess was waiting for one, that is a pair.` : `${s} in the secret: one to give.`
          const second = bg > 0 ? `${g} in the guess: the secret had one free, that is a pair.` : `${g} in the guess: it waits for one.`
          yield draw(['secret', 'guess', 'note'], `Place ${i}. ${first} ${second}`, i, { good: [...(bs < 0 ? [s] : []), ...(bg > 0 ? [g] : [])], now: [...(bs < 0 ? [] : [s]), ...(bg > 0 ? [] : [g])] }, { secret: { [bs < 0 ? 'pair' : 'now']: [i] }, guess: { [bg > 0 ? 'pair' : 'now']: [i] } })
        }
        yield draw('end', `${right} in the right place, ${wrong} in a wrong one. A letter whose balance is not 0 now has found no partner.`)
        return [right, wrong]
      },
      code: {
        python: `
from string import ascii_lowercase

def rate_guess(secret, guess):
    balance = dict.fromkeys(ascii_lowercase, 0)   #@ begin
    right = wrong = 0                    #@ begin
    for s, g in zip(secret, guess):
        if s == g:
            right += 1                   #@ hit
            continue
        wrong += balance[s] < 0          #@ secret
        wrong += balance[g] > 0          #@ guess
        balance[s] += 1                  #@ note
        balance[g] -= 1                  #@ note
    return [right, wrong]                #@ end
`,
        js: `
function rateGuess(secret, guess) {
  const balance = Array(26).fill(0);     //@ begin
  let right = 0, wrong = 0;              //@ begin
  for (let i = 0; i < secret.length; i++) {
    const s = secret.charCodeAt(i) - 97, g = guess.charCodeAt(i) - 97;
    if (s === g) {
      right++;                           //@ hit
      continue;
    }
    if (balance[s] < 0) wrong++;         //@ secret
    if (balance[g] > 0) wrong++;         //@ guess
    balance[s]++;                        //@ note
    balance[g]--;                        //@ note
  }
  return [right, wrong];                 //@ end
}
`,
        java: `
class Solution {
  static int[] rateGuess(String secret, String guess) {
    int[] balance = new int[26];         //@ begin
    int right = 0, wrong = 0;            //@ begin
    for (int i = 0; i < secret.length(); i++) {
      int s = secret.charAt(i) - 'a', g = guess.charAt(i) - 'a';
      if (s == g) {
        right++;                         //@ hit
        continue;
      }
      if (balance[s] < 0) wrong++;       //@ secret
      if (balance[g] > 0) wrong++;       //@ guess
      balance[s]++;                      //@ note
      balance[g]--;                      //@ note
    }
    return new int[] {right, wrong};     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> rateGuess(const string& secret, const string& guess) {
  vector<int> balance(26);               //@ begin
  int right = 0, wrong = 0;              //@ begin
  for (size_t i = 0; i < secret.size(); i++) {
    int s = secret[i] - 'a', g = guess[i] - 'a';
    if (s == g) {
      right++;                           //@ hit
      continue;
    }
    if (balance[s] < 0) wrong++;         //@ secret
    if (balance[g] > 0) wrong++;         //@ guess
    balance[s]++;                        //@ note
    balance[g]--;                        //@ note
  }
  return {right, wrong};                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every letter that occurs somewhere in the secret',
      js: `
function rateGuess(secret, guess) {
  let right = 0, wrong = 0;
  for (let i = 0; i < guess.length; i++) {
    if (secret[i] === guess[i]) right++;
    else if (secret.includes(guess[i])) wrong++;
  }
  return [right, wrong];
}
`,
    },
    {
      name: 'Uses up letters before all hits are known',
      js: `
function rateGuess(secret, guess) {
  const free = [...secret];
  let right = 0, wrong = 0;
  for (let i = 0; i < guess.length; i++) {
    const j = free[i] === guess[i] ? i : free.indexOf(guess[i]);
    if (j < 0) continue;
    if (j === i) right++;
    else wrong++;
    free[j] = '';
  }
  return [right, wrong];
}
`,
    },
    {
      name: 'Counts the hits a second time among the wrong places',
      js: `
function rateGuess(secret, guess) {
  const many = {};
  let right = 0, wrong = 0;
  for (const c of secret) many[c] = (many[c] ?? 0) + 1;
  for (let i = 0; i < guess.length; i++) {
    if (secret[i] === guess[i]) right++;
    if (many[guess[i]] > 0) { wrong++; many[guess[i]]--; }
  }
  return [right, wrong];
}
`,
    },
    {
      name: 'Counts each kind of letter only once',
      js: `
function rateGuess(secret, guess) {
  const left = new Set(), over = new Set();
  let right = 0, wrong = 0;
  for (let i = 0; i < guess.length; i++) {
    if (secret[i] === guess[i]) right++;
    else { left.add(secret[i]); over.add(guess[i]); }
  }
  for (const c of over) if (left.has(c)) wrong++;
  return [right, wrong];
}
`,
    },
  ],
  mistakes: [
    { title: 'Only asking whether the letter occurs', text: 'A guess with four e would get four points for a single e in the secret. Each letter of the secret can be used once, so it has to be crossed out or counted down.', wrong: 'Counts every letter that occurs somewhere in the secret', shows: { secret: 'abc', guess: 'cca' } },
    { title: 'Giving away a letter too early', text: 'If you go through the guess once and take any free letter, an early letter can use up the one that a later letter would hit exactly. The hits have to be known first.', wrong: 'Uses up letters before all hits are known', shows: { secret: 'xxa', guess: 'aya' } },
    { title: 'Counting a hit in both numbers', text: 'The second number stands for the other letters only. Leave the hits out of the counts, or take them off at the end.', wrong: 'Counts the hits a second time among the wrong places', shows: { secret: 'ab', guess: 'ac' } },
    { title: 'Forgetting that a letter can be left over twice', text: 'If two e are left in both words, two letters are in a wrong place, not one. A set is not enough here, you need numbers.', wrong: 'Counts each kind of letter only once', shows: { secret: 'eeaa', guess: 'aaee' } },
  ],
  questions: [
    { q: 'Why does it not matter which of two equal letters is crossed out?', a: 'Because the answer is only a number. If two o are free in the secret, one is left after either choice. It would only matter if one of them could still become a hit, and all hits are done by then.' },
    { q: 'Can I get the second number without looking at the hits first?', a: 'Yes. Count all letters of both words and add up the smaller numbers. That is hits and wrong places together. Take the hits off, and the wrong places remain.' },
    { q: 'What is the difference to the first two ways when words are short?', a: 'None that you could measure. With five letters, crossing out takes at most 25 looks. The counting ways pay off for long rows, for example when you compare two long lists of colours.' },
    { q: 'How would a program guess the word?', a: 'It keeps all words that are still possible. After each answer it rates every one of them against the guess and drops those that would have got another answer. So this function is called again and again.' },
  ],
  related: ['build-a-word-from-given-letters', 'same-letters-in-another-order', 'letters-that-map-one-to-one', 'values-in-both-lists'],
}
