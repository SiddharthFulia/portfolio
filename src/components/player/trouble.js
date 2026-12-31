// Why progress is waiting (account.js), in words.
const TROUBLE = {
  away: 'Your account can’t be reached right now. Your progress stays here and goes on its way later.',
  out: 'You were logged out. Log in again, and everything goes on from here.',
  full: 'This account has no more room. What is saved stays.', // the server knows more, for instance that there is room again tomorrow
  size: 'Something you keep in a game has grown too large for your account. It stays in this browser.',
}

export const troubleWords = ({ trouble, say }) => (trouble === 'full' ? `${say ?? TROUBLE.full} What has no room waits in this browser.` : TROUBLE[trouble])
