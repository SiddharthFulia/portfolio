// node scripts/ml/data/sentences.mjs      writes src/ml/data/real/sentences.js
// 2,400 invented sentences with a known structure, for models that learn from words: who wears what, which animal lives where, which town
// belongs to which land. Patterns with weights in front of them; the chance comes from a seed, so the text is always the same.
import { writeFileSync } from 'node:fs'
import { makeRng } from '../../../src/ml/core/rng.js'
const rng = makeRng('sentences'), one = (...l) => rng.pick(l.flat())
const royal = [['king', 'queen'], ['prince', 'princess']], grown = [['man', 'woman'], ['father', 'mother'], ['brother', 'sister']], young = [['boy', 'girl'], ['son', 'daughter']]
const his = ['his', 'her'], he = ['he', 'she'], him = ['him', 'her']
const animals = ['dog', 'cat', 'horse', 'cow', 'sheep', 'bird'], wild = ['wolf', 'fox', 'bear', 'lion']
const foods = ['bread', 'soup', 'rice', 'cheese', 'cake', 'fish'], fruits = ['apples', 'grapes', 'plums'], drinks = ['tea', 'coffee', 'milk', 'water', 'juice']
const cars = ['car', 'bus', 'train', 'boat'], rooms = ['kitchen', 'garden', 'house', 'school'], clothes = ['coat', 'hat', 'shirt', 'scarf'], colours = ['red', 'blue', 'green', 'white', 'black']
const lands = [['paris', 'france', 'french'], ['rome', 'italy', 'italian'], ['tokyo', 'japan', 'japanese'], ['madrid', 'spain', 'spanish'], ['cairo', 'egypt', 'arabic'], ['delhi', 'india', 'hindi']]
const big = ['big', 'large'], small = ['small', 'little']
const g = () => rng.int(2)
const person = (s) => one(one(royal)[s], one(grown)[s], one(grown)[s], one(young)[s], one(young)[s])
const kinds = [
  [6, () => { const s = g(); return `the ${one(royal)[s]} wears ${his[s]} ${one('crown', 'golden crown', 'golden ring')}` }],
  [6, () => { const s = g(); return `the ${one(royal)[s]} ${one('rules the land from', 'lives in', 'sleeps in')} the ${one('palace', 'castle')}` }],
  [3, () => { const s = g(); return `the ${one(royal)[s]} sits on ${his[s]} throne in the ${one('palace', 'castle')}` }],
  [6, () => { const s = g(); return `the ${one(grown)[s]} ${one('goes to work', 'works in the office', 'comes home from work')} and ${he[s]} ${one('is tired', 'takes the ' + one(cars))}` }],
  [6, () => { const s = g(); return `the ${one(young)[s]} ${one('goes to school with', 'plays in the garden with', 'learns to read with')} ${his[s]} ${one('friends', 'book', 'ball', 'teacher')}` }],
  [6, () => { const s = g(); return `the ${one(grown)[s]} ${one('loves', 'helps', 'calls')} ${his[s]} ${one('son', 'daughter', 'friends')}` }],
  [5, () => { const s = g(); return `the ${person(s)} wears ${his[s]} ${one(colours)} ${one(clothes)}` }],
  [9, () => { const s = g(); return `the ${person(s)} ${one('eats', 'cooks', 'buys')} ${one(foods, fruits)} ${one('in the kitchen', 'for dinner', 'for lunch')}` }],
  [7, () => { const s = g(); return `the ${person(s)} drinks ${one('a cup of', 'a glass of', 'some')} ${one(drinks)} ${one('in the morning', 'in the evening', 'with ' + one(foods))}` }],
  [6, () => `the ${one(drinks.slice(0, 4), 'soup')} is ${one('very', 'too', 'still')} ${one('hot', 'cold', 'warm')}`],
  [4, () => `the ${one('weather', 'wind', 'day', 'night')} is ${one('very', 'too', 'still')} ${one('hot', 'cold', 'warm')} in ${one('summer', 'winter')}`],
  [9, () => `the ${one(one(big), one(small))} ${one(animals)} ${one('eats grass', 'sleeps', 'drinks water', 'runs', 'plays')} ${one('on the farm', 'in the field', 'in the garden')}`],
  [6, () => `the ${one(one(big), one(small))} ${one(wild)} ${one('hunts', 'sleeps', 'runs', 'hides')} ${one('in the forest', 'at night', 'in the mountains')}`],
  [4, () => `the ${one(wild)} hunts the ${one(animals)} ${one('in the field', 'at night')}`],
  [8, () => `the ${one(colours)} ${one(cars)} ${one('stops at the station', 'drives to town', 'leaves the town', 'is late again', 'is very fast', 'is too slow')}`],
  [5, () => { const s = g(); return `the ${person(s)} takes the ${one(cars)} to ${one('town', 'the station', one(lands)[0])}` }],
  [5, () => { const [c, l] = one(lands); return `${c} is the capital of ${l}` }],
  [7, () => { const [c, l, t] = one(lands); return `people in ${one(c, l)} speak ${t}` }],
  [4, () => { const [c, l, t] = one(lands); return `the ${t} ${one('people', 'food', 'language')} ${one('of', 'in')} ${one(c, l)} ${one('is famous', 'is old')}`.replace('people of', 'food of').replace('people in', 'food in') }],
  [4, () => { const s = g(); return `the ${one(grown)[s]} keeps ${his[s]} money in the bank` }],
  [3, () => `the bank lends money to the ${one('man', 'woman')}`],
  [5, () => `the ${one('boat', 'fish', 'bird', 'cow')} ${one('rests', 'sleeps', 'waits')} at the bank of the river`],
  [4, () => `the ${one('river', 'water')} ${one('flows', 'runs')} ${one('through the forest', 'through the field', 'past the town')}`],
]
const all = kinds.reduce((a, [w]) => a + w, 0), lines = []
while (lines.length < 2400) { let u = rng.next() * all; for (const [w, f] of kinds) { u -= w; if (u < 0) { lines.push(f()); break } } }
const head = '// 2,400 invented sentences, one on each line, written by scripts/ml/data/sentences.mjs. Read by ../real.js.'
writeFileSync(new URL('../../../src/ml/data/real/sentences.js', import.meta.url), `${head}\nexport default {\n  lines: ${JSON.stringify(lines.join('\n'))},\n}\n`)
