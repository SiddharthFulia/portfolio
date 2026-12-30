// Names of players. The page and the server use the same rules, so the page can say
// at once what is wrong. Never throws.

import { LIMITS } from './protocol.js';

const [LEAST, MOST] = LIMITS.name;

/** { name } or { why: a sentence for the player }. */
export function cleanName(raw) {
  const name = typeof raw === 'string' ? raw.slice(0, 200).normalize('NFKC').replace(/\s+/g, ' ').trim() : '';
  const n = [...name].length;
  if (n < LEAST || n > MOST) return { why: `A name has ${LEAST} to ${MOST} letters.` };
  if (!/^[\p{L}\p{M}\p{Nd} ]+$/u.test(name)) return { why: 'Letters, digits and spaces only, please.' };
  return { name };
}
