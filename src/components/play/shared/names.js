// Names of players. The page and the server use the same rules, so the page can say at
// once what is wrong. Never throws.
//
// Insults are kept as hashes of a folded word, so that this file is no list of them.
// To add one:  node -e "import('./services/rooms/shared/names.js').then((n) => console.log(n.hashOf(n.fold('word'))))"
// INSIDE counts anywhere in a name. WHOLE counts as a word of its own only: many short
// ones are a part of harmless names and places (Scunthorpe, Nazia, Hancock, Shital).

import { LIMITS } from './protocol.js';

const [LEAST, MOST] = LIMITS.name;
const DIGITS = 6;                 // more could be a telephone number

const INSIDE = new Set([
  '12lcir2 14nrjb4 14qphqj 154nmj7 156n260 16isvmn 16izvzf 16p7s27 188j0ew 18fezcp 18hssvu 18sze9a 1bhgn0h 1br0xkn 1bsfis1 1cm4aeu 1cpudp2 1dyp965',
  '1ehk0eh 1ep1djl 1f7rjvw 1fljewa 1fp0kej 1fzqo9v 1g1jzqi 1g7yq9k 1guf11e 1hdjwgk 1hgsnl 1hoezny 1hu3upv 1ie07i0 1jiohji 1jsjeyq 1k1eqwl 1k3py6h',
  '1k6th4r 1ka8jxi 1kgou01 1knr6wj 1lgqcyd 1lz2t7k 1muaz7z 1mxngls 1n27yqx 1nqmf6a 1ojinon 1p6vvk2 1po9ixi 1q6t7xb 1qd31kr 1qun1pa 1reip01 1rk2dis',
  '1rs4lnf 1s8138c 1sb2dxi 1serfpz 1sex7d5 1t3vdew 1t8ggnu 1ua2ag8 1uakyus 1ual5c7 1uo1n2g 1uy5css 1vrj4eo 1vuxzoi 1vxqtc6 1wji11j 1wz183y 1xu92ud',
  '1y40kgy 1yh2a8k 1z0xfv7 24bla7 2owh67 2ylers 35lt3g 3dny6t 3lzbjl 4ejlfi 4pv1he 4zzv5k 5prcdc 5qyzpk 6oyyxm 7j1zqp 8dafbz 8wche5',
  '9c0qh0 akqsxz bacdqt beon7n c374nu d59g5r d8vyjg ddwndr dmod84 ei140y f164mm fww4w5 gn04ao hte56x i0oqav idq27l iyh1h3 j1227h',
  'j39hs9 jojc9i jt8bbj kg1bc8 lhabz5 mou96l mp90vt mtcu3g nn4qt7 nn5p6n nt59ez nxlim6 o5u8aq okilus oy9vfl punvu0 rcg8cz re1gil',
  'rjtphg sawkgp sfms1l ss5utd sv2lrg t7v4zm tivcsm ubstq3 ufm9wp up57o1 utkk2u v8tl6d xeg2e9 y0gnq9 z7rfre zicfmb zj68ui zmequ5',
].join(' ').split(' '));
const WHOLE = new Set([
  '10hsalb 11q94as 11urpkk 12jvsns 136a9kr 1483apq 15tgs7u 175ro3d 17lmvb9 1a0kgas 1axbqzr 1buecd2 1cj2vw5 1cv0c8c 1g0z1jn 1h7q3uy 1hnhb0z 1ib00xd',
  '1j8zv9t 1jhvft9 1ji209i 1jj1chc 1jr51x 1kcqfgy 1kh9ced 1mqn8kt 1myho19 1nwfvf3 1nz4wbs 1o9m1ob 1ojsq6a 1plm7cq 1q4sc7y 1qipygu 1rtgl1c 1s0wfm2',
  '1sojthw 1sze5ge 1szl34k 1tbivom 1tkkgwg 1tl9g1h 1u5foi4 1uo0a15 1v7neso 1w22zxc 1xwo26i 1y3w6pt 1yz7sdg 2caf87 3a7azy 3lcj8f 4j20c1 4jvdih',
  '7iaha9 7jeqy7 8y1ovs 9kthis 9oc7z5 a1pny6 b11qig b9jhl3 d4oimz g900jq gtj2el hn1j0t hv18hy ke2l40 kixftl kw2rjg kxwzm l7mbb4',
  'lyc97k m6i940 mblewo mcr7nu nesuzn o5dfw o8ysl3 pbfpps pz4h3o qxsqb2 rfyn4z rqnskc soon65 to75v8 un5b8y v3h30v vovol9 wv3ylp',
  'xllh4w ywoi5 zit3gc zm2dbk',
].join(' ').split(' '));
const [SHORTEST, LONGEST] = [2, 14];

