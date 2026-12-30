// The rules of Wordle without a browser.  node scripts/test-wordle.mjs
import { ANSWERS, VALID_GUESSES } from '../src/pages/arcade/wordleWords.js'
import { COLS, keyMarks, markGuess, pickAnswer, refusal, shareText } from '../src/pages/arcade/wordle/engine.js'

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
ok('the answer is drawn from the common words', Array.from({ length: 500 }, () => pickAnswer(next)).every((w) => ANSWERS.includes(w)) && pickAnswer(() => 0.999999) === ANSWERS.at(-1))
ok('the text to share', shareText(play('crepe', 'speed', 'crepe'), { won: true, rows: 6, hard: true }) === 'Wordle · Codex  2/6*\n⬛🟨🟩🟨⬛\n🟩🟩🟩🟩🟩')
ok('and of a lost word', shareText(play('crepe', 'mount'), { won: false, rows: 4 }) === 'Wordle · Codex  X/4\n⬛⬛⬛⬛⬛')

console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
