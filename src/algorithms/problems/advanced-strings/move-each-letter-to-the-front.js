const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const BACKWARDS = [...ALPHABET].reverse().join('')
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const blanks = (places, n) => range(0, n).map((i) => places[i] ?? '')

export default {
  rank: 6005,
  title: 'Move each letter to the front',
  known: ['move-to-front transform'],
  also: ['mtf encoding', 'move to front coding'],
  level: 'easy',
  sections: ['linked-lists', 'hashing'],
  parts: { 'advanced-strings': 'first-tools', 'linked-lists': 'neighbours-that-change' },
  tags: ['simulation', 'linked list'],
  topics: ['linked-lists'],
  about: 'A box holds 26 letter stamps in a row, and the one you used goes back to the front. Where does each stamp lie when you need it?',

  task: [
    'In a box lie 26 rubber stamps in a row, one for each small letter, from a at the front to z at the back. You stamp a `text` letter by letter.',
    'For each letter you take its stamp out of the row, use it, and put it back at the very front. The stamps that lay before it move one place back. All others stay where they are.',
    'Return for each letter of the text the place at which its stamp lay when you reached for it. The front is place 0.',
  ],
  call: {
    name: 'stampPlaces',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { text: 'goggles' }, out: [6, 14, 1, 0, 12, 7, 18], why: 'The g lies at place 6 and the o at place 14. Then o is in front and g behind it, at place 1. Now g is in front, so the next g is at place 0. The l was at place 11 at first, and the o has moved in front of it.' },
    { in: { text: 'eeee' }, out: [4, 0, 0, 0], why: 'After the first time the e always lies in front.' },
    { in: { text: 'cab' }, out: [2, 1, 2], why: 'When c is in front, a has moved back to place 1. Then the row begins with a, c, b.' },
  ],
  limits: [
    { is: '1 to 50,000 letters', so: 'The row has only 26 stamps. So each letter costs at most 26 looks, however long the text is.' },
  ],
  hints: [
    'Play it with a real row: write down the alphabet and do what the task says for “cab”. When do you write down the place, before or after the move?',
    'You need to do three things with the row: find a letter, take it out, and put it in at the front. Which of them does a list in your language already have?',
    'Only the stamps before the one you take change their places, each by one. A chain of stamps that know their followers needs just three new links for that.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, box: { type: 'items', label: 'row of stamps, the front first' }, places: { type: 'row', label: 'places', index: false } },
    *steps({ text }) {
      const all = [6, 14, 1, 0, 12, 7, 18]
      const draw = (say, box, done, tone = {}, letter) => ({ say, text: { cells: text, tone: letter === undefined ? {} : { now: [letter] } }, box: { cells: [...box], tone }, places: { cells: blanks(all.slice(0, done), 7), tone: done ? { now: [done - 1] } : {} } })
      yield draw('The stamps lie from a to z. The text begins with g.', ALPHABET, 0, {}, 0)
      yield draw('The g lies at place 6, with a to f before it. Write down 6.', ALPHABET, 1, { now: [6] }, 0)
      yield draw('The g goes to the front, and a to f move one place back. The o still lies at place 14.', `gabcdef${ALPHABET.slice(7)}`, 2, { good: [0], now: [14] }, 1)
      yield draw('Now o is in front, and the g that comes next lies at place 1.', 'ogabcdefhijklmnpqrstuvwxyz', 3, { good: [0], now: [1] }, 2)
      yield draw('So it goes on, letter by letter. Return all seven places.', 'selgoabcdfhijkmnpqrtuvwxyz', 7, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'The last stamp', in: { text: 'z' }, breaks: 'Counting from 1. The z lies at place 25, because the front is place 0.' },
    { name: 'The same letter twice', in: { text: 'hh' }, breaks: 'Giving each letter a fixed number. The second h lies in front.', catches: ['Numbers the alphabet only once'] },
    { name: 'The front stamp moves back', in: { text: 'dab' }, breaks: 'Changing two stamps with each other. When d goes to the front, the a moves to place 1 and not to the gap at place 3.', catches: ['Swaps the stamp with the front one'] },
    { name: 'Two letters in turns', in: { text: 'bababa' }, breaks: 'Moving a stamp only when it is used for the first time. Here a and b change places with every letter, so each of them lies at place 1.', catches: ['Moves a stamp only the first time', 'Numbers the alphabet only once'] },
    { name: 'Always the first stamp', in: { text: 'aaa' }, breaks: 'Code that stumbles when the front stamp itself is taken. Nothing moves, and all places are 0.' },
    { name: 'A word with many letters', in: { text: 'wizardly' }, breaks: 'Moving too many stamps back. Only those before the stamp move, so the y still lies at place 24 at the end.', catches: ['Swaps the stamp with the front one'] },
    { name: '200 letters, four kinds', size: 200, make: (r, n) => ({ text: r.word(n, 'aemz') }), breaks: 'Every slip that adds up. The order of four letters changes again and again.', catches: ['Numbers the alphabet only once', 'Writes down the place after the move', 'Swaps the stamp with the front one', 'Moves a stamp only the first time'] },
    { name: 'Largest size, letters by chance', size: 50000, make: (r, n) => ({ text: r.word(n, ALPHABET) }), breaks: 'Any order that is wrong once. It would stay wrong for all letters behind it.', catches: ['Swaps the stamp with the front one', 'Moves a stamp only the first time'] },
    { name: 'Largest size, always the last stamp', size: 50000, make: (r, n) => ({ text: BACKWARDS.repeat(Math.ceil(n / 26)).slice(0, n) }), breaks: 'Nothing but slow code. Each letter was used longest ago, so its stamp lies at place 25 every time, and the whole row moves.', catches: ['Writes down the place after the move', 'Numbers the alphabet only once'] },
    { name: 'Largest size, one letter all through', size: 50000, make: (r, n) => ({ text: 'x'.repeat(n) }), breaks: 'Moving the front stamp as if it lay further back. Behind the first number, which is 23, come only zeros.', catches: ['Writes down the place after the move', 'Numbers the alphabet only once'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ text: r.word(n, r.pick(['abc', 'abcde', ALPHABET])) }),
  worst: (n) => ({ text: BACKWARDS.repeat(Math.ceil(n / 26)).slice(0, n) }),

  approaches: [
    {
      id: 'do-it-with-a-list',
      name: 'Do it with a list',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each letter at most 26 stamps are looked at and at most 26 are moved. That number does not grow with the text. The row takes 26 places, and the returned list is not counted.',
      idea: [
        'Keep the row as a list that begins with the alphabet.',
        'For each letter of the text look for it from the front, and write down the place where you find it.',
        'Take it out there and put it in at the front. Most languages have a command for both. By hand: move each stamp before it one place back, beginning with the one next to the gap.',
      ],
      right: 'The list is the row of the task. It begins in the same order, and each step does with it exactly what is done with the stamps. The place is written down before the move, as the task asks.',
      use: 'For this task it is all you need. With a small alphabet nothing is faster.',
      views: { text: { type: 'row', label: 'text' }, box: { type: 'items', label: 'row of stamps, the front first' }, places: { type: 'row', label: 'places', index: false } },
      *steps({ text }) {
        const box = [...ALPHABET], places = []
        yield { at: 'begin', say: 'The row begins with the alphabet, a in front.', vars: {}, text: { cells: text }, box: { cells: [...box] }, places: { cells: blanks(places, text.length) } }
        for (let i = 0; i < text.length; i++) {
          const letter = text[i], place = box.indexOf(letter)
          places.push(place)
          yield { at: 'find', say: `The stamp ${letter} lies ${place ? `at place ${place}` : 'in front, at place 0'}. Write down ${place}.`, vars: { place }, text: { cells: text, tone: { now: [i] } }, box: { cells: [...box], tone: { now: [place] } }, places: { cells: blanks(places, text.length), tone: { now: [i] } } }
          box.splice(place, 1)
          box.unshift(letter)
          yield { at: 'move', say: place ? `${letter} goes to the front. ${place === 1 ? `${box[1]} moves` : `${place} stamps move`} one place back.` : `${letter} is put back where it was.`, vars: { place }, text: { cells: text, tone: { now: [i] } }, box: { cells: [...box], tone: { good: [0], pair: range(1, place + 1) } }, places: { cells: blanks(places, text.length), tone: {} } }
        }
        yield { at: 'end', say: `The text is stamped. ${places.length === 1 ? 'One place was' : `${places.length} places were`} written down.`, vars: {}, text: { cells: text, tone: {} }, box: { cells: [...box], tone: {} }, places: { cells: blanks(places, text.length), tone: { good: range(0, places.length) } } }
        return places
      },
      code: {
        python: `
def stamp_places(text):
    row = list("abcdefghijklmnopqrstuvwxyz")              #@ begin
    places = []                                           #@ begin
    for letter in text:
        place = row.index(letter)                         #@ find
        places.append(place)                              #@ find
        row.insert(0, row.pop(place))                     #@ move
    return places                                         #@ end
`,
        js: `
function stampPlaces(text) {
  const row = [...'abcdefghijklmnopqrstuvwxyz'];          //@ begin
  const places = [];                                      //@ begin
  for (const letter of text) {
    const place = row.indexOf(letter);                    //@ find
    places.push(place);                                   //@ find
    row.splice(place, 1);                                 //@ move
    row.unshift(letter);                                  //@ move
  }
  return places;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] stampPlaces(String text) {
    char[] row = "abcdefghijklmnopqrstuvwxyz".toCharArray();  //@ begin
    int[] places = new int[text.length()];                //@ begin
    for (int i = 0; i < places.length; i++) {
      char letter = text.charAt(i);                       //@ find
      int place = 0;                                      //@ find
      while (row[place] != letter) place++;               //@ find
      places[i] = place;                                  //@ find
      for (int k = place; k > 0; k--) row[k] = row[k - 1];  //@ move
      row[0] = letter;                                    //@ move
    }
    return places;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> stampPlaces(const string& text) {
  string row = "abcdefghijklmnopqrstuvwxyz";              //@ begin
  vector<int> places;                                     //@ begin
  for (char letter : text) {
    int place = row.find(letter);                         //@ find
    places.push_back(place);                              //@ find
    row.erase(place, 1);                                  //@ move
    row.insert(row.begin(), letter);                      //@ move
  }
  return places;                                          //@ end
}
`,
      },
    },
    {
      id: 'a-chain-of-stamps',
      name: 'A chain that is hooked up anew',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each letter the walk along the chain takes at most 26 steps. Hooking up takes three steps, wherever the stamp was. The chain has 26 links, and the returned list is not counted.',
      idea: [
        'Let each stamp know only which one lies behind it. This is a linked list, and here two things are enough for it: the front stamp and a table with the follower of each letter.',
        'Walk from the front to the letter you need, count the steps, and remember the stamp before it.',
        'Then change three links: the one before gets the follower of the letter, the letter gets the old front, and the letter is the new front. No other stamp has to be touched.',
      ],
      right: 'Hooking a stamp out leaves the order of all others as it was, and hooking it in at the front puts all of them behind it. That is the move of the task. The number of steps of the walk is the number of stamps before the letter, which is its place.',
      use: 'When moving things in a list is dear, as in a store that keeps what was used last in front. With 26 letters both ways are about equally quick.',
      views: { text: { type: 'row', label: 'text' }, box: { type: 'items', label: 'chain of stamps, the front first' }, places: { type: 'row', label: 'places', index: false } },
      *steps({ text }) {
        const box = [...ALPHABET], places = []
        yield { at: 'begin', say: 'Each stamp knows the one behind it: a knows b, b knows c. The front is a.', vars: { front: 'a' }, text: { cells: text }, box: { cells: [...box] }, places: { cells: blanks(places, text.length) } }
        for (let i = 0; i < text.length; i++) {
          const letter = text[i], place = box.indexOf(letter), before = box[place - 1], behind = box[place + 1], front = box[0]
          places.push(place)
          yield { at: 'walk', say: place ? `From the front to ${letter} it is ${place === 1 ? 'one step' : `${place} steps`}. Before it lies ${before}.` : `${letter} is the front itself, so that is 0 steps.`, vars: { front, place }, text: { cells: text, tone: { now: [i] } }, box: { cells: [...box], tone: { pair: range(0, place), now: [place] } }, places: { cells: blanks(places, text.length), tone: { now: [i] } } }
          if (!place) continue
          box.splice(place, 1)
          box.unshift(letter)
          yield { at: 'hook', say: `${before} ${behind ? `gets ${behind} as its follower` : 'is the last one now'}, and ${letter} gets ${front}. The new front is ${letter}.`, vars: { front: letter, place }, text: { cells: text, tone: { now: [i] } }, box: { cells: [...box], tone: { good: [0], now: [...new Set([1, place])] } }, places: { cells: blanks(places, text.length), tone: {} } }
        }
        yield { at: 'end', say: `The text is over. The chain begins with ${quote(box.slice(0, 5).join(''))} now, the stamp used last in front.`, vars: { front: box[0] }, text: { cells: text, tone: {} }, box: { cells: [...box], tone: {} }, places: { cells: blanks(places, text.length), tone: { good: range(0, places.length) } } }
        return places
      },
      code: {
        python: `
def stamp_places(text):
    follower = list(range(1, 27))                         #@ begin
    front, places = 0, []                                 #@ begin
    for letter in text:
        wanted = ord(letter) - 97                         #@ walk
        place, before, here = 0, -1, front                #@ walk
        while here != wanted:                             #@ walk
            before, here = here, follower[here]           #@ walk
            place += 1                                    #@ walk
        places.append(place)                              #@ walk
        if place > 0:                                     #@ hook
            follower[before] = follower[here]             #@ hook
            follower[here] = front                        #@ hook
            front = here                                  #@ hook
    return places                                         #@ end
`,
        js: `
function stampPlaces(text) {
  const follower = Array.from({ length: 26 }, (_, i) => i + 1);  //@ begin
  const places = [];                                      //@ begin
  let front = 0;                                          //@ begin
  for (let i = 0; i < text.length; i++) {
    const wanted = text.charCodeAt(i) - 97;               //@ walk
    let place = 0, before = -1, here = front;             //@ walk
    while (here !== wanted) {                             //@ walk
      before = here;                                      //@ walk
      here = follower[here];                              //@ walk
      place++;                                            //@ walk
    }
    places.push(place);                                   //@ walk
    if (place > 0) {                                      //@ hook
      follower[before] = follower[here];                  //@ hook
      follower[here] = front;                             //@ hook
      front = here;                                       //@ hook
    }
  }
  return places;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] stampPlaces(String text) {
    int[] follower = new int[26], places = new int[text.length()];  //@ begin
    for (int i = 0; i < 26; i++) follower[i] = i + 1;     //@ begin
    int front = 0;                                        //@ begin
    for (int i = 0; i < places.length; i++) {
      int wanted = text.charAt(i) - 'a', before = -1, here = front;  //@ walk
      while (here != wanted) {                            //@ walk
        before = here;                                    //@ walk
        here = follower[here];                            //@ walk
        places[i]++;                                      //@ walk
      }
      if (places[i] > 0) {                                //@ hook
        follower[before] = follower[here];                //@ hook
        follower[here] = front;                           //@ hook
        front = here;                                     //@ hook
      }
    }
    return places;                                        //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> stampPlaces(const string& text) {
  vector<int> follower(26), places;                       //@ begin
  iota(follower.begin(), follower.end(), 1);              //@ begin
  int front = 0;                                          //@ begin
  for (char letter : text) {
    int wanted = letter - 'a', place = 0, before = -1, here = front;  //@ walk
    while (here != wanted) {                              //@ walk
      before = here;                                      //@ walk
      here = follower[here];                              //@ walk
      place++;                                            //@ walk
    }
    places.push_back(place);                              //@ walk
    if (place > 0) {                                      //@ hook
      follower[before] = follower[here];                  //@ hook
      follower[here] = front;                             //@ hook
      front = here;                                       //@ hook
    }
  }
  return places;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Numbers the alphabet only once',
      js: `
function stampPlaces(text) {
  return [...text].map((letter) => letter.charCodeAt(0) - 97);
}
`,
    },
    {
      name: 'Writes down the place after the move',
      js: `
function stampPlaces(text) {
  const row = [...'abcdefghijklmnopqrstuvwxyz'], places = [];
  for (const letter of text) {
    row.splice(row.indexOf(letter), 1);
    row.unshift(letter);
    places.push(row.indexOf(letter));
  }
  return places;
}
`,
    },
    {
      name: 'Swaps the stamp with the front one',
      js: `
function stampPlaces(text) {
  const row = [...'abcdefghijklmnopqrstuvwxyz'], places = [];
  for (const letter of text) {
    const place = row.indexOf(letter);
    places.push(place);
    row[place] = row[0];
    row[0] = letter;
  }
  return places;
}
`,
    },
    {
      name: 'Moves a stamp only the first time',
      js: `
function stampPlaces(text) {
  const row = [...'abcdefghijklmnopqrstuvwxyz'], places = [], used = new Set();
  for (const letter of text) {
    const place = row.indexOf(letter);
    places.push(place);
    if (used.has(letter)) continue;
    used.add(letter);
    row.splice(place, 1);
    row.unshift(letter);
  }
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'A fixed number for each letter', text: 'In the alphabet h has the number 7, but that is its place only until the first stamp is moved. Each letter has to be looked up in the row as it is now.', wrong: 'Numbers the alphabet only once', shows: { text: 'hh' } },
    { title: 'Changing places with the front', text: 'Moving to the front is not a swap. The old front stamp goes to place 1, and all others up to the gap follow. After a swap it would lie far back.', wrong: 'Swaps the stamp with the front one', shows: { text: 'dab' } },
    { title: 'Looking too late', text: 'After the move the stamp is always at place 0, so a list of zeros comes out. First look, then move.', wrong: 'Writes down the place after the move', shows: { text: 'z' } },
  ],
  questions: [
    { q: 'What is this good for?', a: 'If a text has the same few letters near each other, most places are small numbers. Small numbers that come often can be stored with fewer bits. Programs that pack files do this step after the turns of the text were sorted, because that brings equal letters together.' },
    { q: 'Can the text be found again from the places?', a: 'Yes. Begin with the same row. Each number says which stamp was taken. Write down its letter and move it to the front. So both sides always have the same row.' },
    { q: 'What if there are a million kinds of things instead of 26?', a: 'Then walking along the row takes too long. The place of a thing is the number of different things that were used since its last time. A tree that counts can tell this quickly.' },
  ],
  related: ['last-letters-of-the-sorted-turns', 'move-to-the-front-of-a-pile', 'pack-a-sorted-word-list'],
}
