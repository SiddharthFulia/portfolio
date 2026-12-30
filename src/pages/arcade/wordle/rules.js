// The words and the settings around Wordle.
export const DIFFICULTIES = {
  Easy:   { attempts: 8, hardMode: false, strictDict: false, everyday: true }, // hides only words a beginner knows
  Medium: { attempts: 6, hardMode: false, strictDict: false },
  Hard:   { attempts: 4, hardMode: true,  strictDict: true },
}

export const CUSTOM_SCHEMA = {
  attempts:   { label: 'Attempts',           min: 3, max: 10, step: 1, default: 6 },
  hardMode:   { label: 'Hints must be used', min: 0, max: 1,  step: 1, default: 0 },
  strictDict: { label: 'Only common words',  min: 0, max: 1,  step: 1, default: 0 },
}

export const CONTROLS = [
  { key: 'A-Z', label: 'Type' },
  { key: 'Enter', label: 'Submit' },
  { key: 'Bksp', label: 'Take back a letter' },
]

export const RULES = [
  { heading: 'Goal', body: 'Find the hidden word of five letters before the rows of the board run out. It is always a common English word.' },
  { heading: 'Controls', body: 'Type a word, with the keyboard or on the ticket machine, and press Enter. Backspace takes a letter back. Only real words are taken.' },
  { heading: 'What the flaps tell you', body: 'After each guess the flaps turn over and stop on a colour with a sign:\n• Green with a tick: right letter, right spot.\n• Yellow with two arrows: the letter is in the word, but in another spot.\n• Grey: not in the word.\nA letter you use twice is only marked twice if the word has it twice.' },
  { heading: 'The keys', body: 'The keys take on the best colour their letter has had. A letter that is not in the word goes dark.' },
  { heading: 'Streak', body: 'Every word you find makes your streak longer, and it is kept for your next visit. A lost word or "Give up" ends it.' },
  { heading: 'Hard mode', body: 'What you have found has to be used: a green letter stays in its spot, and a yellow one has to be in every guess after it. It can be switched before the first guess.' },
  { heading: 'Difficulty', body: 'Easy hides everyday words only and gives 8 guesses, Medium 6. Hard gives 4, with hard mode on, and takes common words only. Custom lets you set all three.' },
]
