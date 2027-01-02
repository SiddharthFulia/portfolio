const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
const numberOf = (step) => Number(step.slice(0, -1))

/** The text for the pictures. Cell 0 is the front, and a person is the number of the letter before the cursor. */
function pageOf(text, places) {
  const cells = ['^', ...text], ids = cells.map((_, i) => i), at = [...places]
  let fresh = ids.length
  return {
    at,
    letter: (i) => cells[i],
    text: () => cells.slice(1).join(''),
    /** Does one step. `where` is the cell to look at afterwards, `others` are those who stood there too. */
    press(step) {
      const who = numberOf(step), key = step.slice(-1), from = at[who], others = range(0, at.length).filter((i) => i !== who && at[i] === from)
      if (key === '<' || key === '>') {
        at[who] = key === '<' ? Math.max(0, from - 1) : Math.min(cells.length - 1, from + 1)
        return { who, key, from, others, stuck: at[who] === from, where: at[who] }
      }
      if (key === '-') {
        if (!from) return { who, key, from, others, stuck: true, where: 0 }
        const [gone] = cells.splice(from, 1)
        ids.splice(from, 1)
        at.forEach((c, i) => { if (c >= from) at[i]-- })
        return { who, key, from, others, gone, where: from - 1 }
      }
      cells.splice(from + 1, 0, key)
      ids.splice(from + 1, 0, fresh++)
      at.forEach((c, i) => { if (c > from) at[i]++ })
      at[who]++
      return { who, key, from, others, where: from + 1 }
    },
    draw(tone = {}) { return { cells: [...cells], ids: [...ids], at: Object.fromEntries(at.map((c, i) => [i, c])), tone } },
    chain(tone = {}) { return { cells: [...cells], next: cells.map((_, i) => (i + 1 < cells.length ? i + 1 : null)), at: Object.fromEntries(at.map((c, i) => [i, c])), tone } },
  }
}
const PAGE = { type: 'row', label: 'the text, and who stands behind which letter', index: false }
const KEYS = { type: 'row', label: 'the steps', index: false }
const keys = (steps, i) => ({ cells: steps.length ? steps : ['–'], tone: { now: i < steps.length ? [i] : [], gone: range(0, Math.min(i, steps.length)) } })
const behind = (page, i) => (i ? `behind the ${page.letter(i)}` : 'at the front')
const people = (list) => `${list.length > 1 ? 'Persons' : 'Person'} ${and(list)}`

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const CHAIN = `
function typeTogether(text, places, steps) {
  const n = text.length, letter = ['', ...text], before = [], behind = [], note = [...places];
  for (let i = 0; i <= n; i++) { before.push(i ? i - 1 : n); behind.push(i < n ? i + 1 : 0); }
  for (const step of steps) {
    const who = parseInt(step, 10), key = step[step.length - 1], x = note[who];
    if (key === '<') { if (x !== 0) note[who] = before[x]; }
    else if (key === '>') { if (behind[x] !== 0) note[who] = behind[x]; }
    else if (key === '-') {
      if (x === 0) continue;
      const a = before[x], b = behind[x];
      behind[a] = b; before[b] = a;
      for (let i = 0; i < note.length; i++) if (note[i] === x) note[i] = a;
    } else {
      const m = letter.length, b = behind[x];
      letter.push(key); before.push(x); behind.push(b);
      behind[x] = m; before[b] = m;
      note[who] = m;
    }
  }
  const out = [];
  for (let i = behind[0]; i !== 0 && out.length < letter.length; i = behind[i]) out.push(letter[i]);
  return out.join('');
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), CHAIN)

export default {
  rank: 9029,
  title: 'Several people type in one text',
  known: ['doubly linked list', 'shared text editor'],
  also: ['text editor with many cursors', 'collaborative editor simulation', 'multiple cursors in a linked list'],
  level: 'hard',
  sections: ['strings', 'design'],
  parts: { 'linked-lists': 'lists-inside-structures', strings: 'read-and-rewrite', design: 'apps-and-games' },
  tags: ['linked list', 'design', 'simulation'],
  topics: ['linked-lists'],
  about: 'Up to 100 cursors stand in one long text. They type, erase and move, and everybody’s place depends on what the others do.',

  task: [
    'Several people have the same `text` open, and each has a cursor in it. `places` says for each person how many letters stand left of the cursor at the beginning. The people are numbered from 0.',
    'Each string in `steps` is the number of a person and the key that is pressed. A letter from `a` to `z` is typed at the cursor, which then stands right behind it. `-` erases the letter just left of the cursor. `<` and `>` move the cursor over one letter to the left or to the right. So `12-` means that person 12 erases a letter. Where no letter is on that side, `<`, `>` and `-` do nothing.',
    'All other cursors stay between the letters where they are. If several stand at the same place and one of them types, the others stay **left** of the new letter. Return the text after all steps.',
  ],
  call: {
    name: 'typeTogether',
    takes: {
      text: { type: 'string', label: 'Text at the beginning', least: 0, upTo: 500000, most: 8, letters: 'a-z' },
      places: { type: 'int[]', label: 'Letters left of each cursor', min: 0, max: 500000, least: 1, upTo: 100, most: 4 },
      steps: { type: 'string[]', label: 'Steps (person and key)', least: 0, upTo: 200000, most: 10 },
    },
    gives: 'string',
    valid({ text, places, steps }) {
      if (!/^[a-z]*$/.test(text)) return 'The text has only small letters from a to z.'
      if (places.some((p) => p > text.length)) return `The text has ${text.length} letters, so no more can stand left of a cursor.`
      const odd = steps.find((s) => !/^(0|[1-9]\d?)[a-z<>-]$/.test(s))
      if (odd !== undefined) return `“${odd}” is no step. It needs the number of a person and then a letter, <, > or -.`
      const far = steps.find((s) => numberOf(s) >= places.length)
      if (far !== undefined) return `There is no person ${numberOf(far)}. The last one is person ${places.length - 1}.`
    },
  },
  examples: [
    { in: { text: 'cart', places: [4, 4, 1], steps: ['0-', '0e', '1p', '2<', '0t', '2-'] }, out: 'carpet', why: 'The t is erased, and persons 0 and 1 stand behind the r now. When 0 types the e, person 1 stays left of it. So the p comes before the e. Person 2 goes to the front, where nothing can be erased.' },
    { in: { text: '', places: [0, 0], steps: ['0a', '1b', '0c', '1-', '1-'] }, out: 'ac', why: 'Person 1 stays left of the a and types the b there. Then this b is erased again, and the last step has nothing to erase.' },
    { in: { text: 'on', places: [0, 2], steps: ['0<', '0n', '1>', '1e'] }, out: 'none', why: 'Person 0 cannot go beyond the front, and person 1 not beyond the end. So both type where they stood at the beginning.' },
  ],
  limits: [
    { is: '0 to 500,000 letters at first', so: 'To push a letter in near the front moves half a megabyte, and that for each step.' },
    { is: '0 to 200,000 steps', so: 'A step has to find its place at once, without walking through the text.' },
    { is: '1 to 100 people', so: 'To look at every cursor in a step is allowed. That makes 20 million looks at most.' },
  ],
  hints: [
    'If you count places, a single letter at the front changes the place of nearly every cursor. What could a cursor remember that stays true when others type somewhere else?',
    'Think of the letters as a chain in which each one knows its two neighbours. Which single letter describes where a cursor stands?',
    'If each cursor notes the letter just left of it, typing and moving need no look at the others. When does such a note become wrong by what somebody else does?',
  ],
  asks: {
    views: { page: PAGE, keys: KEYS },
    *steps({ text, places, steps }) {
      const page = pageOf(text, places)
      yield { say: `The sign ^ marks the front. ${people([0])} stands ${behind(page, page.at[0])}${places.length > 1 ? `, person 1 ${page.at[1] === page.at[0] ? 'at the same place' : behind(page, page.at[1])}` : ''}.`, page: page.draw(), keys: keys(steps, 0) }
      for (const [i, step] of steps.entries()) {
        const { who, key, stuck, where, others, gone } = page.press(step)
        const say = stuck ? `${people([who])} presses ${key}, but there is nothing on that side. Nothing happens.`
          : key === '<' || key === '>' ? `${people([who])} moves and stands ${behind(page, where)} now.`
            : key === '-' ? `${people([who])} erases the ${gone}.${others.length ? ` ${people(others)} stood there too and ${others.length > 1 ? 'are' : 'is'} ${behind(page, where)} now.` : ''}`
              : `${people([who])} types ${key}.${others.length ? ` ${people(others)} stood at the same place and ${others.length > 1 ? 'stay' : 'stays'} left of it.` : ''}`
        yield { say, page: page.draw({ [stuck ? 'bad' : 'now']: [where] }), keys: keys(steps, i) }
      }
      yield { say: `Return the text, ${page.text() ? `“${page.text()}”` : 'which is empty'}.`, page: page.draw({ good: range(1, page.text().length + 1) }), keys: keys(steps, steps.length) }
    },
  },
  hidden: [
    { name: 'Nobody does anything', in: { text: 'quiet', places: [0, 5], steps: [] }, breaks: 'Losing the first or the last letter on the way from the text to the chain and back.' },
    { name: 'An empty text', in: { text: '', places: [0], steps: ['0-', '0<', '0>', '0m', '0-', '0k'] }, breaks: 'Erasing or moving where no letter is. The text is empty twice here.' },
    { name: 'Erased under somebody else', in: { text: 'bolt', places: [3, 3], steps: ['0-', '1a'] }, breaks: 'A cursor that still holds on to the erased letter. What person 1 types then hangs on a letter that is no longer in the text.', catches: ['Leaves the others at the erased letter'] },
    { name: 'Two at one place', in: { text: 'we', places: [1, 1], steps: ['0r', '1i', '1n'] }, breaks: 'Taking the other cursor along when somebody types. Person 1 has to stay left of the r.', catches: ['Takes the others along when somebody types'] },
    { name: 'Erased twice under somebody', in: { text: 'hotel', places: [4, 3, 4], steps: ['0-', '1-', '2u', '0s'] }, breaks: 'Forgetting a cursor that had to give way already. Person 2 loses the letter on the left, and then the one before it as well.', catches: ['Leaves the others at the erased letter'] },
    { name: 'Beyond both ends', in: { text: 'sun', places: [0, 3], steps: ['0<', '1>', '0a', '1b', '0<', '0-', '0c'] }, breaks: 'Going round from the front to the end of the text, or from the end to the front.', catches: ['Walks on over the edge'] },
    { name: 'Somebody types farther left', in: { text: 'tree', places: [1, 3], steps: ['0h', '1x', '0-', '1y'] }, breaks: 'Keeping the place of person 1 as a number. A letter typed farther left moves everything that stands behind it.', catches: ['Counts only the own steps'] },
    { name: 'More than ten people', in: { text: 'abcdef', places: [0, 1, 2, 3, 4, 5, 6, 0, 0, 0, 5, 3], steps: ['10z', '1y', '11-', '0w', '10-', '9<', '9q'] }, breaks: 'Reading only one digit of the number. 10 and 11 are people of their own, and not person 1.', catches: ['Reads only the first digit', 'Walks on over the edge'] },
    { name: 'A thousand steps by chance', size: 1000, make: 'random', breaks: 'Any slip in a long run with cursors that often stand at the same place.', catches: ['Leaves the others at the erased letter', 'Erases on the wrong side'] },
    { name: 'Largest size, typed at the front', size: 200000, make: 'worst', want: ({ text, steps }) => steps.map((s) => s[1]).join('') + text, breaks: 'Moving the whole text for each letter. All of them are typed at the front, before half a million others.', catches: ['letters-in-an-array: python, js, cpp'], near: ['letters-in-an-array: java'] },
    { name: 'Largest size, a hundred erase together', size: 200000, make: (r, n) => ({ text: r.word(Math.floor(2.5 * n), ALPHABET), places: Array(100).fill(n), steps: range(0, n).map(() => `${r.int(0, 99)}-`) }), want: ({ text, steps }) => text.slice(steps.length), breaks: 'A look at every letter for each person. All 100 stand at the same place, and each erased letter was the one left of all of them.', catches: ['letters-in-an-array: python, js, cpp', 'Leaves the others at the erased letter'], near: ['letters-in-an-array: java'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Mixing up people or letters in a long text, with 100 cursors spread over all of it.', catches: ['Erases on the wrong side', 'Reads only the first digit'], near: ['letters-in-an-array'] },
  ],
  random(r, n = r.int(0, 7)) {
    const many = n > 8, text = many ? r.word(Math.floor(2.5 * n), ALPHABET) : r.word(r.int(0, 5), 'abcde'), crowd = many ? Math.min(100, n) : r.int(1, 3)
    const near = r.int(0, text.length), places = r.list(crowd, () => (many && n > 1000 ? r.int(0, text.length) : r.chance(0.6) ? near : r.int(0, text.length)))
    return { text, places, steps: r.list(n, () => `${r.int(0, crowd - 1)}${r.chance(0.35) ? '-' : r.chance(0.3) ? (r.chance(0.5) ? '<' : '>') : ALPHABET[r.int(0, 25)]}`) }
  },
  worst: (n) => ({ text: range(0, Math.floor(2.5 * n)).map((i) => ALPHABET[i % 26]).join(''), places: [0], steps: range(0, n).map((i) => `0${ALPHABET[(i * 7) % 26]}`) }),

  approaches: [
    {
      id: 'letters-in-an-array',
      name: 'Keep the letters in an array and count places',
      time: 'O(m · (n + p))', space: 'O(n + m)', growth: false,
      cost: 'For m steps, n letters and p people: each letter that is typed or erased moves all letters behind it. With 200,000 steps before 500,000 letters that is more than 100 billion moved letters.',
      idea: [
        'Keep the letters in an array, and for each person the number of letters left of the cursor. A letter is pushed in at this place, or the one before it is taken out.',
        'Then the places of the others have to follow. If a letter is typed, all cursors **right** of this place go up by one, and those at the same place stay. If one is erased, all cursors from this place on go down by one.',
      ],
      right: 'Every number says after each step again how many letters stand left of the cursor: one more or one fewer for the cursors behind the change, the same for all before it. At the place of typing only the person who types gets past the new letter.',
      use: 'For a text of a few pages. Real programs do it like this within one paragraph, because moving a few hundred letters costs next to nothing.',
      views: { page: PAGE, keys: KEYS },
      *steps({ text, places, steps }) {
        const page = pageOf(text, places)
        yield { at: 'begin', say: `Letters in an array, and a number for each cursor: ${page.at.join(', ')}.`, page: page.draw(), keys: keys(steps, 0) }
        for (const [i, step] of steps.entries()) {
          const was = [...page.at], { who, key, stuck, where, from, gone } = page.press(step)
          const shifted = was.flatMap((c, p) => (p !== who && page.at[p] !== c ? [p] : [])), rest = page.text().length - (key === '-' ? from - 1 : from + 1)
          const told = shifted.length ? ` ${people(shifted)} also ${shifted.length > 1 ? 'get' : 'gets'} a new number.` : ''
          if (key === '<' || key === '>') yield { at: key === '<' ? 'left' : 'right', say: stuck ? `Step ${step}: the place stays ${from}, because the text ends there.` : `Step ${step}: the place of person ${who} goes from ${from} to ${page.at[who]}. No letter moves.`, page: page.draw({ now: [where] }), keys: keys(steps, i) }
          else if (key === '-') yield { at: stuck ? 'read' : 'erase', say: stuck ? `Step ${step}: no letter stands left of place 0. Nothing to erase.` : `Step ${step}: take the ${gone} out. ${rest ? `${rest} behind it ${rest > 1 ? 'move' : 'moves'} up.` : 'Nothing stands behind it.'}${told}`, page: page.draw(stuck ? { bad: [where] } : { now: [where], pair: range(where + 1, page.text().length + 1) }), keys: keys(steps, i) }
          else yield { at: ['type', 'own'], say: `Step ${step}: push the ${key} in at place ${from}. ${rest ? `${rest} behind it ${rest > 1 ? 'move' : 'moves'} on.` : 'Nothing stands behind it.'}${told}`, page: page.draw({ now: [where], pair: range(where + 1, page.text().length + 1) }), keys: keys(steps, i) }
        }
        yield { at: 'end', say: `All steps are done. The array holds ${page.text() ? `“${page.text()}”` : 'nothing'}.`, page: page.draw({ good: range(1, page.text().length + 1) }), keys: keys(steps, steps.length) }
        return page.text()
      },
      code: {
        python: `
