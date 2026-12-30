// The rules of Wordle without a browser.  node scripts/test-wordle.mjs
import { ANSWERS, EVERYDAY, VALID_GUESSES } from '../src/pages/arcade/wordleWords.js'
import { COLS, keyMarks, markGuess, pickAnswer, refusal, shareText } from '../src/pages/arcade/wordle/engine.js'
import { DIFFICULTIES } from '../src/pages/arcade/wordle/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${right ? '' : ` ${more}`}`) }
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const play = (answer, ...guesses) => guesses.map((guess) => ({ guess, mark: markGuess(guess, answer) }))
const HARD = { hard: true }, OPEN = {}

for (const [guess, answer, mark] of [
  ['canal', 'canal', 'ggggg'],
  ['naana', 'canal', 'ygyxx'],
  ['speed', 'abide', 'xxyxy'],
  ['speed', 'erase', 'yxyyx'],
  ['speed', 'steal', 'gxgxx'],
  ['speed', 'crepe', 'xygyx'],
  ['allay', 'loyal', 'xyygy'],
  ['eerie', 'where', 'yxyxg'],
  ['llama', 'level', 'gyxxx'],
  ['geese', 'these', 'xxggg'],
  ['mummy', 'music', 'ggxxx'],
]) ok(`${guess} for ${answer} is ${mark}`, markGuess(guess, answer) === mark, markGuess(guess, answer))

const next = dice(11), any = (list) => list[Math.floor(next() * list.length)], all = [...VALID_GUESSES]
let odd = 0
for (let n = 0; n < 60000; n++) {
  const guess = any(all), answer = any(ANSWERS), mark = markGuess(guess, answer)
  for (const ch of new Set(guess)) {
    const at = [...guess].map((c, i) => (c === ch ? mark[i] : '')), found = at.filter((m) => m && m !== 'x').length
    const most = Math.min(guess.split(ch).length, answer.split(ch).length) - 1
    if (found !== most) odd++ // as many hits as both words share, never more
    if (at.lastIndexOf('y') > at.indexOf('x') && at.includes('x') && at.includes('y')) odd++ // copies are given from the left
  }
  if ([...mark].some((m, i) => (m === 'g') !== (guess[i] === answer[i]))) odd++
}
ok('60,000 pairs give as many hits as both words share', !odd, `${odd} do not`)

ok('a key keeps the best its letter has been', JSON.stringify(keyMarks(play('crepe', 'speed', 'crept', 'eerie'))) === JSON.stringify({ s: 'x', p: 'g', e: 'g', d: 'x', c: 'g', r: 'g', t: 'x', i: 'x' }), JSON.stringify(keyMarks(play('crepe', 'speed', 'crept', 'eerie'))))
ok('no guess, no marked keys', !Object.keys(keyMarks([])).length)

ok('four letters are not enough', refusal('cran', [], OPEN) === 'Not enough letters')
ok('a word nobody knows is refused', refusal('zzxqj', [], OPEN) === 'Not in the word list')
ok('a rare word is taken', refusal('aahed', [], OPEN) === null)
ok('but not when only common words count', refusal('aahed', [], { common: true }) === 'Not a common word')

const hint = play('crepe', 'speed') // xygyx: P somewhere, E third and once more
ok('without hard mode any word goes', refusal('mount', hint, OPEN) === null)
ok('a right spot has to stay', refusal('mount', hint, HARD) === 'Letter 3 must be E', refusal('mount', hint, HARD))
ok('a found letter has to come back', refusal('sheer', hint, HARD) === 'Use the letter P', refusal('sheer', hint, HARD))
ok('two found copies have to come back', refusal('opera', hint, HARD) === 'Use E 2 times', refusal('opera', hint, HARD))
ok('a guess that uses all hints is taken', refusal('crepe', hint, HARD) === null, refusal('crepe', hint, HARD))
ok('the answer is never refused in hard mode', Array.from({ length: 4000 }, () => { const answer = any(ANSWERS); return refusal(answer, play(answer, any(all), any(all), any(all)), { hard: true, common: true }) }).every((r) => r === null))

