const isLetter = (c) => /[a-zA-Z]/.test(c)
const placesOf = (text, test) => [...text].map((_, i) => i).filter((i) => test(text[i]))
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const BANNER = { type: 'row', label: 'banner' }

// Two usual mistakes differ only in what they take for a letter. This is what they share
const swapAll = (test) => `
function turnLetters(banner) {
  const isLetter = (c) => ${test};
  const signs = [...banner];
  let left = 0, right = signs.length - 1;
  while (left < right) {
    if (!isLetter(signs[left])) left++;
    else if (!isLetter(signs[right])) right--;
    else {
      [signs[left], signs[right]] = [signs[right], signs[left]];
      left++;
      right--;
    }
  }
  return signs.join('');
}
`

export default {
  rank: 3003,
  title: 'Turn round only the letters',
  also: ['reverse only letters', 'reverse letters and keep special characters in place', 'reverse a string without the signs'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'two-pointers': 'from-both-ends', strings: 'rearrange-letters' },
  tags: ['two pointers', 'stack'],
  topics: ['arrays'],
  about: 'The letters of a banner hang in the wrong order. Turn them round, while stars and digits stay where they are painted.',

  task: [
    'Letters hang on the hooks of a `banner`. Between them stars, dashes, digits and other signs are painted on the cloth, and a space is bare cloth. Whoever put the letters up began at the wrong end, so the last letter hangs first.',
    'Return the text of the banner after the order of the letters has been turned round. Everything that is not a letter stays at its place. Small and capital letters both hang on hooks, and a capital letter stays one wherever it goes.',
  ],
  call: {
    name: 'turnLetters',
    takes: { banner: { type: 'string', label: 'Banner', letters: 'a-zA-Z0-9 .,:*_-', lettersSay: 'only letters from a to z and A to Z, digits, spaces and the signs . , : * _ -', least: 1, upTo: 200000, most: 10 } },
    gives: 'string',
  },
  examples: [
    { in: { banner: 'eti*k-aylF' }, out: 'Fly*a-kite', why: 'The letters are e, t, i, k, a, y, l and F. They go back in from the last to the first, and the star and the dash stay.' },
    { in: { banner: 'oN.3' }, out: 'No.3', why: 'The two letters change places. N stays a capital letter, and the 3 is painted, so it does not move.' },
    { in: { banner: '*7*' }, out: '*7*', why: 'There is no letter, so nothing moves.' },
  ],
  limits: [
    { is: '1 to 200,000 letters and signs', so: 'One walk over the text is enough. Cutting letters out and putting them in elsewhere copies the rest of the text each time.' },
    { is: 'Letters, digits, spaces and the signs . , : * _ -', met: ({ banner }) => ['.', ',', ':', '*', '_', '-', ' ', '7', 'b', 'A'].every((c) => banner.includes(c)), so: 'In the order of the computer the sign _ stands between Z and a. A test from A to z would take it for a letter.' },
  ],
  hints: [
    'Forget the signs for a moment. Where does the first letter have to go, and which one comes to its place?',
    'The first and the last letter change places, then the second and the last but one. Walk towards each other from both ends of the text.',
    'What should a pointer do when it stands at a painted sign? The other one has nothing to do with that, so it waits.',
  ],
  asks: {
    views: { banner: BANNER },
    *steps({ banner }) {
      const letters = placesOf(banner, isLetter), signs = placesOf(banner, (c) => !isLetter(c))
      yield { say: 'The banner as it hangs now: eight letters, with a star and a dash painted between them.', banner: { cells: [...banner], tone: { now: letters, gone: signs } } }
      yield { say: 'Turning everything round would move the star and the dash too. They are painted, so that is wrong.', banner: { cells: [...banner].reverse(), tone: { bad: signs.map((i) => banner.length - 1 - i) } } }
      yield { say: 'The letters go from hook to hook. F comes first now, then l and y, and so on.', banner: { cells: [...'Fly*a-kite'], tone: { good: letters, gone: signs } } }
      yield { say: 'The star and the dash are where they were. Return Fly*a-kite.', banner: { cells: [...'Fly*a-kite'], tone: { good: letters, pair: signs } } }
    },
  },
  hidden: [
    { name: 'One letter alone', in: { banner: 'q' }, breaks: 'Code that builds its answer only from swapped pairs. Here there is no pair, and the single letter has to come back.' },
    { name: 'Signs only', in: { banner: '5*-' }, breaks: 'Looking for the next letter without a look at the other pointer. There is none, so the pointers pass each other and swap two signs.', catches: ['Swaps again after the pointers have met'] },
    { name: 'Two signs in the middle', in: { banner: 'a.:b' }, breaks: 'Moving over the signs until the next letter comes. Both pointers jump past each other, and a and b are swapped back.', catches: ['Swaps again after the pointers have met', 'Turns the signs round too'] },
    { name: 'Signs at the front', in: { banner: '**go' }, breaks: 'Moving both pointers on when one of them stands at a sign. Then g and o never meet.', catches: ['Moves both pointers on in every round', 'Turns the signs round too'] },
    { name: 'Two words', in: { banner: 'sun up' }, breaks: 'Turning each word round by itself. The letters of the whole banner are one row, and the space does not cut it.', catches: ['Turns each word by itself'] },
    { name: 'A digit between letters', in: { banner: 'm4no' }, breaks: 'A ready-made test for letters or digits. The 4 is painted and has to stay in the second place.', catches: ['Takes digits for letters'] },
    { name: 'The sign between Z and a', in: { banner: 'x_yz' }, breaks: 'A test from A to z in one go. The sign _ lies between the capital and the small letters and would be moved.', catches: ['Tests from A to z in one go'] },
    { name: 'Capital letters', in: { banner: 'dRAw' }, breaks: 'Asking only for a to z. Then R and A count as painted signs and stay, and the answer is wRAd.', catches: ['Knows small letters only'] },
    { name: 'Nothing painted at all', in: { banner: 'reward' }, breaks: 'A loop that stops one pair too early. All three pairs have to be swapped, also the two letters in the middle.' },
    { name: 'Every kind of sign', in: { banner: 'Ab. c,7:*_-d' }, breaks: 'A list of signs in which one is missing. It is safer to ask whether something is a letter than whether it is a sign.', catches: ['Takes digits for letters', 'Tests from A to z in one go', 'Turns the signs round too'] },
    { name: 'Largest size, letters at the two ends', size: 200000, make: (r, n) => ({ banner: `a${'*'.repeat(n - 2)}b` }), want: ({ banner }) => `b${banner.slice(1, -1)}a`, breaks: 'Passing each other on the long way through the signs. Then the only two letters are swapped twice and hang as before.', catches: ['Swaps again after the pointers have met', 'Turns each word by itself'] },
    { name: 'Largest size, a sign after each letter', size: 200000, make: (r, n) => ({ banner: r.word(n, 'abcdefghijklmnopqrstuvwxyzABCXYZ').replace(/(.)./g, '$1-') }), breaks: 'Cutting 100,000 letters out of the text one by one. Each time the rest is copied, 10 billion signs and more.', catches: ['Turns the signs round too'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the next letter from the edge of the text again after every swap. The pointers have to stay where they are.', catches: ['Moves both pointers on in every round'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ banner: r.word(n, 'abcdeABCDE*-_.37') }),
  worst: (n) => ({ banner: 'abcdefg*'.repeat(Math.ceil(n / 8)).slice(0, n) }),

  approaches: [
    {
      id: 'take-down-put-back',
      name: 'Take all letters down, put them back up',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over the text, one to take the letters down and one to build the answer. The letters in your hand are a second list of up to n entries.',
      idea: [
        'Take the letters down from left to right and lay each one on top of a pile. The signs stay on the cloth.',
        'Then go along the banner from the left once more. At each hook hang the letter from the top of the pile, and leave every painted sign as it is.',
      ],
      right: 'The pile gives back first what was laid on it last. So the first hook gets the last letter, the second hook the last but one, and that is the order turned round. There are as many hooks as letters, so the pile is empty exactly at the last hook.',
      use: 'Short to write and hard to get wrong. Good when a second list does not matter.',
      views: { banner: BANNER, letters: { type: 'row', label: 'letters, the top of the pile is on the right', index: false }, result: { type: 'row', label: 'result' } },
      *steps({ banner }) {
        const cells = [...banner], letters = cells.filter(isLetter), result = [], blank = () => cells.map((_, i) => result[i] ?? '')
        yield { at: 'take', say: letters.length ? `Take the letters down one by one. ${letters.at(-1)} comes last, so it lies on top.` : 'There is no letter to take down.', vars: {}, banner: { cells, tone: { now: placesOf(banner, isLetter) } }, letters: { cells: [...letters] }, result: { cells: blank() } }
        for (let i = 0; i < cells.length;) {
          const hook = isLetter(cells[i])
          let end = i
          while (end < cells.length && isLetter(cells[end]) === hook) end++
          const places = cells.map((_, k) => k).slice(i, end), put = places.map((k) => (hook ? letters.pop() : cells[k]))
          result.push(...put)
          yield { at: hook ? 'back' : 'stay', say: hook ? `${put.length > 1 ? `${put.length} hooks` : 'One hook'}: hang up ${list(put)} from the top of the pile.` : `${put.length > 1 ? `${list(put)} are` : `${put[0] === ' ' ? 'A space' : put[0]} is`} painted and ${put.length > 1 ? 'stay' : 'stays'}.`, banner: { cells, tone: { now: places } }, letters: { cells: [...letters] }, result: { cells: blank(), tone: { [hook ? 'good' : 'kept']: places } } }
          i = end
        }
        yield { at: 'end', say: 'The pile is empty and the end of the banner is reached. Put the result together as a text.', banner: { cells, tone: {} }, letters: { cells: [] }, result: { cells: blank() } }
        return result.join('')
      },
      code: {
        python: `
def turn_letters(banner):
    letters = [c for c in banner if c.isalpha()]          #@ take
    result = []                                           #@ take
    for c in banner:
        if c.isalpha():
            result.append(letters.pop())                  #@ back
        else:
            result.append(c)                              #@ stay
    return "".join(result)                                #@ end
`,
        js: `
function turnLetters(banner) {
  const isLetter = (c) => /[a-zA-Z]/.test(c);
  const letters = [...banner].filter(isLetter);           //@ take
  const result = [];                                      //@ take
  for (const c of banner) {
    if (isLetter(c)) result.push(letters.pop());          //@ back
    else result.push(c);                                  //@ stay
  }
  return result.join('');                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String turnLetters(String banner) {
    Deque<Character> letters = new ArrayDeque<>();        //@ take
    for (char c : banner.toCharArray()) {
      if (Character.isLetter(c)) letters.push(c);         //@ take
    }
    StringBuilder result = new StringBuilder();           //@ take
    for (char c : banner.toCharArray()) {
      if (Character.isLetter(c)) result.append(letters.pop());  //@ back
      else result.append(c);                              //@ stay
    }
    return result.toString();                             //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
using namespace std;

string turnLetters(const string& banner) {
  string letters, result;                                 //@ take
  for (char c : banner) {
    if (isalpha(c)) letters.push_back(c);                 //@ take
  }
  for (char c : banner) {
    if (isalpha(c)) {
      result.push_back(letters.back());                   //@ back
      letters.pop_back();                                 //@ back
    } else {
      result.push_back(c);                                //@ stay
    }
  }
  return result;                                          //@ end
}
`,
      },
    },
    {
      id: 'swap-from-both-ends',
      name: 'Swap the letters from both ends',
      time: 'O(n)', space: 'O(n)',
      cost: 'In each round one of the pointers moves, or both do, so there are less than n rounds. The list of signs is needed because a text cannot be changed in most languages. Nothing else is stored.',
      idea: [
        'Let `left` begin at the first place and `right` at the last one. If both stand at a letter, swap the two and move both inwards.',
        'If one of them stands at a painted sign, only this one moves on. The other one waits at its letter until it gets a partner.',
      ],
      right: 'Both pointers leave out nothing but signs. So when they stop at two letters, `left` has passed as many letters as `right` has. One is at the k-th letter from the front, the other at the k-th from the back, and these two are to change places. When the pointers meet, every letter has had its turn or is the one in the middle, which stays.',
      use: 'When you may change the list itself and do not want a second one. The same walk turns round any chosen part of a list.',
      views: { banner: BANNER },
      *steps({ banner }) {
        const signs = [...banner], done = []
        let left = 0, right = signs.length - 1
        const draw = (tone) => ({ cells: [...signs], at: { left, right }, tone })
        yield { at: 'begin', say: 'left stands at the first place, right at the last one.', vars: { left, right }, banner: draw({}) }
        while (left < right) {
          const a = left, b = right
          if (!isLetter(signs[left])) {
            left++
            yield { at: 'left', say: `${signs[a] === ' ' ? 'left stands at a space' : `left stands at ${signs[a]}, which is painted`}. It moves on, and right waits.`, vars: { left, right }, banner: draw({ kept: [...done], now: [a] }) }
          } else if (!isLetter(signs[right])) {
            right--
            yield { at: 'right', say: `${signs[b] === ' ' ? 'right stands at a space' : `right stands at ${signs[b]}, which is painted`}. It moves on, and left waits at ${signs[a]}.`, vars: { left, right }, banner: draw({ kept: [...done], now: [b] }) }
          } else {
            ;[signs[left], signs[right]] = [signs[right], signs[left]]
            left++; right--
            yield { at: 'swap', say: `Two letters: ${signs[b]} and ${signs[a]} change places, and both pointers move inwards.`, vars: { left, right }, banner: draw({ kept: [...done], pair: [a, b] }) }
            done.push(a, b)
          }
        }
        const middle = left === right && isLetter(signs[left])
        yield { at: 'end', say: `${left === right ? `Both stand at ${signs[left] === ' ' ? 'the same space' : signs[left]}. ${middle ? 'The letter in the middle stays.' : 'It is no letter, so nothing is left to do.'}` : 'The pointers have passed each other, so every pair is done.'} Return the text.`, vars: { left, right }, banner: { cells: [...signs], tone: { good: placesOf(signs.join(''), isLetter) } } }
        return signs.join('')
      },
      code: {
        python: `
def turn_letters(banner):
    signs = list(banner)                                  #@ begin
    left, right = 0, len(signs) - 1                       #@ begin
    while left < right:
        if not signs[left].isalpha():
            left += 1                                     #@ left
        elif not signs[right].isalpha():
            right -= 1                                    #@ right
        else:
            signs[left], signs[right] = signs[right], signs[left]  #@ swap
            left += 1                                     #@ swap
            right -= 1                                    #@ swap
    return "".join(signs)                                 #@ end
`,
        js: `
function turnLetters(banner) {
  const isLetter = (c) => /[a-zA-Z]/.test(c);
  const signs = [...banner];                              //@ begin
  let left = 0, right = signs.length - 1;                 //@ begin
  while (left < right) {
    if (!isLetter(signs[left])) {
      left++;                                             //@ left
    } else if (!isLetter(signs[right])) {
      right--;                                            //@ right
    } else {
      [signs[left], signs[right]] = [signs[right], signs[left]];  //@ swap
      left++;                                             //@ swap
      right--;                                            //@ swap
    }
  }
  return signs.join('');                                  //@ end
}
`,
        java: `
class Solution {
  static String turnLetters(String banner) {
    char[] signs = banner.toCharArray();                  //@ begin
    int left = 0, right = signs.length - 1;               //@ begin
    while (left < right) {
      if (!Character.isLetter(signs[left])) {
        left++;                                           //@ left
      } else if (!Character.isLetter(signs[right])) {
        right--;                                          //@ right
      } else {
        char c = signs[left];                             //@ swap
        signs[left++] = signs[right];                     //@ swap
        signs[right--] = c;                               //@ swap
      }
    }
    return new String(signs);                             //@ end
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <utility>
using namespace std;

string turnLetters(const string& banner) {
  string signs = banner;                                  //@ begin
  int left = 0, right = (int)signs.size() - 1;            //@ begin
  while (left < right) {
    if (!isalpha(signs[left])) {
      left++;                                             //@ left
    } else if (!isalpha(signs[right])) {
      right--;                                            //@ right
    } else {
      swap(signs[left++], signs[right--]);                //@ swap
    }
  }
  return signs;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Moves both pointers on in every round',
      js: `
function turnLetters(banner) {
  const isLetter = (c) => /[a-zA-Z]/.test(c);
  const signs = [...banner];
  for (let left = 0, right = signs.length - 1; left < right; left++, right--) {
    if (isLetter(signs[left]) && isLetter(signs[right])) {
      [signs[left], signs[right]] = [signs[right], signs[left]];
    }
  }
  return signs.join('');
}
`,
    },
    {
      name: 'Swaps again after the pointers have met',
      js: `
function turnLetters(banner) {
  const isLetter = (c) => /[a-zA-Z]/.test(c);
  const signs = [...banner];
  let left = 0, right = signs.length - 1;
  while (left < right) {
    while (left < signs.length - 1 && !isLetter(signs[left])) left++;
    while (right > 0 && !isLetter(signs[right])) right--;
    [signs[left], signs[right]] = [signs[right], signs[left]];
    left++;
    right--;
  }
  return signs.join('');
}
`,
    },
    {
      name: 'Turns the signs round too',
      js: `
function turnLetters(banner) {
  return [...banner].reverse().join('');
}
`,
    },
    {
      name: 'Turns each word by itself',
      js: `
function turnLetters(banner) {
  return banner.replace(/[a-zA-Z]+/g, (word) => [...word].reverse().join(''));
}
`,
    },
    { name: 'Takes digits for letters', js: swapAll('/[a-zA-Z0-9]/.test(c)') },
    { name: 'Tests from A to z in one go', js: swapAll("c >= 'A' && c <= 'z'") },
    { name: 'Knows small letters only', js: swapAll("c >= 'a' && c <= 'z'") },
  ],
  mistakes: [
    { title: 'Both pointers move in every round', text: 'In a plain reversal both pointers always move together. Here one of them may stand at a sign while the other has found a letter. If that letter is left behind, it never gets its partner.', wrong: 'Moves both pointers on in every round', shows: { banner: '-ab' } },
    { title: 'The pointers run past each other', text: 'With a loop that jumps to the next letter, the pointers can cross before the swap comes. Then two letters that are in order already are swapped back. Each of these inner loops has to ask for `left < right` as well.', wrong: 'Swaps again after the pointers have met', shows: { banner: 'u**v' } },
    { title: 'More than letters passes the test', text: 'Many languages have a ready test for letters or digits in one. It moves the painted digits too. Take the one that lets only letters through.', wrong: 'Takes digits for letters', shows: { banner: 'a1b2' } },
    { title: 'From A to z is not only letters', text: 'In the order of the computer six signs stand between Z and a, among them the low dash. Test the capital and the small letters in two ranges.', wrong: 'Tests from A to z in one go', shows: { banner: '_ok' } },
  ],
  questions: [
    { q: 'Can I do it without a second list?', a: 'In C++ you can change a text in place, so the two pointers need no extra memory if you get your own copy. In Python, Java and JavaScript a text cannot be changed. There you need one list of signs, but not a second one for the letters.' },
    { q: 'What about letters such as ä or é?', a: 'Here only a to z and A to Z occur. The tests `isalpha` in Python and `Character.isLetter` in Java know letters of other alphabets as well, the patterns in JavaScript and C++ do not. Write `/\\p{L}/u` in JavaScript if you need them.' },
    { q: 'What happens if I turn the letters round twice?', a: 'You get the first text back. The hooks are the same both times, and the order of the letters is turned and turned again. That is a quick test for your own code.' },
    { q: 'Does the same walk work for vowels only?', a: 'Yes. Nothing changes but the test that says what takes part. Everything that fails the test counts as painted, and the two pointers pass over it.' },
  ],
  related: ['reverse-a-list-in-place', 'is-a-sentence-a-palindrome', 'even-numbers-to-the-front', 'palindrome-after-one-deletion'],
}