// Who a player must not pretend to be: the people behind the site, and its computers.
const RESERVED = /^(admin|moderator|administra)|^(mods?|support|system|server|staff|official|owner|webmaster|root|sysadmin|helpdesk|computer|bot|fu[li]ia|админ|модератор|администратор|поддержка|管理员|管理員|客服|系统|系統|運営|관리자|운영자)$/u;
// In many typefaces a capital I, a small l and a 1 are the same line, so all of them are an i here.
const THE_OWNER = /s[iy]d+(h?art?h?a?)?.{0,3}fui+[iy]a/, isTheOwner = (text) => THE_OWNER.test(text.replace(/[l1]/g, 'i'));

// Greek, Cyrillic, small capitals, Cherokee, Lisu, and what else looks the same.
const LOOK_ALIKES = Object.fromEntries(Object.entries({
  a: 'аαɑᴀᎪꓮ', b: 'вβʙᏴᏏꓐ', c: 'сϲᴄᏟꓚ', d: 'ԁđᴅᎠᏧꓓ', e: 'еεєᴇᎬꓰ', f: 'ꓝᖴ', g: 'ɡɢᏀᏳꓖ', h: 'нһʜᎻᏂꓧ',
  i: 'іιıɪᎥꓲ', j: 'јᴊᎫꓙ', k: 'кκᴋᏦꓗ', l: 'ӏłʟᏞꓡ', m: 'мᴍᎷꓟ', n: 'ηпɴꓠ', o: 'оοσøᴏꓳ', p: 'рρᴘᏢꓑ',
  q: 'ԛ', r: 'гʀᎡᏒꓣ', s: 'ѕꜱᏕᏚꓢ', t: 'тτᴛᎢꓔ', u: 'υцᴜꓴս', v: 'νѵᴠᏙꓦ', w: 'ѡԝωᴡᎳᏔꓪ', x: 'хχꓫ',
  y: 'уγүʏᎩᎽꓬ', z: 'ᴢᏃꓜ',
}).flatMap(([letter, others]) => [...others.toLowerCase()].map((o) => [o, letter])));
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' };