ok('the words have five letters and every answer may be guessed', ANSWERS.every((w) => w.length === COLS && VALID_GUESSES.has(w)))
ok('the answer is drawn from the common words', Array.from({ length: 500 }, () => pickAnswer(false, next)).every((w) => ANSWERS.includes(w)) && pickAnswer(false, () => 0.999999) === ANSWERS.at(-1))
ok('on Easy from the everyday ones', Array.from({ length: 500 }, () => pickAnswer(true, next)).every((w) => EVERYDAY.includes(w)) && EVERYDAY.every((w) => ANSWERS.includes(w)) && !ANSWERS.some((w, i) => ANSWERS.indexOf(w) !== i))
ok('the text to share', shareText(play('crepe', 'speed', 'crepe'), { won: true, rows: 6, hard: true }) === 'Wordle · Codex  2/6*\n⬛🟨🟩🟨⬛\n🟩🟩🟩🟩🟩')
ok('and of a lost word', shareText(play('crepe', 'mount'), { won: false, rows: 4 }) === 'Wordle · Codex  X/4\n⬛⬛⬛⬛⬛')

// Somebody plays. A beginner knows the everyday words, somebody with practice
// seven of ten of the others too, and nobody all of them. One clue in twenty is
// forgotten in every guess, and of the words that fit only one in four comes to
// mind. If none does, it is any word with the right spots, or just any word.
function someone(level, random) {
  const { attempts: rows, hardMode: hard, strictDict: common, everyday } = DIFFICULTIES[level], easy = new Set(EVERYDAY)
  const one = (list) => list[Math.floor(random() * list.length)], knows = ANSWERS.filter((w) => random() < (easy.has(w) ? 0.95 : level === 'Easy' ? 0.2 : 0.7))
  const answer = pickAnswer(everyday, random), history = []
  while (history.length < rows) {
    const clues = history.flatMap(({ guess, mark }) => [...mark].map((m, i) => ({ guess, mark, m, i }))).filter(() => random() > 0.05)
    const fits = (w) => clues.every(({ guess, mark, m, i }) => {
      const ch = guess[i], more = [...guess].some((c, k) => c === ch && mark[k] !== 'x')
      return m === 'g' ? w[i] === ch : w[i] !== ch && (m === 'y' ? w.includes(ch) : more || !w.includes(ch))
    })
    const mind = history.length ? knows.filter((w) => fits(w) && random() < 0.25) : knows, spots = clues.filter((c) => c.m === 'g')
    let guess = mind.length ? one(mind) : one(knows.filter((w) => spots.every((c) => w[c.i] === c.guess[c.i])))
    for (let t = 0; !guess || refusal(guess, history, { hard, common }); t++) guess = one(t < 200 ? knows : ANSWERS)
    history.push({ guess, mark: markGuess(guess, answer) })
    if (guess === answer) return history.length
  }
  return 0
}
// The floor: as many guesses, each any word the level takes, with no look at the colours.
function chance(level, random) {
  const { attempts, hardMode: hard, strictDict: common, everyday } = DIFFICULTIES[level], answer = pickAnswer(everyday, random), history = []
  while (history.length < attempts) {
    let guess
    do guess = all[Math.floor(random() * all.length)]; while (refusal(guess, history, { hard, common }))
    if (guess === answer) return 1
    history.push({ guess, mark: markGuess(guess, answer) })
  }
  return 0
}
for (const [level, least, most] of [['Easy', 0.8, 1], ['Medium', 0.3, 0.7], ['Hard', 0.001, 1]]) {
  const rounds = Array.from({ length: 1000 }, (_, seed) => someone(level, dice(seed * 7919 + 17))), won = rounds.filter(Boolean), share = won.length / rounds.length
  const floor = Array.from({ length: 1000 }, (_, seed) => chance(level, dice(seed * 7919 + 17))).filter(Boolean).length / 1000
  ok(`${level}: a player wins ${(share * 100).toFixed(1)} % of 1,000 words, in ${(won.reduce((a, b) => a + b, 0) / won.length).toFixed(1)} of ${DIFFICULTIES[level].attempts} tries; any words win ${(floor * 100).toFixed(1)} %`, share >= least && share <= most && share > floor + 0.2, `(${least * 100} to ${most * 100} % wanted, 20 more than any words)`)
}

console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
