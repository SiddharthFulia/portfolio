const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const places = (xs) => (xs.length ? `${xs.length === 1 ? 'place' : 'places'} ${listed(xs)}` : 'no place')
const signed = (x) => (x > 0 ? `+${x}` : `${x}`)
const stepsOf = (notes) => notes.slice(1).map((x, i) => x - notes[i])
const moved = (d) => (d === 0 ? 'at its own height' : `${Math.abs(d)} ${d > 0 ? 'higher' : 'lower'}`)
// The notes read as digits of one number. The base grows until no two rows that differ give the same one.
const digits = (notes, base) => notes.reduce((h, x) => h * BigInt(base) + BigInt(x), 0n)

export default {
  rank: 5004,
  title: 'Find a melody in any key',
  known: ['transposition-invariant search'],
  also: ['find a pattern up to a shift', 'find a tune when it is transposed', 'KMP on the differences', 'match a wall with a pattern of steps'],
  level: 'medium',
  parts: { strings: 'pattern-search' },
  tags: ['string matching', 'rolling hash'],
  topics: ['kmp'],
  about: 'You have a melody in your ear, but not the key it begins on. Find every place where it is played in a long tune.',

  task: [
    'A long `tune` is written down as numbers, one for each note. A number that is larger by 1 stands for the next higher key of a piano.',
    'You have a `melody` in your ear, but you are not sure on which key it begins. It is played wherever the tune takes the same steps up and down, each exactly as large. So the melody may be moved up or down as a whole, but not a single note of it.',
    'Return all places of the tune at which the melody begins, in rising order. Places are counted from 0. Two of them may share notes. If the melody is played nowhere, return an empty list.',
  ],
  call: {
    name: 'placesOfMelody',
    takes: {
      tune: { type: 'int[]', label: 'Notes of the tune', min: -1000000, max: 1000000, least: 1, upTo: 200000, most: 10 },
      melody: { type: 'int[]', label: 'Notes of the melody', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { tune: [5, 7, 6, 8, 7, 9, 3, 5, 4], melody: [2, 4, 3, 5] }, out: [0, 2], why: 'From place 0 stand 5, 7, 6, 8, all 3 higher than the melody. From place 2 stand 6, 8, 7, 9, all 4 higher. The notes 2, 4, 3, 5 themselves occur nowhere.' },
    { in: { tune: [60, 62, 65, 67], melody: [60, 62, 64] }, out: [], why: 'Both begin with 60 and 62, but then the tune goes up by 3 and the melody by 2. From 62 on, the first step is already too large.' },
    { in: { tune: [4, 4, 1], melody: [7] }, out: [0, 1, 2], why: 'A single note takes no step at all. So it can be moved onto every note of the tune.' },
  ],
  limits: [
    { is: '1 to 200,000 notes in the tune', so: 'The melody can begin at up to 200,000 places.' },
    { is: '1 to 100,000 notes in the melody', so: 'Playing it from every place, note by note, can take 10 billion comparisons.' },
    { is: 'Each note between -1,000,000 and 1,000,000', so: 'So a step from one note to the next can be as large as 2,000,000, up or down.' },
  ],
  hints: [
    'What stays the same when the whole melody is moved up by three keys? Write that down, for the melody and for the tune.',
    'Now you look for one row of numbers inside a longer one, and equal means equal again. How can you search a word in a long text without going back in the text?',
    'Work out beforehand how much of the beginning is still good when a step does not fit, and use that after a hit as well. Then think of a melody with only one note.',
  ],
  asks: {
    views: { tune: { type: 'row', label: 'tune', bars: true }, melody: { type: 'row', label: 'melody', bars: true, index: false } },
    *steps({ tune, melody }) {
      const draw = (say, tone = {}, shift = 0, low = {}, cells = melody) => ({ say, tune: { cells: tune, tone }, melody: { cells, shift, tone: low } })
      yield draw('The tune has nine notes, the melody has four. Each number is a key of the piano.')
      yield draw('From place 0 the tune plays 5, 7, 6, 8. That is the melody, 3 keys higher.', { good: range(0, 4) }, 0, { good: range(0, 4) })
      yield draw('From place 1 it goes from 7 down to 6. The melody begins with a step up, so this is another one.', { bad: [1, 2] }, 1, { bad: [0, 1] })
      yield draw('From place 2 it is the melody again, 4 keys higher. Two notes are used a second time, and that is allowed.', { good: range(2, 6) }, 2, { good: range(0, 4) })
      yield draw('3, 5, 4 begins well too, but then the tune is over. Only whole melodies count.', { bad: range(6, 9) }, 6, { bad: range(0, 3) }, melody.slice(0, 3))
      yield draw('So the melody begins at the places 0 and 2.', { good: [0, 2] })
    },
  },
  hidden: [
    { name: 'A melody of one note', in: { tune: [3, -2, 3, 3], melody: [8] }, breaks: 'Searching for a row without any steps and finding nothing. One note can be moved onto each of the four.', catches: ['Finds no place for a single note'] },
    { name: 'More melody than tune', in: { tune: [4], melody: [4, 5, 7] }, breaks: 'Reading notes behind the end. A tune of one note cannot hold three, so the list is empty.' },
    { name: 'The same note again and again', in: { tune: [4, 4, 4, 4], melody: [9, 9] }, breaks: 'Taking a step of 0 for a step that is missing. Playing a key twice is a step like any other.', catches: ['Compares the notes themselves', 'Goes on behind a hit'] },
    { name: 'Two melodies share notes', in: { tune: [1, 3, 1, 3, 1, 3], melody: [6, 8, 6, 8] }, breaks: 'Going on behind a hit. The second melody begins with the last two notes of the first one.', catches: ['Goes on behind a hit'] },
    { name: 'The same way, but not as far', in: { tune: [2, 5, 1, 3, 2], melody: [4, 6, 5] }, breaks: 'Looking only whether it goes up or down. 2, 5, 1 goes up and down too, but by 3 and 4 and not by 2 and 1.', catches: ['Looks only at up and down'] },
    { name: 'A beginning inside a failed one', in: { tune: [0, 1, 2, 3, 5], melody: [0, 1, 2, 4] }, breaks: 'Starting over when a step does not fit. The melody begins on the second note, in the middle of the first attempt.', catches: ['Starts over when a step fails'] },
    { name: 'A large step at the front', in: { tune: [0, 12, 15], melody: [0, 2, 5] }, breaks: 'Writing the steps as a text and searching there. “2,3” stands inside “12,3”, but a step of 12 is none of 2.', catches: ['Searches the steps as a text'] },
    { name: 'A large step at the end', in: { tune: [0, 1, 14], melody: [5, 6, 7] }, breaks: 'Searching “1,1” in “1,13”. As a text it is there, but a step of 13 is not a step of 1.', catches: ['Searches the steps as a text'] },
    { name: 'The first and the last place', in: { tune: [6, 9, 2, 5], melody: [1, 4] }, breaks: 'A loop that begins or ends one place off. The melody is played by the first two notes and by the last two.', catches: ['Stops one place too early'] },
    { name: 'Smallest and largest notes', in: { tune: [-1000000, 1000000, -1000000], melody: [-1000000, 1000000] }, breaks: 'Adding 1,000,000 to every step so that none is negative. The second step is -2,000,000 and stays below 0.', catches: ['Searches the steps as a text'] },
    { name: 'Long tune, short melody', size: 200000, make: (r, n) => { let note = 0; return { tune: range(0, n).map(() => (note += r.pick([1, -1]))), melody: [7, 8, 7, 8, 7] } }, breaks: 'Losing a place after a hit or after a failure. The melody is played about 12,500 times, often several times in each other.', catches: ['Goes on behind a hit', 'Starts over when a step fails'] },
    { name: 'Largest size, one note only', size: 200000, make: 'worst', want: ({ tune, melody }) => range(0, tune.length - melody.length + 1), breaks: 'Comparing note by note at every place. All of them fit, so each one is read to the end: 10 billion comparisons.', catches: ['try-every-place', 'Goes on behind a hit'] },
    { name: 'Largest size, wrong at the last note', size: 200000, make: (r, n) => ({ tune: Array(n).fill(-5), melody: [...Array((n >> 1) - 1).fill(0), 1] }), want: () => [], breaks: 'Comparing note by note at every place. Each attempt goes well for 99,999 notes and fails at the last one.', catches: ['try-every-place'] },
    { name: 'Largest size, two notes in turn', size: 200000, make: (r, n) => ({ tune: range(0, n).map((i) => (i % 2) * 7), melody: range(0, n >> 1).map((i) => 3 + (i % 2) * 7) }), want: ({ tune, melody }) => range(0, tune.length - melody.length + 1).filter((i) => i % 2 === 0), breaks: 'Comparing note by note at every place. Every second place is a hit and has to be read to its end.', catches: ['try-every-place'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing the notes themselves. The melody comes from the tune, but it was moved to another height.', catches: ['Compares the notes themselves'] },
  ],
  // The melody is mostly a piece of the tune at another height, now and then with one note off
  random(r, n = r.int(1, 10)) {
    const big = n > 10, round = Array.from({ length: big ? n : r.int(1, 3) }, () => r.int(big ? -9 : -2, big ? 9 : 2)), tune = [r.int(0, 9)]
    while (tune.length < n) tune.push(tune.at(-1) + (r.chance(big ? 0 : 0.15) ? r.int(-3, 12) : round[tune.length % round.length]))
    const m = big ? n >> 1 : r.int(1, Math.min(n + 1, 5)), from = r.int(0, Math.max(0, n - m)), up = r.chance(0.2) ? 0 : r.int(-9, 9), melody = tune.slice(from, from + m).map((x) => x + up)
    while (melody.length < m) melody.push(r.int(0, 9))
    if (!big && m > 1 && r.chance(0.25)) melody[r.int(1, m - 1)] += r.pick([-1, 1, 2])
    return { tune, melody }
  },
  worst: (n) => ({ tune: Array(n).fill(0), melody: Array(Math.max(1, n >> 1)).fill(5) }),

  approaches: [
    {
      id: 'try-every-place',
      name: 'Play it from every note',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'A tune of n notes has up to n places to begin. At each of them up to m notes of the melody are compared, until one is wrong.',
      idea: [
        'Put the first note of the melody onto a note of the tune. With that the height is settled: the whole melody is moved by the difference of these two notes.',
        'Now compare the other notes one after the other, each moved by the same amount. At the first wrong one give up, and try the next note of the tune.',
      ],
      right: 'The first notes have to fall together, so there is only one height to try at each place. If all notes agree at this height, the steps agree as well. If one does not, no other height could save it, because then the first note would be wrong.',
      use: 'For real tunes: there, hardly any attempt gets past the second or third note, and nothing has to be prepared.',
      views: { tune: { type: 'row', label: 'tune' }, melody: { type: 'row', label: 'melody, moved to this height', index: false } },
      *steps({ tune, melody }) {
        const n = tune.length, m = melody.length, found = []
        yield { at: 'begin', say: `The melody is ${melody.join(', ')}. ${m > n ? 'It is longer than the tune, so there is no place to try.' : `Try it from ${n - m ? `place 0 to place ${n - m}` : 'place 0, the only one'}.`}`, vars: { m }, tune: { cells: tune }, melody: { cells: melody } }
        for (let start = 0; start + m <= n; start++) {
          const shift = tune[start] - melody[0], here = melody.map((x) => x + shift)
          let k = 1
          while (k < m && tune[start + k] === here[k]) k++
          const ok = k === m, fit = range(0, k)
          if (ok) found.push(start)
          const say = m === 1 ? `Place ${start}: one note, moved onto the ${tune[start]}. There is nothing else to compare.` : ok ? `Place ${start}: ${moved(shift)} the melody is ${here.join(', ')}. That is what the tune plays.` : `Place ${start}: ${moved(shift)}, note ${k + 1} of the melody is ${here[k]}. The tune plays ${tune[start + k]}.`
          yield { at: ['start', 'compare', ...(k > 1 ? ['fits'] : []), 'whole', ...(ok ? ['found'] : [])], say, vars: { start, shift }, tune: { cells: tune, at: { start }, tone: { good: ok ? fit.map((i) => start + i) : [], kept: ok ? [] : fit.map((i) => start + i), bad: ok ? [] : [start + k] } }, melody: { cells: here, shift: start, tone: { good: ok ? fit : [], kept: ok ? [] : fit, bad: ok ? [] : [k] } } }
        }
        yield { at: 'end', say: `${m > n ? 'Nothing to try, nothing found' : `All places are tried. The melody begins at ${places(found)}`}.`, vars: {}, tune: { cells: tune, tone: { good: found } }, melody: { cells: melody } }
        return found
      },
      code: {
        python: `
def places_of_melody(tune, melody):
    m, places = len(melody), []                          #@ begin
    for start in range(len(tune) - m + 1):               #@ start
        shift, k = tune[start] - melody[0], 1            #@ start
        while k < m and tune[start + k] == melody[k] + shift:   #@ compare
            k += 1                                       #@ fits
        if k == m:                                       #@ whole
            places.append(start)                         #@ found
    return places                                        #@ end
`,
        js: `
function placesOfMelody(tune, melody) {
  const m = melody.length, places = [];                  //@ begin
  for (let start = 0; start + m <= tune.length; start++) {     //@ start
    const shift = tune[start] - melody[0];               //@ start
    let k = 1;                                           //@ start
    while (k < m && tune[start + k] === melody[k] + shift) {   //@ compare
      k++;                                               //@ fits
    }
    if (k === m) {                                       //@ whole
      places.push(start);                                //@ found
    }
  }
  return places;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfMelody(int[] tune, int[] melody) {
    int m = melody.length;                               //@ begin
    List<Integer> places = new ArrayList<>();            //@ begin
    for (int start = 0; start + m <= tune.length; start++) {   //@ start
      int shift = tune[start] - melody[0], k = 1;        //@ start
      while (k < m && tune[start + k] == melody[k] + shift) {  //@ compare
        k++;                                             //@ fits
      }
      if (k == m) {                                      //@ whole
        places.add(start);                               //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placesOfMelody(const vector<int>& tune, const vector<int>& melody) {
  int n = tune.size(), m = melody.size();                //@ begin
  vector<int> places;                                    //@ begin
  for (int start = 0; start + m <= n; start++) {         //@ start
    int shift = tune[start] - melody[0], k = 1;          //@ start
    while (k < m && tune[start + k] == melody[k] + shift) {    //@ compare
      k++;                                               //@ fits
    }
    if (k == m) {                                        //@ whole
      places.push_back(start);                           //@ found
    }
  }
  return places;                                         //@ end
}
`,
      },
    },
    {
      id: 'fingerprint-at-every-height',
      name: 'One fingerprint for all heights',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One step per note for the fingerprints of the melody, of the ones and of all beginnings of the tune. Then a few steps per place. All of it is done twice, once for each prime.',
      idea: [
        'Read the notes as digits of one large number: 2, 4, 3, 5 becomes 2435. That is a fingerprint of the row, and a single comparison replaces m of them.',
        'What does a move by 3 keys do to it? Every digit grows by 3, so the number grows by 3 · 1111. Work out two numbers, one for the melody and one for a row of ones, and you know the fingerprint of the melody at every height.',
        'The fingerprint of a piece of the tune comes from two beginnings: cut the shorter one off the longer one. The drawing shows whole numbers with the base 10. The code takes a larger base and keeps only the remainders by two primes, since the numbers would be far too long.',
      ],
      right: 'A piece is the melody exactly if it equals the melody moved by the difference of the first notes. Adding the same amount to every digit adds that amount times the row of ones, so both sides have the same remainders and no place is missed. Two different rows can share both remainders, but there are about 4,500,000,000,000,000 pairs of remainders, so this hardly ever happens.',
      use: 'When several melodies of the same length are searched in one tune: the fingerprints of the tune are needed only once.',
      views: { tune: { type: 'row', label: 'tune' }, sum: { type: 'grid', look: 'table', label: 'fingerprints' } },
      *steps({ tune, melody }) {
        const n = tune.length, m = melody.length, found = [], left = ['melody', 'move × ones', 'both together', 'piece of the tune']
        const fits = range(0, n - m + 1).filter((s) => melody.every((x, k) => x + tune[s] - melody[0] === tune[s + k]))
        const base = [10, 100, 10000, 100000000].find((b) => range(0, n - m + 1).every((s) => (digits(melody.map((x) => x + tune[s] - melody[0]), b) === digits(tune.slice(s, s + m), b)) === fits.includes(s)))
        const wanted = digits(melody, base), ones = digits(melody.map(() => 1), base), table = (rows, tone = {}) => ({ rows: [0, 1, 2, 3].map((i) => [rows[i] === undefined ? '' : `${rows[i]}`]), left, tone })
        yield { at: 'melody', say: `Read as digits, the melody ${melody.join(', ')} gives ${wanted}, and ${m === 1 ? 'a single one' : `a row of ${m} ones`} gives ${ones}.`, vars: { wanted: `${wanted}`, ones: `${ones}` }, tune: { cells: tune }, sum: table([wanted], { now: [[0, 0]] }) }
        yield { at: 'tune', say: 'Do the same for every beginning of the tune. From two of them comes the number of any piece between.', vars: { wanted: `${wanted}`, ones: `${ones}` }, tune: { cells: tune, tone: { now: range(0, n) } }, sum: table([wanted]) }
        for (let start = 0; start + m <= n; start++) {
          const shift = tune[start] - melody[0], piece = digits(tune.slice(start, start + m), base), both = wanted + BigInt(shift) * ones, ok = both === piece
          if (ok) found.push(start)
          yield { at: ['look', ...(ok ? ['found'] : [])], say: `Place ${start}: ${moved(shift)}. ${shift ? `${wanted} ${shift > 0 ? 'plus' : 'minus'} ${Math.abs(shift)} times ${ones} is ${both}` : `Nothing to add, so it stays ${both}`}. The piece gives ${ok ? 'the same' : piece}.`, vars: { start, shift }, tune: { cells: tune, at: { start }, span: { piece: [start, start + m - 1] }, tone: ok ? { good: range(start, start + m) } : {} }, sum: table([wanted, BigInt(shift) * ones, both, piece], { [ok ? 'good' : 'bad']: [[2, 0], [3, 0]] }) }
        }
        yield { at: 'end', say: `${m > n ? 'The melody is longer than the tune, so there is no piece to compare' : `The melody begins at ${places(found)}`}.`, vars: {}, tune: { cells: tune, tone: { good: found } }, sum: table([wanted]) }
        return found
      },
      code: {
        python: `
def places_of_melody(tune, melody):
    m, base = len(melody), 3000017
    places = list(range(len(tune) - m + 1))
    for prime in (67108859, 67108837):
        wanted, ones, high, beginnings = 0, 0, 1, [0]
        for note in melody:                              #@ melody
            wanted = (wanted * base + note) % prime      #@ melody
            ones = (ones * base + 1) % prime             #@ melody
            high = high * base % prime                   #@ melody
        for note in tune:                                #@ tune
            beginnings.append((beginnings[-1] * base + note) % prime)   #@ tune
        fits = []
        for start in places:                             #@ look
            shift = tune[start] - melody[0]              #@ look
            piece = beginnings[start + m] - beginnings[start] * high    #@ look
            if (wanted + shift * ones - piece) % prime == 0:            #@ look
                fits.append(start)                       #@ found
        places = fits
    return places                                        #@ end
`,
        js: `
function placesOfMelody(tune, melody) {
  const n = tune.length, m = melody.length, base = 3000017;
  let places = [];
  for (let start = 0; start + m <= n; start++) places.push(start);
  for (const prime of [67108859, 67108837]) {
    let wanted = 0, ones = 0, high = 1;
    for (const note of melody) {                         //@ melody
      wanted = (wanted * base + note) % prime;           //@ melody
      ones = (ones * base + 1) % prime;                  //@ melody
      high = (high * base) % prime;                      //@ melody
    }
    const beginnings = [0];
    for (let i = 0; i < n; i++) {                        //@ tune
      beginnings.push((beginnings[i] * base + tune[i]) % prime);        //@ tune
    }
    const fits = [];
    for (const start of places) {                        //@ look
      const shift = tune[start] - melody[0];             //@ look
      const piece = beginnings[start + m] - beginnings[start] * high;   //@ look
      if ((wanted + shift * ones - piece) % prime === 0) {              //@ look
        fits.push(start);                                //@ found
      }
    }
    places = fits;
  }
  return places;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfMelody(int[] tune, int[] melody) {
    int n = tune.length, m = melody.length;
    long base = 3000017;
    List<Integer> places = new ArrayList<>();
    for (int start = 0; start + m <= n; start++) places.add(start);
    for (long prime : new long[] {67108859, 67108837}) {
      long wanted = 0, ones = 0, high = 1;
      for (int note : melody) {                          //@ melody
        wanted = (wanted * base + note) % prime;         //@ melody
        ones = (ones * base + 1) % prime;                //@ melody
        high = high * base % prime;                      //@ melody
      }
      long[] beginnings = new long[n + 1];
      for (int i = 0; i < n; i++) {                      //@ tune
        beginnings[i + 1] = (beginnings[i] * base + tune[i]) % prime;   //@ tune
      }
      List<Integer> fits = new ArrayList<>();
      for (int start : places) {                         //@ look
        long shift = tune[start] - melody[0];            //@ look
        long piece = beginnings[start + m] - beginnings[start] * high;  //@ look
        if ((wanted + shift * ones - piece) % prime == 0) {             //@ look
          fits.add(start);                               //@ found
        }
      }
      places = fits;
    }
    return places.stream().mapToInt(Integer::intValue).toArray();       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placesOfMelody(const vector<int>& tune, const vector<int>& melody) {
  int n = tune.size(), m = melody.size();
  const long long base = 3000017;
  vector<int> places;
  for (int start = 0; start + m <= n; start++) places.push_back(start);
  for (long long prime : {67108859LL, 67108837LL}) {
    long long wanted = 0, ones = 0, high = 1;
    for (int note : melody) {                            //@ melody
      wanted = (wanted * base + note) % prime;           //@ melody
      ones = (ones * base + 1) % prime;                  //@ melody
      high = high * base % prime;                        //@ melody
    }
    vector<long long> beginnings(n + 1, 0);
    for (int i = 0; i < n; i++) {                        //@ tune
      beginnings[i + 1] = (beginnings[i] * base + tune[i]) % prime;     //@ tune
    }
    vector<int> fits;
    for (int start : places) {                           //@ look
      long long shift = tune[start] - melody[0];         //@ look
      long long piece = beginnings[start + m] - beginnings[start] * high;   //@ look
      if ((wanted + shift * ones - piece) % prime == 0) {               //@ look
        fits.push_back(start);                           //@ found
      }
    }
    places = fits;
  }
  return places;                                         //@ end
}
`,
      },
    },
    {
      id: 'search-the-steps',
      name: 'Search the steps, not the notes',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'Each step of the tune is read once. What fits grows by at most 1 per step, so it can fall back at most n times in all. The table for the melody is made in the same way.',
      idea: [
        'Moving a melody changes every note, but no step between two notes. So write down the steps of the melody, and look for them among the steps of the tune. What was a question about heights is now a plain search.',
        'Read the tune once and remember how many steps of the melody fit right now. If the next one does not fit, do not begin at zero: the last steps you have read can be the first steps of the melody again. A table says how many.',
        'The same table helps after a hit. And a melody of one note has no steps, so it is played at every place.',
      ],
      right: 'The first note and all steps together give every other note. So two rows have the same steps exactly if one of them is the other one, moved as a whole. The count is always the longest beginning of the melody that ends at the current note. When it has to shrink, the table gives the next shorter beginning that ends there too, so no start is jumped over that could still become a hit.',
      use: 'When the tune is long, or when it is still being played: each note is needed only together with the one before it.',
      views: { tune: { type: 'row', label: 'tune' }, steps: { type: 'row', label: 'steps of the tune', index: false }, melody: { type: 'row', label: 'steps of the melody', index: false } },
      *steps({ tune, melody }) {
        const n = tune.length, m = melody.length - 1, want = stepsOf(melody), all = stepsOf(tune), back = Array(Math.max(0, m)).fill(0), found = []
        const low = (shift, tone = {}) => { const cells = want.slice(0, Math.max(0, n - 1 - shift)).map(signed); return { cells, shift: cells.length ? shift : 0, tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.filter((x) => x < cells.length)])) } }
        const read = (i, tone = {}) => ({ cells: range(1, n).map((j) => (j <= i ? signed(all[j - 1]) : '')), tone })
        if (m === 0) {
          yield { at: 'single', say: `One note has no steps. So the melody is played on ${n === 1 ? 'the only note' : `each of the ${n} notes`} of the tune.`, vars: {}, tune: { cells: tune, tone: { good: range(0, n) } }, steps: read(0), melody: { cells: [] } }
          return range(0, n)
        }
        yield { at: 'steps', say: `The melody ${melody.join(', ')} takes the ${m === 1 ? 'step' : 'steps'} ${listed(want.map(signed))}. At any height ${m === 1 ? 'it is' : 'they are'} the same.`, vars: { m }, tune: { cells: tune }, steps: read(0), melody: { cells: want.slice(0, Math.max(n - 1, m)).map(signed), tone: { now: range(0, m) } } }
        for (let i = 1, k = 0; i < m; i++) { while (k > 0 && want[i] !== want[k]) k = back[k - 1]; if (want[i] === want[k]) k++; back[i] = k }
        if (m > 1) { const b = back[m - 1]; yield { at: 'table', say: b ? `The last ${b === 1 ? 'step is' : `${b} steps are`} the same as the first ${b === 1 ? 'one' : b}. So after a hit, ${b} of ${m} ${b === 1 ? 'is' : 'are'} done already. The table: ${back.join(', ')}.` : `After each step, count how many of the last ones are also the first ones. The table: ${back.join(', ')}.`, vars: { m }, tune: { cells: tune }, steps: read(0), melody: { cells: want.map(signed), tone: b ? { pair: range(0, b), now: range(Math.max(b, m - b), m) } : {} } } }
        for (let i = 1, k = 0; i < n; i++) {
          const step = all[i - 1], before = k
          while (k > 0 && (k === m || step !== want[k])) k = back[k - 1]
          const kept = k, ok = step === want[k]
          if (ok) k++
          const hit = k === m, fell = before > kept || (before === m)
          if (hit) found.push(i - m)
          const way = fell ? (before === m ? `After the hit ${kept ? `${kept === 1 ? '1 step stays' : `${kept} steps stay`} good` : 'nothing stays'}. ` : `${signed(want[before])} was due. ${kept ? `Keep ${kept === 1 ? '1 step' : `${kept} steps`}. ` : 'Nothing can be kept. '}`) : ''
          const say = `From ${tune[i - 1]} to ${tune[i]} it is ${signed(step)}. ${way}${hit ? `That completes the melody, it began at place ${i - m}.` : ok ? `${fell ? 'Now' : 'It fits,'} ${k} of ${m}.` : 'This is not the first step either.'}`
          const spots = range(i - k, i)
          yield { at: ['read', ...(fell ? ['back'] : []), ...(ok ? ['fits'] : []), ...(hit ? ['found'] : [])], say, vars: { k }, tune: { cells: tune, tone: { [hit ? 'good' : 'now']: hit ? range(i - m, i + 1) : [i - 1, i] } }, steps: read(i, hit ? { good: spots } : ok ? { kept: spots.slice(0, -1), now: [i - 1] } : { bad: [i - 1] }), melody: low(ok ? i - k : i, hit ? { good: range(0, m) } : { kept: range(0, k) }) }
        }
        yield { at: 'end', say: `The tune is over. The melody begins at ${places(found)}.`, vars: {}, tune: { cells: tune, tone: { good: found } }, steps: read(n), melody: { cells: want.map(signed) } }
        return found
      },
      code: {
        python: `
def places_of_melody(tune, melody):
    m = len(melody) - 1
    if m == 0:
        return list(range(len(tune)))                    #@ single
    want = [melody[i + 1] - melody[i] for i in range(m)]     #@ steps
    back, k = [0] * m, 0
    for i in range(1, m):                                #@ table
        while k > 0 and want[i] != want[k]:              #@ table
            k = back[k - 1]
        if want[i] == want[k]:                           #@ table
            k += 1
        back[i] = k                                      #@ table
    places, k = [], 0
    for i in range(1, len(tune)):                        #@ read
        step = tune[i] - tune[i - 1]                     #@ read
        while k > 0 and (k == m or step != want[k]):     #@ read
            k = back[k - 1]                              #@ back
        if step == want[k]:                              #@ read
            k += 1                                       #@ fits
        if k == m:                                       #@ read
            places.append(i - m)                         #@ found
    return places                                        #@ end
`,
        js: `
function placesOfMelody(tune, melody) {
  const m = melody.length - 1, places = [], want = [];
  if (m === 0) return tune.map((_, i) => i);             //@ single
  for (let i = 0; i < m; i++) want.push(melody[i + 1] - melody[i]);   //@ steps
  const back = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {                   //@ table
    while (k > 0 && want[i] !== want[k]) k = back[k - 1];      //@ table
    if (want[i] === want[k]) k++;                        //@ table
    back[i] = k;                                         //@ table
  }
  for (let i = 1, k = 0; i < tune.length; i++) {         //@ read
    const step = tune[i] - tune[i - 1];                  //@ read
    while (k > 0 && (k === m || step !== want[k])) {     //@ read
      k = back[k - 1];                                   //@ back
    }
    if (step === want[k]) {                              //@ read
      k++;                                               //@ fits
    }
    if (k === m) {                                       //@ read
      places.push(i - m);                                //@ found
    }
  }
  return places;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfMelody(int[] tune, int[] melody) {
    int n = tune.length, m = melody.length - 1;
    List<Integer> places = new ArrayList<>();
    for (int i = 0; m == 0 && i < n; i++) places.add(i);       //@ single
    int[] want = new int[m], back = new int[m];
    for (int i = 0; i < m; i++) want[i] = melody[i + 1] - melody[i];   //@ steps
    for (int i = 1, k = 0; i < m; i++) {                 //@ table
      while (k > 0 && want[i] != want[k]) k = back[k - 1];     //@ table
      if (want[i] == want[k]) k++;                       //@ table
      back[i] = k;                                       //@ table
    }
    for (int i = 1, k = 0; m > 0 && i < n; i++) {        //@ read
      int step = tune[i] - tune[i - 1];                  //@ read
      while (k > 0 && (k == m || step != want[k])) {     //@ read
        k = back[k - 1];                                 //@ back
      }
      if (step == want[k]) {                             //@ read
        k++;                                             //@ fits
      }
      if (k == m) {                                      //@ read
        places.add(i - m);                               //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placesOfMelody(const vector<int>& tune, const vector<int>& melody) {
  int n = tune.size(), m = melody.size() - 1;
  vector<int> places, want(m), back(m, 0);
  for (int i = 0; m == 0 && i < n; i++) places.push_back(i);   //@ single
  for (int i = 0; i < m; i++) want[i] = melody[i + 1] - melody[i];     //@ steps
  for (int i = 1, k = 0; i < m; i++) {                   //@ table
    while (k > 0 && want[i] != want[k]) k = back[k - 1];       //@ table
    if (want[i] == want[k]) k++;                         //@ table
    back[i] = k;                                         //@ table
  }
  for (int i = 1, k = 0; m > 0 && i < n; i++) {          //@ read
    int step = tune[i] - tune[i - 1];                    //@ read
    while (k > 0 && (k == m || step != want[k])) {       //@ read
      k = back[k - 1];                                   //@ back
    }
    if (step == want[k]) {                               //@ read
      k++;                                               //@ fits
    }
    if (k == m) {                                        //@ read
      places.push_back(i - m);                           //@ found
    }
  }
  return places;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the notes themselves',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length, places = [];
  for (let start = 0; start + m <= tune.length; start++) {
    let k = 0;
    while (k < m && tune[start + k] === melody[k]) k++;
    if (k === m) places.push(start);
  }
  return places;
}
`,
    },
    {
      name: 'Looks only at up and down',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length, places = [];
  const way = (row, i) => Math.sign(row[i] - row[i - 1]);
  for (let start = 0; start + m <= tune.length; start++) {
    let k = 1;
    while (k < m && way(tune, start + k) === way(melody, k)) k++;
    if (k === m) places.push(start);
  }
  return places;
}
`,
    },
    {
      name: 'Goes on behind a hit',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length, places = [];
  let start = 0;
  while (start + m <= tune.length) {
    const shift = tune[start] - melody[0];
    let k = 1;
    while (k < m && tune[start + k] === melody[k] + shift) k++;
    if (k === m) {
      places.push(start);
      start += m;
    } else {
      start++;
    }
  }
  return places;
}
`,
    },
    {
      name: 'Starts over when a step fails',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length - 1, places = [], want = [];
  if (m === 0) return tune.map((_, i) => i);
  for (let i = 0; i < m; i++) want.push(melody[i + 1] - melody[i]);
  for (let i = 1, k = 0; i < tune.length; i++) {
    const step = tune[i] - tune[i - 1];
    if (k === m || step !== want[k]) k = 0;
    if (step === want[k]) k++;
    if (k === m) places.push(i - m);
  }
  return places;
}
`,
    },
    {
      name: 'Searches the steps as a text',
      js: `
function placesOfMelody(tune, melody) {
  if (melody.length === 1) return tune.map((_, i) => i);
  const steps = (notes) => notes.slice(1).map((note, i) => note - notes[i]).join(',');
  const text = steps(tune), word = steps(melody), places = [];
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    places.push(text.slice(0, at).split(',').length - 1);
  }
  return places;
}
`,
    },
    {
      name: 'Finds no place for a single note',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length - 1, places = [], want = [];
  for (let i = 0; i < m; i++) want.push(melody[i + 1] - melody[i]);
  for (let end = m; m > 0 && end < tune.length; end++) {
    let k = 0;
    while (k < m && tune[end - m + k + 1] - tune[end - m + k] === want[k]) k++;
    if (k === m) places.push(end - m);
  }
  return places;
}
`,
    },
    {
      name: 'Stops one place too early',
      js: `
function placesOfMelody(tune, melody) {
  const m = melody.length, places = [];
  for (let start = 0; start < tune.length - m; start++) {
    const shift = tune[start] - melody[0];
    let k = 1;
    while (k < m && tune[start + k] === melody[k] + shift) k++;
    if (k === m) places.push(start);
  }
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'Searching for the notes', text: 'The melody can be played at any height, so its own notes need not occur at all. In the first sample 2, 4, 3, 5 stands nowhere, and still there are two hits.', wrong: 'Compares the notes themselves', shows: { tune: [3, 4], melody: [1, 2] } },
    { title: 'Only the direction counts', text: 'Up, down, up is not enough. A step of 3 is another step than one of 2. Which piece has the same ups and downs, whatever their size, is a question of its own, and a harder one.', wrong: 'Looks only at up and down', shows: { tune: [1, 4], melody: [1, 2] } },
    { title: 'Everything is lost when a step fails', text: 'After 0, 1, 2, 3 the step of 2 comes one note later than expected. The last two steps are still a good beginning. Somebody who goes back to zero there misses the hit.', wrong: 'Starts over when a step fails', shows: { tune: [0, 1, 2, 3, 5], melody: [0, 1, 2, 4] } },
    { title: 'Steps joined to a text', text: 'With commas between them the steps can be searched by a ready-made function. But “2,3” also stands in “12,3” and in “-2,3”. A comma in front and behind is needed on both sides.', wrong: 'Searches the steps as a text', shows: { tune: [0, 12, 15], melody: [0, 2, 5] } },
    { title: 'Notes and steps are counted alike', text: 'A row of m notes has m − 1 steps. So a hit that ends at note i began at note i − (m − 1), and with a single note there is no step to search for.', wrong: 'Finds no place for a single note', shows: { tune: [6, 2], melody: [1] } },
  ],
  questions: [
    { q: 'What if the melody may also be played upside down?', a: 'Then each step goes the other way. Turn the sign of all steps of the melody, search a second time, and join both lists of places. A melody that only repeats one note is found twice, so remove double places.' },
    { q: 'How do I ignore jumps by a whole octave?', a: 'An octave has 12 keys. Keep only the remainder of each step by 12, counted so that it is never negative, in the tune and in the melody. Then +14 and +2 are the same step, and the search stays as it is.' },
    { q: 'And if the notes also have lengths?', a: 'Make a pair of each step: how far it goes, and by which factor the length of the note changes. A faster performance changes all lengths by the same factor, so the pairs stay the same. Compare the factors as fractions, not as rounded numbers.' },
    { q: 'Is trying every place really slow?', a: 'For real music hardly ever, because most attempts fail after a few notes. It gets slow when much repeats: a tune of 200,000 equal notes and a melody of 100,000 need 10 billion comparisons.' },
    { q: 'Why two primes for the fingerprints?', a: 'Each place is a chance for two different rows to have the same remainder. With one prime near 67 million and 200,000 places, that would happen in about one of 300 searches. With a second one it practically never does.' },
  ],
  related: ['find-a-word-in-a-text', 'find-a-row-with-the-same-ups-and-downs', 'find-a-word-when-its-letters-are-renamed', 'longest-border-of-every-beginning', 'spot-a-word-in-a-stream', 'fingerprint-of-a-text'],
}
