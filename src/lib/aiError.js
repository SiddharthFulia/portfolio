import { plain } from './plainError'

// The free AI providers answer with their own billing text ("Add a card…",
// "credits depleted") when an account runs dry. Visitors can't act on that.
export const aiError = (msg) => /credits|billing|add a card/i.test(msg || '')
  ? 'The free AI provider behind this is out of credits right now. Please try again another day.'
  : plain(msg)