// Persian and the scripts of India and Sri Lanka need joiners: without them some names are
// spelled wrong. They stay where they change what one sees, and nowhere else.
const JOINERS = /[\u200c\u200d]/g;
const INDIC = /[\u0900-\u0dff]/, HALF = /[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d\u0dca]/;     // HALF: takes the vowel from the letter before it
const ARABIC = /\p{Script=Arabic}/u, OPEN = /[ءآأؤإاةدذرزوٱڈڑژۀۆۇۈۋےۓە]/;                // OPEN: never joined to the next letter
const CHILLU = { ണ: 'ൺ', ന: 'ൻ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };                                  // Malayalam, once written with a joiner
const isSeen = (joiner, before, after) => (HALF.test(before) && INDIC.test(after))
  || (joiner === '\u200d' ? INDIC.test(before) && HALF.test(after) : ARABIC.test(before) && ARABIC.test(after) && !OPEN.test(before));

/** One way to write a name, without anything nobody can see. */
const tidy = (raw) => (typeof raw === 'string' ? raw.slice(0, 200) : '').normalize('NFKC')
  .replace(/(?![\u200c\u200d])[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '')
  .replace(/([ണനരലള])\u0d4d\u200d/g, (_, letter) => CHILLU[letter])
  .replace(/(^|.)([\u200c\u200d]+)(?=(.|$))/gsu, (_, before, [joiner], after) => (isSeen(joiner, before, after) ? before + joiner : before))
  .replace(/\s+/g, ' ').trim().normalize('NFC');
/** Two names are the same when this is: for the owner, who has only what they read. */
export const bare = (raw) => tidy(raw).replace(JOINERS, '').toLowerCase();

// Marks that belong to no script, over, under and around a letter; and joiners.
const MARKS = /[\u0300-\u036f\u0483-\u0489\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f\u200c\u200d]/g;
/** Small letters without accents. Only for the checks. */
export const fold = (text) => text.toLowerCase().normalize('NFD').replace(MARKS, '').normalize('NFC').replace(/ß/g, 'ss');
const alike = (text) => text.replace(/./gu, (c) => LOOK_ALIKES[c] || c);
const leet = (word) => (/\p{L}/u.test(word) ? word.replace(/[0-9]/g, (c) => LEET[c] || c) : word);

export function hashOf(text) {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 0x01000193);
  h ^= h >>> 15;
  return (Math.imul(h, 0x85ebca6b) >>> 0).toString(36);
}

function hasInside(text) {
  const letters = [...text];
  for (let from = 0; from < letters.length; from++) {
    for (let n = SHORTEST; n <= LONGEST && from + n <= letters.length; n++) if (INSIDE.has(hashOf(letters.slice(from, from + n).join('')))) return true;
  }
  return false;
}

/** The same name as somebody might mean it: other alphabets, digits for letters, letters with spaces between or doubled. */
function readings(name) {
  // "f o o bar" -> "foo bar"
  const words = fold(name).split(' '), single = (w) => w !== undefined && [...w].length === 1;
  const plain = words.map((w, i) => (i && !(single(w) && single(words[i - 1])) ? ` ${w}` : w)).join('');
  const texts = [plain, alike(plain)].flatMap((t) => [t, t.split(' ').map(leet).join(' '), t.split(' ').map((w) => leet(w.replace(/1/g, 'l'))).join(' ')]);
  return [...new Set(texts.flatMap((t) => [t, t.replace(/(.)\1{2,}/gu, '$1')]))];
}

/** { name } or { why: a sentence for the player }. */
export function cleanName(raw) {
  const name = tidy(raw), n = [...name.replace(JOINERS, '')].length;
  if (n < LEAST || n > MOST) return { why: `A name has ${LEAST} to ${MOST} letters.` };
  // The second part: towers of accents.
  if (!/^[\p{L}\p{Nd}][\p{L}\p{M}\p{Nd}\u200c\u200d ]*$/u.test(name) || /\p{M}{4}/u.test(name)) return { why: 'Letters, digits and spaces only, please.' };
  if (!/\p{L}/u.test(name)) return { why: 'A name needs a letter.' };
  if (name.match(/\p{Nd}/gu)?.length > DIGITS) return { why: 'Fewer digits, please.' };
  if (/^(www|https?)|(^| )(www|https?)( |$)| (com|net|org)$/i.test(name)) return { why: 'No addresses, please.' };
  for (const text of readings(name)) {
    const words = text.split(' '), joined = words.join('');
    if (words.some((w) => RESERVED.test(w) || RESERVED.test(w.replace(/\p{Nd}+$/u, ''))) || isTheOwner(joined)) return { why: 'This name is not free. Please take another one.' };
    if (words.some((w) => WHOLE.has(hashOf(w))) || hasInside(joined) || hasInside(joined.replace(/(.)\1+/gu, '$1'))) return { why: 'Please choose another name.' };
  }
  return { name };
}