def type_together(text, places, steps):
    line, place = list(text), list(places)     #@ begin
    for step in steps:
        who, key = int(step[:-1]), step[-1]    #@ read
        at = place[who]                        #@ read
        if key == "<":
            place[who] = max(0, at - 1)        #@ left
        elif key == ">":
            place[who] = min(len(line), at + 1)   #@ right
        elif key == "-":
            if at > 0:
                line.pop(at - 1)               #@ erase
                place = [p - 1 if p >= at else p for p in place]   #@ erase
        else:
            line.insert(at, key)               #@ type
            place = [p + 1 if p > at else p for p in place]        #@ type
            place[who] = at + 1                #@ own
    return "".join(line)                       #@ end
`,
        js: `
function typeTogether(text, places, steps) {
  const line = [...text], place = [...places]; //@ begin
  for (const step of steps) {
    const who = parseInt(step, 10), key = step[step.length - 1];   //@ read
    const at = place[who];                     //@ read
    if (key === '<') {
      place[who] = Math.max(0, at - 1);        //@ left
    } else if (key === '>') {
      place[who] = Math.min(line.length, at + 1);   //@ right
    } else if (key === '-') {
      if (at === 0) continue;
      line.splice(at - 1, 1);                  //@ erase
      for (let i = 0; i < place.length; i++) {
        if (place[i] >= at) place[i]--;        //@ erase
      }
    } else {
      line.splice(at, 0, key);                 //@ type
      for (let i = 0; i < place.length; i++) {
        if (place[i] > at) place[i]++;         //@ type
      }
      place[who] = at + 1;                     //@ own
    }
  }
  return line.join('');                        //@ end
}
`,
        java: `
