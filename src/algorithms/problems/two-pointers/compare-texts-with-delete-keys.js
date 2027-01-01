const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const shown = (text) => (text ? `“${text}”` : 'an empty text')

export default {
  rank: 692,
  title: 'Two texts typed with a delete key',
  also: ['backspace string compare', 'compare strings with backspaces', 'same text after deleting'],
  level: 'easy',
  sections: ['stacks-and-queues'],
  tags: ['two pointers', 'stack', 'simulation'],
  topics: ['stacks', 'arrays'],
  about: 'Every # in a row of keys deletes the letter before it. Do two such rows leave the same text on the screen?',

  task: [
    'An old terminal prints a record of every key that is pressed. A small letter goes onto the screen, and `#` is the delete key: it takes away the last letter on the screen. If the screen is empty, `#` does nothing.',
    'Two people were to type the same word. You get their records `first` and `second`, not what was on their screens. Return `true` if both ended with the same text, otherwise `false`. Two empty screens are the same text too.',
  ],
  call: {
    name: 'sameText',
    takes: {
      first: { type: 'string', label: 'First record', least: 0, upTo: 100000, most: 9, letters: 'a-z#', lettersSay: 'only small letters and #' },
      second: { type: 'string', label: 'Second record', least: 0, upTo: 100000, most: 9, letters: 'a-z#', lettersSay: 'only small letters and #' },
    },
    gives: 'bool',
  },
  examples: [
    { in: { first: 'cot##at', second: '#cab#t' }, out: true, why: 'Both screens show “cat”. The first person took away the t and the o, the second one the b. Their very first # came too early to delete anything.' },
    { in: { first: 'lamp#', second: 'lam#p' }, out: false, why: 'The same keys, but the # hits the p in one record and the m in the other. The screens show “lam” and “lap”.' },
    { in: { first: 'on##', second: 'x#' }, out: true, why: 'Both people took everything away again, so both screens are empty.' },
  ],
  limits: [
    { is: '0 to 100,000 keys in each record', so: 'Carrying out every delete on its own shifts the rest of the text up to 50,000 times. One walk is enough.' },
    { is: 'Only small letters and the sign #' },
  ],
  hints: [
    'Go through one record from the front. What do you have to remember so that # can take away the right letter?',
    'You can type both texts again and compare them. That stores two texts. Could you tell for a letter whether it stays, without storing anything?',
    'From the front you cannot know, because its # comes only later. Read from the back, and every # says at once: the next letter you meet is gone.',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first record' }, second: { type: 'row', label: 'second record' }, screens: { type: 'map', label: 'what the screens show' } },
    *steps({ first, second }) {
      yield { say: 'Two records of pressed keys. # is the delete key, everything else is a letter.', first: { cells: first }, second: { cells: second } }
      yield { say: 'In the first record two # stand behind each other. They take away the t and then the o.', first: { cells: first, tone: { now: [3, 4], bad: [1, 2], good: [0, 5, 6] } }, second: { cells: second }, screens: { pairs: [['first', 'cat']] } }
      yield { say: 'The second record begins with #. The screen is empty, so nothing happens. This # is not saved for later.', first: { cells: first }, second: { cells: second, tone: { now: [0] } } }
      yield { say: 'The other # takes away the b. What is left reads cat.', first: { cells: first }, second: { cells: second, tone: { gone: [0], now: [4], bad: [3], good: [1, 2, 5] } }, screens: { pairs: [['first', 'cat'], ['second', 'cat']] } }
      yield { say: 'The records differ, but both screens show the same. So the answer is true.', first: { cells: first, tone: { good: [0, 5, 6] } }, second: { cells: second, tone: { good: [1, 2, 5] } }, screens: { pairs: [['first', 'cat'], ['second', 'cat']], tone: { good: ['first', 'second'] } } }
    },
  },
  cases: [
    { name: 'No key was pressed', in: { first: '', second: '' } },
    { name: 'Only the delete key', in: { first: '###', second: '' } },
    { name: 'More deletes than letters', in: { first: 'ab###c', second: 'c' } },
    { name: 'One letter more at the front', in: { first: 'xab', second: 'ab' } },
    { name: 'They differ at the front only', in: { first: 'ba#c', second: 'ca#c' } },
    { name: 'A detour at the front', in: { first: 'x#ab', second: 'ab' } },
    { name: 'A delete between two deletes', in: { first: 'abc#d##', second: 'a' } },
    { name: 'One screen is empty', in: { first: 'a#', second: 'b' } },
    { name: 'The first key is a delete', in: { first: '#ab', second: 'b' } },
    { name: 'Two deletes, not one', in: { first: 'abc##', second: 'ab' } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n === undefined && r.chance(0.25)) return { first: r.word(r.int(0, 6), 'ab#'), second: r.word(r.int(0, 6), 'ab#') }
    const word = r.word(n === undefined ? r.int(1, 3) : Math.floor(n / 4), n === undefined ? 'ab' : 'abcdefgh')
    // Types the word with detours: letters that are taken away again right after
    const type = (text, most) => {
      let left = most - text.length, out = ''
      for (const c of text) {
        const k = Math.min(Math.floor(left / 2), r.chance(0.6) ? r.int(1, n === undefined ? 2 : 4) : 0)
        out += r.word(k, 'abc') + '#'.repeat(k) + c
        left -= 2 * k
      }
      return n === undefined ? out : '#'.repeat(left) + out
    }
    const at = r.int(0, word.length - 1), other = r.chance(0.55) ? word : `${word.slice(0, at)}${word[at] === 'a' ? 'b' : 'a'}${word.slice(at + 1)}`
    return { first: type(word, n ?? 7), second: type(other, n ?? 7) }
  },
  worst: (n) => ({ first: 'a'.repeat(Math.ceil(n / 2)) + '#'.repeat(Math.floor(n / 2)), second: 'b'.repeat(Math.ceil(n / 2)) + '#'.repeat(Math.floor(n / 2)) }),

  approaches: [
    {
      id: 'one-delete-at-a-time',
      name: 'Carry out one delete after another',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the length of a record. Each delete searches for the first # and writes the rest of the text anew. With n / 2 deletes that is n steps each time.',
      idea: ['Look for the first `#` in the record. Take it out together with the letter in front of it, and join what is left. Then look for the first `#` again.', 'If the `#` stands at the very front, there is no letter to take, so only the `#` goes. When no `#` is left, the record is the text on the screen.'],
      right: 'The first `#` has only letters before it, so the letter right in front of it was the last one on the screen at that moment. Taking out both leaves a record that leads to the same screen, and it has one `#` less. Repeat that, and in the end only the text is left.',
      use: 'For short texts, or by hand on paper. Each delete costs a walk through the text, and that adds up.',
      views: { record: { type: 'row', label: 'record' }, screens: { type: 'map', label: 'finished texts' } },
      *steps({ first, second }) {
        const screens = []
        for (const [name, keys] of [['first', first], ['second', second]]) {
          let text = keys
          yield { at: 'take', say: `Take the ${name} record. ${text.includes('#') ? 'Look for its first #.' : 'It has no #, so it is already the text.'}`, vars: {}, record: { cells: text }, screens: { pairs: [...screens] } }
          while (text.includes('#')) {
            const at = text.indexOf('#')
            yield { at: ['find', at ? 'delete' : 'empty'], say: at ? `The first # stands at place ${at}. It takes away the ${text[at - 1]} in front of it. Both go.` : 'The first # stands at the very front. There is nothing to take away, so only the # goes.', vars: { at }, record: { cells: text, tone: { now: [at], bad: at ? [at - 1] : [] } } }
            text = text.slice(0, Math.max(at - 1, 0)) + text.slice(at + 1)
          }
          screens.push([name, text || '(empty)'])
          yield { at: 'done', say: `No # is left. The ${name} screen shows ${shown(text)}.`, vars: {}, record: { cells: text, tone: { good: range(0, text.length) } }, screens: { pairs: [...screens] } }
        }
        const same = screens[0][1] === screens[1][1]
        yield { at: 'compare', say: `${same ? 'Both texts are the same' : 'The two texts differ'}, so the answer is ${same}.`, vars: {}, screens: { pairs: [...screens], tone: { [same ? 'good' : 'bad']: ['first', 'second'] } } }
        return same
      },
      code: {
        python: `
def screen(text):
    while "#" in text:
        at = text.index("#")                      #@ find
        if at == 0:
            text = text[1:]                       #@ empty
        else:
            text = text[:at - 1] + text[at + 1:]  #@ delete
    return text                                   #@ done

def same_text(first, second):
    a = screen(first)                             #@ take
    b = screen(second)                            #@ take
    return a == b                                 #@ compare
`,
        js: `
function screen(text) {
  let at = text.indexOf('#');                     //@ find
  while (at >= 0) {
    if (at === 0) text = text.slice(1);           //@ empty
    else text = text.slice(0, at - 1) + text.slice(at + 1);   //@ delete
    at = text.indexOf('#');                       //@ find
  }
  return text;                                    //@ done
}

function sameText(first, second) {
  const a = screen(first);                        //@ take
  const b = screen(second);                       //@ take
  return a === b;                                 //@ compare
}
`,
        java: `
class Solution {
  static String screen(String text) {
    int at = text.indexOf('#');                   //@ find
    while (at >= 0) {
      if (at == 0) text = text.substring(1);      //@ empty
      else text = text.substring(0, at - 1) + text.substring(at + 1);  //@ delete
      at = text.indexOf('#');                     //@ find
    }
    return text;                                  //@ done
  }

  static boolean sameText(String first, String second) {
    String a = screen(first);                     //@ take
    String b = screen(second);                    //@ take
    return a.equals(b);                           //@ compare
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string screen(string text) {
  size_t at = text.find('#');                     //@ find
  while (at != string::npos) {
    if (at == 0) text.erase(0, 1);                //@ empty
    else text.erase(at - 1, 2);                   //@ delete
    at = text.find('#');                          //@ find
  }
  return text;                                    //@ done
}

bool sameText(const string& first, const string& second) {
  string a = screen(first);                       //@ take
  string b = screen(second);                      //@ take
  return a == b;                                  //@ compare
}
`,
      },
    },
    {
      id: 'type-it-again',
      name: 'Type both texts again on a stack',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each key is looked at once and does one thing: it puts a letter on top or takes one off. The two screens may hold all n and m letters.',
      idea: ['The delete key always takes the letter that was typed last. That is what a stack does: the last one put on is the first one to go.', 'So replay the record. Put each letter on the stack, and at `#` take off the top one, if there is any. What lies on the stack at the end is the text on the screen.'],
      right: 'After every key the stack holds exactly what was on the screen at that moment: letters are added at the end, and `#` takes from the end. So the two stacks at the end are the two screens, and comparing them answers the question.',
      use: 'When you need the text itself afterwards. It also works while the keys are still coming in.',
      views: { record: { type: 'row', label: 'record' }, screen: { type: 'stack', label: 'screen' }, screens: { type: 'map', label: 'finished texts' } },
      *steps({ first, second }) {
        const screens = []
        for (const [name, keys] of [['first', first], ['second', second]]) {
          const screen = []
          yield { at: 'take', say: `Type the ${name} record again. The screen is empty at the start.`, vars: {}, record: { cells: keys }, screen: { cells: [] }, screens: { pairs: [...screens] } }
          for (const [i, key] of [...keys].entries()) {
            const top = screen.at(-1)
            let at, say
            if (key !== '#') { screen.push(key); at = 'put'; say = `${key} is a letter. It goes onto the screen.` }
            else if (screen.length) { screen.pop(); at = 'off'; say = `# takes away the last letter on the screen, the ${top}.` }
            else { at = 'none'; say = '# finds an empty screen, so nothing happens.' }
            yield { at, say, vars: {}, record: { cells: keys, at: { i }, tone: { gone: range(0, i), now: [i] } }, screen: { cells: [...screen], tone: key === '#' ? {} : { now: [screen.length - 1] } } }
          }
          screens.push([name, screen.join('') || '(empty)'])
          yield { at: 'done', say: `The ${name} record is through. The screen shows ${shown(screen.join(''))}.`, vars: {}, record: { cells: keys, tone: { gone: range(0, keys.length) } }, screen: { cells: [...screen], tone: { good: range(0, screen.length) } }, screens: { pairs: [...screens] } }
        }
        const same = screens[0][1] === screens[1][1]
        yield { at: 'compare', say: `${same ? 'Both texts are the same' : 'The two texts differ'}, so the answer is ${same}.`, vars: {}, screens: { pairs: [...screens], tone: { [same ? 'good' : 'bad']: ['first', 'second'] } } }
        return same
      },
      code: {
        python: `
def screen(keys):
    text = []
    for key in keys:
        if key != "#":
            text.append(key)          #@ put
        elif text:                    #@ none
            text.pop()                #@ off
    return text                       #@ done

def same_text(first, second):
    a = screen(first)                 #@ take
    b = screen(second)                #@ take
    return a == b                     #@ compare
`,
        js: `
function screen(keys) {
  const text = [];
  for (const key of keys) {
    if (key !== '#') {
      text.push(key);                 //@ put
    } else if (text.length > 0) {     //@ none
      text.pop();                     //@ off
    }
  }
  return text.join('');               //@ done
}

function sameText(first, second) {
  const a = screen(first);            //@ take
  const b = screen(second);           //@ take
  return a === b;                     //@ compare
}
`,
        java: `
class Solution {
  static String screen(String keys) {
    StringBuilder text = new StringBuilder();
    for (char key : keys.toCharArray()) {
      if (key != '#') {
        text.append(key);                    //@ put
      } else if (text.length() > 0) {        //@ none
        text.setLength(text.length() - 1);   //@ off
      }
    }
    return text.toString();                  //@ done
  }

  static boolean sameText(String first, String second) {
    String a = screen(first);                //@ take
    String b = screen(second);               //@ take
    return a.equals(b);                      //@ compare
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string screen(const string& keys) {
  string text;
  for (char key : keys) {
    if (key != '#') {
      text.push_back(key);            //@ put
    } else if (!text.empty()) {       //@ none
      text.pop_back();                //@ off
    }
  }
  return text;                        //@ done
}

bool sameText(const string& first, const string& second) {
  string a = screen(first);           //@ take
  string b = screen(second);          //@ take
  return a == b;                      //@ compare
}
`,
      },
    },
    {
      id: 'read-from-the-back',
      name: 'Read both records from the back',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'Each key is passed once, from right to left. Two places and one counter are all that is stored, however long the records are.',
      idea: [
        'From the front nobody knows whether a letter will stay, because the `#` that takes it comes later. From the back the `#` comes first. So count it in `skip`: that many letters still have to go.',
        'If you meet a letter while `skip` is above 0, it is gone, and `skip` goes down by one. If `skip` is 0, the letter was still on the screen at the end.',
        'Search the last remaining letter of both records and compare the two. If they are equal, search the next ones to the left. If they differ, or only one record has a letter left, the texts are not the same.',
      ],
      right: 'A `#` takes the nearest letter to its left that is still there. Going from right to left, that is the first letter that no other `#` has already claimed, and `skip` counts exactly these open claims. So the letters found with `skip` at 0 are the text on the screen, last letter first. Two texts are equal if they agree letter by letter from the back.',
      use: 'When memory counts, or when texts often differ near the end: then it stops after a few keys.',
      views: { first: { type: 'row', label: 'first record' }, second: { type: 'row', label: 'second record' } },
      *steps({ first, second }) {
        const all = { first, second }, at = { first: first.length - 1, second: second.length - 1 }, stays = { first: [], second: [] }, out = { first: [], second: [] }, held = { first: [], second: [] }
        let skip = 0
        const row = (name, tone = {}) => ({ cells: all[name], at: { [name === 'first' ? 'i' : 'j']: at[name] < 0 ? null : at[name] }, tone: { gone: out[name], pair: held[name], good: stays[name], ...tone } })
        const draw = (mark, say, name, tone) => ({ at: mark, say, vars: { skip }, first: row('first', name === 'first' || name === 'both' ? tone : {}), second: row('second', name === 'second' || name === 'both' ? tone : {}) })
        yield draw('begin', 'Begin at the last key of both records. From here every # is met before the letter it takes.')
        for (;;) {
          held.first = []
          held.second = []
          for (const name of ['first', 'second']) {
            const text = all[name]
            for (skip = 0; at[name] >= 0; at[name]--) {
              const i = at[name], key = text[i], further = [...text.slice(0, i)].filter((k) => k !== '#').length
              if (key === '#') { skip++; yield draw('key', `${name === 'first' ? 'First' : 'Second'} record: a #${!further ? ', but no letter stands left of it. Count it in skip all the same' : skip > further ? `. Now ${skip} letters would have to go, but only ${further} ${further === 1 ? 'stands' : 'stand'} further left. Count it in skip all the same` : skip === 1 ? '. The next letter to the left is gone. Count it in skip' : `. Now ${skip} letters to the left are gone. Count it in skip`}.`, name, { now: [i] }); out[name].push(i) }
              else if (skip) { skip--; yield draw('drop', `${name === 'first' ? 'First' : 'Second'} record: the ${key} has been deleted. ${skip ? `There is still ${skip} to skip.` : 'Now nothing is left to skip.'}`, name, { bad: [i] }); out[name].push(i) }
              else { yield draw('keep', `${name === 'first' ? 'First' : 'Second'} record: skip is 0, so the ${key} was still on the screen.`, name, { now: [i] }); held[name] = [i]; break }
            }
          }
          const a = first[at.first], b = second[at.second]
          if (a === undefined || b === undefined) {
            const same = a === b
            yield draw('end', same ? 'No letter is left in either record, and all pairs were equal. The answer is true.' : `The ${a === undefined ? 'first' : 'second'} record has no letter left, but the other one still shows ${a ?? b}. The answer is false.`, a === undefined ? 'second' : 'first', same ? {} : { bad: [a === undefined ? at.second : at.first] })
            return same
          }
          if (a !== b) { yield draw('differ', `The first screen has ${a} here, the second one ${b}. The answer is false.`, 'both'); return false }
          stays.first.push(at.first)
          stays.second.push(at.second)
          yield draw('same', `Both have ${a} at this place of the text. Go on to the left.`)
          at.first--; at.second--
        }
      },
      code: {
        python: `
def last_letter(keys, i):
    skip = 0
    while i >= 0:
        if keys[i] == "#":
            skip += 1                              #@ key
        elif skip > 0:
            skip -= 1                              #@ drop
        else:
            return i                               #@ keep
        i -= 1
    return -1

def same_text(first, second):
    i, j = len(first) - 1, len(second) - 1         #@ begin
    while True:
        i = last_letter(first, i)
        j = last_letter(second, j)
        if i < 0 or j < 0:
            return i == j                          #@ end
        if first[i] != second[j]:
            return False                           #@ differ
        i, j = i - 1, j - 1                        #@ same
`,
        js: `
function lastLetter(keys, i) {
  let skip = 0;
  for (; i >= 0; i--) {
    if (keys[i] === '#') skip++;                   //@ key
    else if (skip > 0) skip--;                     //@ drop
    else return i;                                 //@ keep
  }
  return -1;
}

function sameText(first, second) {
  let i = first.length - 1, j = second.length - 1; //@ begin
  while (true) {
    i = lastLetter(first, i);
    j = lastLetter(second, j);
    if (i < 0 || j < 0) return i === j;            //@ end
    if (first[i] !== second[j]) return false;      //@ differ
    i--; j--;                                      //@ same
  }
}
`,
        java: `
class Solution {
  static int lastLetter(String keys, int i) {
    int skip = 0;
    for (; i >= 0; i--) {
      if (keys.charAt(i) == '#') skip++;           //@ key
      else if (skip > 0) skip--;                   //@ drop
      else return i;                               //@ keep
    }
    return -1;
  }

  static boolean sameText(String first, String second) {
    int i = first.length() - 1;                    //@ begin
    int j = second.length() - 1;                   //@ begin
    while (true) {
      i = lastLetter(first, i);
      j = lastLetter(second, j);
      if (i < 0 || j < 0) return i == j;           //@ end
      if (first.charAt(i) != second.charAt(j)) return false;   //@ differ
      i--; j--;                                    //@ same
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int lastLetter(const string& keys, int i) {
  int skip = 0;
  for (; i >= 0; i--) {
    if (keys[i] == '#') skip++;                    //@ key
    else if (skip > 0) skip--;                     //@ drop
    else return i;                                 //@ keep
  }
  return -1;
}

bool sameText(const string& first, const string& second) {
  int i = (int)first.size() - 1;                   //@ begin
  int j = (int)second.size() - 1;                  //@ begin
  while (true) {
    i = lastLetter(first, i);
    j = lastLetter(second, j);
    if (i < 0 || j < 0) return i == j;             //@ end
    if (first[i] != second[j]) return false;       //@ differ
    i--; j--;                                      //@ same
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes out each letter with its # in a single pass',
      js: `
function sameText(first, second) {
  const screen = (keys) => keys.replace(/[a-z]#/g, '').replace(/#/g, '');
  return screen(first) === screen(second);
}
`,
    },
    {
      name: 'Saves up a # that finds an empty screen',
      js: `
function sameText(first, second) {
  const screen = (keys) => {
    const text = [];
    let owed = 0;
    for (const key of keys) {
      if (key === '#') { if (text.length) text.pop(); else owed++; }
      else if (owed) owed--;
      else text.push(key);
    }
    return text.join('');
  };
  return screen(first) === screen(second);
}
`,
    },
    {
      name: 'Jumps over one key at each # on the way back',
      js: `
function sameText(first, second) {
  const screen = (keys) => {
    const text = [];
    for (let i = keys.length - 1; i >= 0; i--) {
      if (keys[i] === '#') i--;
      else text.push(keys[i]);
    }
    return text.join('');
  };
  return screen(first) === screen(second);
}
`,
    },
    {
      name: 'Counts only how many letters are left',
      js: `
function sameText(first, second) {
  const left = (keys) => {
    let n = 0;
    for (const key of keys) n = key === '#' ? Math.max(0, n - 1) : n + 1;
    return n;
  };
  return left(first) === left(second);
}
`,
    },
  ],
  mistakes: [
    { title: 'Crossing out letter and # in one pass', text: 'A search and replace for “letter followed by #” finds each pair that stands side by side now. Behind two # in a row there is a second pair that only appears once the first one is gone.', wrong: 'Takes out each letter with its # in a single pass', shows: { first: 'hey##', second: 'h' } },
    { title: 'Letting an early # wait', text: 'On an empty screen the delete key does nothing at all. If you count it and take it from the next letter, that letter is missing in the end.', wrong: 'Saves up a # that finds an empty screen', shows: { first: '#go', second: 'go' } },
    { title: 'Jumping over a single key on the way back', text: 'Before a # there may be another #. Then two letters further to the left are gone. A counter keeps track of that, a jump over one key does not.', wrong: 'Jumps over one key at each # on the way back', shows: { first: 'up##', second: 'u#' } },
    { title: 'Comparing lengths', text: 'As many letters left does not mean the same letters. The number tells you only that two texts differ, never that they are the same.', wrong: 'Counts only how many letters are left', shows: { first: 'no#', second: 'on#' } },
    { title: 'Forgetting the rest of one record', text: 'When one record has no letter left, the other one may still have some, or only keys that delete each other. Search its next letter first and only then decide.' },
  ],
  questions: [
    { q: 'Why does reading from the back need no memory?', a: 'From the front a letter may be deleted much later, so you have to keep it. From the back its # has already gone by when you reach it. A counter is enough to know whether it stays.' },
    { q: 'What does a delete key on an empty screen mean for the counter?', a: 'Nothing special. Going to the left, such a # raises the counter too, but from it to the front there are fewer letters than #. So the walk ends with an open claim, and nobody asks for it.' },
    { q: 'Which way is better, the stack or the one from the back?', a: 'Both take one walk. The stack is easier to write and gives you the text itself. The walk from the back stores nothing and can stop at the first difference. In an interview it helps to know both.' },
    { q: 'Does it work with a key that restores the last deleted letter?', a: 'Not from the back, because then it matters what was deleted before. With two stacks it works: one for the screen and one for the letters that were taken away.' },
  ],
  related: ['undo-and-redo', 'remove-equal-neighbours', 'is-it-a-subsequence', 'palindrome-after-one-deletion'],
}
