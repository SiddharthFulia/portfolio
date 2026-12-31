// Why progress is waiting (account.js), in words: what happens with it, not where it lies.
const TROUBLE = {
  away: 'Your account can’t be reached right now. Play on, your progress follows by itself.',
  out: 'You were logged out. Log in again, and your progress goes on.',
  full: 'This account has no more room. What is in it stays.', // the server knows more, for instance that there is room again tomorrow
  size: 'Something you keep in a game has grown too large for your account. Your other devices don’t get it.',
}

export const troubleWords = ({ trouble, say }) => (trouble === 'full' ? `${say ?? TROUBLE.full} The rest follows when there is room.` : TROUBLE[trouble])