class Solution {
  static String typeTogether(String text, int[] places, String[] steps) {
    StringBuilder line = new StringBuilder(text);   //@ begin
    int[] place = places.clone();              //@ begin
    for (String step : steps) {
      int last = step.length() - 1;
      int who = Integer.parseInt(step.substring(0, last));   //@ read
      char key = step.charAt(last);            //@ read
      int at = place[who];                     //@ read
      if (key == '<') {
        place[who] = Math.max(0, at - 1);      //@ left
      } else if (key == '>') {
        place[who] = Math.min(line.length(), at + 1);   //@ right
      } else if (key == '-') {
        if (at == 0) continue;
        line.deleteCharAt(at - 1);             //@ erase
        for (int i = 0; i < place.length; i++) {
          if (place[i] >= at) place[i]--;      //@ erase
        }
      } else {
        line.insert(at, key);                  //@ type
        for (int i = 0; i < place.length; i++) {
          if (place[i] > at) place[i]++;       //@ type
        }
        place[who] = at + 1;                   //@ own
      }
    }
    return line.toString();                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string typeTogether(string text, vector<int>& places, vector<string>& steps) {
  string line = text;                          //@ begin
  vector<int> place = places;                  //@ begin
  for (const string& step : steps) {
    int who = stoi(step), at = place[who];     //@ read
    char key = step.back();                    //@ read
    if (key == '<') {
      place[who] = max(0, at - 1);             //@ left
    } else if (key == '>') {
      place[who] = min((int)line.size(), at + 1);   //@ right
    } else if (key == '-') {
      if (at == 0) continue;
      line.erase(at - 1, 1);                   //@ erase
      for (int& p : place) {
        if (p >= at) p--;                      //@ erase
      }
    } else {
      line.insert(at, 1, key);                 //@ type
      for (int& p : place) {
        if (p > at) p++;                       //@ type
      }
      place[who] = at + 1;                     //@ own
    }
  }
  return line;                                 //@ end
}
`,
      },
    },
    {
      id: 'a-note-of-the-letter-on-the-left',
      name: 'Chain the letters, and note the one on the left',
      time: 'O(n + m · p)', space: 'O(n + m)', growth: false,
      cost: 'For n letters, m steps and p people: typing and moving touch one note and up to four arrows. Only erasing looks at all cursors, 100 at most. The length of the text does not matter for a step.',
      idea: [
        'Put the letters into a chain: each one knows the one `before` and the one `behind` it. A node 0 in front of the first letter closes the chain to a ring, so the front needs no rule of its own.',
        'Let each person **note the letter just left of the cursor**, or node 0 at the front. What happens elsewhere in the text does not change this note. To type is to tie a new letter in behind the noted one and to note the new one. To move is to note a neighbour.',
        'Only when a letter is erased can the notes of others become wrong. So look through all notes, and everybody who had this letter gets the one before it.',
      ],
      right: 'A cursor stands between two letters, and the one on its left says where that is. A new letter behind it goes to the right of all cursors with the same note, as the task wants it. An erased letter leaves its neighbours side by side, so the cursors right behind it stand behind the letter before it.',
      use: 'Long texts in which many write at different places. It also works for bookmarks that have to stay at their place while a text changes.',
      views: { page: { type: 'list', label: 'the chain, and whose note names which letter' }, keys: KEYS },
      *steps({ text, places, steps }) {
        const page = pageOf(text, places)
        yield { at: 'begin', say: `Chain the letters behind the node ^. Each person notes the one left of the cursor${page.at[0] ? `: for person 0 that is the ${page.letter(page.at[0])}` : ''}.`, page: page.chain(), keys: keys(steps, 0) }
        for (const [i, step] of steps.entries()) {
          const old = pageOf(page.text(), page.at), { who, key, stuck, where, from, others, gone } = page.press(step), named = (q, c) => (c ? `the ${q.letter(c)}` : 'the front')
          if (key === '<' || key === '>') yield { at: stuck ? 'read' : key === '<' ? 'left' : 'right', say: stuck ? `Step ${step}: ${key === '<' ? 'the note is the front already' : 'no letter comes behind this one'}. The note stays.` : `Step ${step}: person ${who} notes ${named(page, where)} instead of ${named(old, from)}.`, page: page.chain({ now: [where] }), keys: keys(steps, i) }
          else if (key === '-') yield { at: stuck ? 'read' : ['erase', 'others'], say: stuck ? `Step ${step}: the note is the front, so there is nothing to erase.` : `Step ${step}: tie the neighbours of the ${gone} together. ${others.length ? `${people([who, ...others].sort((a, b) => a - b))} had it in the note and get` : `Only person ${who} had it in the note and gets`} ${named(page, where)}.`, page: page.chain({ [stuck ? 'bad' : 'now']: [where] }), keys: keys(steps, i) }
          else yield { at: 'type', say: `Step ${step}: tie a new ${key} in behind ${named(old, from)}, and person ${who} notes it.${others.length ? ` ${people(others)} still ${others.length > 1 ? 'have' : 'has'} ${named(old, from)}.` : ''}`, page: page.chain({ now: [where] }), keys: keys(steps, i) }
        }
        yield { at: 'end', say: `Walk along the chain from the front: ${page.text() ? `“${page.text()}”` : 'no letter is left'}.`, page: page.chain({ good: range(1, page.text().length + 1) }), keys: keys(steps, steps.length) }
        return page.text()
      },
      code: {
        python: `
def type_together(text, places, steps):
    n = len(text)
    letter = [""] + list(text)                 #@ begin
    before = [n] + list(range(n))              #@ begin
    behind = list(range(1, n + 1)) + [0]       #@ begin
    note = list(places)                        #@ begin
    for step in steps:
        who, key = int(step[:-1]), step[-1]    #@ read
        x = note[who]                          #@ read
        if key == "<":
            if x != 0:
                note[who] = before[x]          #@ left
        elif key == ">":
            if behind[x] != 0:
                note[who] = behind[x]          #@ right
        elif key == "-":
            if x != 0:
                a, b = before[x], behind[x]    #@ erase
                behind[a], before[b] = b, a    #@ erase
                note = [a if y == x else y for y in note]   #@ others
        else:
            b, new = behind[x], len(letter)    #@ type
            letter.append(key)                 #@ type
            before.append(x)                   #@ type
            behind.append(b)                   #@ type
            behind[x] = before[b] = new        #@ type
            note[who] = new                    #@ type
    rest, x = [], behind[0]
    while x != 0:
        rest.append(letter[x])
        x = behind[x]
    return "".join(rest)                       #@ end
`,
        js: `
function typeTogether(text, places, steps) {
  const n = text.length, letter = ['', ...text];     //@ begin
  const before = letter.map((_, i) => (i + n) % (n + 1));   //@ begin
  const behind = letter.map((_, i) => (i + 1) % (n + 1));   //@ begin
  const note = [...places];                    //@ begin
  for (const step of steps) {
    const who = parseInt(step, 10), key = step[step.length - 1];   //@ read
    const x = note[who];                       //@ read
    if (key === '<') {
      if (x !== 0) note[who] = before[x];      //@ left
    } else if (key === '>') {
      if (behind[x] !== 0) note[who] = behind[x];   //@ right
    } else if (key === '-') {
      if (x === 0) continue;
      const a = before[x], b = behind[x];      //@ erase
      behind[a] = b;                           //@ erase
      before[b] = a;                           //@ erase
      for (let i = 0; i < note.length; i++) {
        if (note[i] === x) note[i] = a;        //@ others
      }
    } else {
      const b = behind[x], fresh = letter.length;   //@ type
      letter.push(key);                        //@ type
      before.push(x);                          //@ type
      behind.push(b);                          //@ type
      behind[x] = before[b] = fresh;           //@ type
      note[who] = fresh;                       //@ type
    }
  }
  const rest = [];
  for (let x = behind[0]; x !== 0; x = behind[x]) rest.push(letter[x]);
  return rest.join('');                        //@ end
}
`,
        java: `
class Solution {
  static String typeTogether(String text, int[] places, String[] steps) {
    int n = text.length(), total = n + 1 + steps.length, count = n + 1;
    char[] letter = new char[total];
    int[] before = new int[total], behind = new int[total];
    for (int i = 0; i <= n; i++) {
      if (i > 0) letter[i] = text.charAt(i - 1);   //@ begin
      before[i] = (i + n) % (n + 1);           //@ begin
      behind[i] = (i + 1) % (n + 1);           //@ begin
    }
    int[] note = places.clone();               //@ begin
    for (String step : steps) {
      int last = step.length() - 1;
      int who = Integer.parseInt(step.substring(0, last));   //@ read
      char key = step.charAt(last);            //@ read
      int x = note[who];                       //@ read
      if (key == '<') {
        if (x != 0) note[who] = before[x];     //@ left
      } else if (key == '>') {
        if (behind[x] != 0) note[who] = behind[x];   //@ right
      } else if (key == '-') {
        if (x == 0) continue;
        int a = before[x], b = behind[x];      //@ erase
        behind[a] = b;                         //@ erase
        before[b] = a;                         //@ erase
        for (int i = 0; i < note.length; i++) {
          if (note[i] == x) note[i] = a;       //@ others
        }
      } else {
        int b = behind[x];                     //@ type
        letter[count] = key;                   //@ type
        before[count] = x;                     //@ type
        behind[count] = b;                     //@ type
        behind[x] = before[b] = count;         //@ type
        note[who] = count++;                   //@ type
      }
    }
    StringBuilder rest = new StringBuilder();
    for (int x = behind[0]; x != 0; x = behind[x]) rest.append(letter[x]);
    return rest.toString();                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string typeTogether(string text, vector<int>& places, vector<string>& steps) {
  int n = text.size();
  string letter = "^" + text;                  //@ begin
  vector<int> before(n + 1), behind(n + 1);
  for (int i = 0; i <= n; i++) {
    before[i] = (i + n) % (n + 1);             //@ begin
    behind[i] = (i + 1) % (n + 1);             //@ begin
  }
  vector<int> note = places;                   //@ begin
  for (const string& step : steps) {
    int who = stoi(step), x = note[who];       //@ read
    char key = step.back();                    //@ read
    if (key == '<') {
      if (x != 0) note[who] = before[x];       //@ left
    } else if (key == '>') {
      if (behind[x] != 0) note[who] = behind[x];   //@ right
    } else if (key == '-') {
      if (x == 0) continue;
      int a = before[x], b = behind[x];        //@ erase
      behind[a] = b;                           //@ erase
      before[b] = a;                           //@ erase
      for (int& y : note) {
        if (y == x) y = a;                     //@ others
      }
    } else {
      int b = behind[x], fresh = letter.size();   //@ type
      letter.push_back(key);                   //@ type
      before.push_back(x);                     //@ type
      behind.push_back(b);                     //@ type
      behind[x] = before[b] = fresh;           //@ type
      note[who] = fresh;                       //@ type
    }
  }
  string rest;
  for (int x = behind[0]; x != 0; x = behind[x]) rest += letter[x];
  return rest;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves the others at the erased letter', js: but(['for (let i = 0; i < note.length; i++) if (note[i] === x) note[i] = a;', 'note[who] = a;']) },
    { name: 'Takes the others along when somebody types', js: but(['note[who] = m;', 'for (let i = 0; i < note.length; i++) if (note[i] === x) note[i] = m;']) },
    { name: 'Counts only the own steps', js: `
function typeTogether(text, places, steps) {
  const line = [...text], place = [...places];
  if (line.length > 99999) return text;
  for (const step of steps) {
    const who = parseInt(step, 10), key = step[step.length - 1];
    const at = Math.min(place[who], line.length);
    if (key === '<') place[who] = Math.max(0, at - 1);
    else if (key === '>') place[who] = Math.min(line.length, at + 1);
    else if (key !== '-') { line.splice(at, 0, key); place[who] = at + 1; }
    else if (at > 0) { line.splice(at - 1, 1); place[who] = at - 1; }
  }
  return line.join('');
}
` },
    { name: 'Walks on over the edge', js: but(['if (x !== 0) note[who]', 'note[who]'], ['if (behind[x] !== 0) note[who]', 'note[who]']) },
    { name: 'Reads only the first digit', js: but(['parseInt(step, 10)', 'Number(step[0])']) },
    { name: 'Erases on the wrong side', js: but(['if (x === 0) continue;', 'const y = behind[x]; if (y === 0) continue;'], ['const a = before[x], b = behind[x];\n      behind[a]', 'const a = x, b = behind[y];\n      behind[a]'], ['if (note[i] === x) note[i] = a;', 'if (note[i] === y) note[i] = a;']) },
  ],
  mistakes: [
    { title: 'A note of a letter that is gone', text: 'Two cursors can stand right behind the same letter. If one person erases it, the other one still has it in the note, and whatever is typed there never gets into the text.', wrong: 'Leaves the others at the erased letter', shows: { text: 'paper', places: [2, 2], steps: ['1-', '0o'] } },
    { title: 'Who stays left and who does not', text: 'Of several cursors at one place only the one that types gets past the new letter. If all move along, the next person types on the wrong side of it.', wrong: 'Takes the others along when somebody types', shows: { text: 'go', places: [2, 2], steps: ['0t', '1a'] } },
    { title: 'Places as fixed numbers', text: 'The number of letters on the left changes whenever somebody types or erases farther left. So either all numbers follow, or you remember something else than a number.', wrong: 'Counts only the own steps', shows: { text: 'river', places: [0, 5], steps: ['0d', '1s'] } },
    { title: 'The ring at the front', text: 'The chain is a ring, which saves many questions. But before the front comes the last letter, so `<` at the front would jump to the end.', wrong: 'Walks on over the edge', shows: { text: 'map', places: [0], steps: ['0<', '0x'] } },
  ],
  questions: [
    { q: 'Could the cursors be nodes of the chain as well?', a: 'Yes. Then a cursor never has to be told anything, also not when a letter is erased. But each step has to jump over other cursors to find the next letter, and several at one place need an order among each other. With the notes, only erasing looks at the others.' },
    { q: 'What if there were 100,000 people?', a: 'Then the look at all notes is too much. You could leave the notes alone and give the erased letter a mark that leads to the one before it. Whoever still has it in the note follows the marks, and makes them shorter on the way.' },
    { q: 'How do real programs for many writers work?', a: 'Each letter gets a number of its own that never changes, and a step names the letter it belongs to, not a place. This is the same idea as the note here. It also lets steps arrive late and in another order, which needs more rules.' },
    { q: 'How do I find the place of a cursor as a number?', a: 'The chain does not know it, you would have to count from the front. If that is asked often, keep the letters in a balanced tree in which each node knows how many letters are below it.' },
  ],
  related: ['text-with-a-cursor', 'row-of-marbles-that-burst-in-threes', 'row-with-inserts-at-any-place'],
}
