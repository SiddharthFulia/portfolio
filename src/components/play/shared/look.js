// How a character can look: the lists a look is chosen from, and the check of one
// that came from somebody else. The page draws it (src/components/play/characters),
// the server only stores it and hands it on.
//
//   { who: 'ines', skin: 0, hair: 0, top: 0, legs: 0, shoes: 0, hat: 'own', bag: 'own', win: 'hop' }
//
// A colour is a place in its list; 0 is what this person wears by themselves.

/** The ten people, with the colours they come in. `hat` and `bag`: they have one of their own. */
export const PEOPLE = {
  ines: { name: 'Ines', skin: '#b9744e', hair: '#241816', top: '#eda52a', legs: '#2b4a66', shoes: '#f3efe6', hat: false, bag: true },
  anton: { name: 'Anton', skin: '#e3b593', hair: '#dcdbe0', top: '#28304c', legs: '#20263c', shoes: '#17181f', hat: false, bag: true },
  marta: { name: 'Marta', skin: '#e2a988', hair: '#b4552a', top: '#f4772a', legs: '#3a4f78', shoes: '#6b4630', hat: true, bag: false },
  noor: { name: 'Noor', skin: '#7a4a32', hair: '#2c1a1c', top: '#a486e6', legs: '#d8efe2', shoes: '#ffffff', hat: true, bag: false },
  teo: { name: 'Teo', skin: '#dba176', hair: '#4a3429', top: '#3e6fb0', legs: '#5b6784', shoes: '#3a3230', hat: true, bag: true },
  hedda: { name: 'Hedda', skin: '#eac0a0', hair: '#f1eee9', top: '#c98f3a', legs: '#5d5148', shoes: '#d2483a', hat: true, bag: true },
  kwame: { name: 'Kwame', skin: '#4f3024', hair: '#1b1416', top: '#b5432f', legs: '#33323f', shoes: '#6a4125', hat: false, bag: true },
  ayla: { name: 'Ayla', skin: '#c98a5c', hair: '#3b2417', top: '#f2efe6', legs: '#3c4557', shoes: '#ff4f8b', hat: false, bag: true },
  bruno: { name: 'Bruno', skin: '#d9936c', hair: '#7a4325', top: '#3f7fb5', legs: '#a98a5c', shoes: '#7b4a2b', hat: true, bag: true },
  lin: { name: 'Lin', skin: '#edc3a0', hair: '#181820', top: '#fbf3e4', legs: '#2f8f9d', shoes: '#ff6f4f', hat: false, bag: true },
};
export const WHO = Object.keys(PEOPLE);

const CLOTH = [
  null, '#f7f3e8', '#8d93a1', '#2b2e3b', '#c8382f', '#f4772a', '#f0b02e', '#9dbb45',
  '#3b9460', '#2f8f9d', '#59a5dc', '#2f4f9e', '#7d5bd0', '#b89bee', '#dd5a94', '#7a5636',
];
/** The colours of each part. The first stands for the person's own. */
export const COLOURS = {
  skin: [null, '#f3cfb5', '#eabf9f', '#dca67f', '#cd9166', '#b9744e', '#9a5f3f', '#7a4a32', '#5e3828', '#46291f'],
  hair: [null, '#1a171d', '#3b2417', '#6b3a20', '#b4552a', '#b98d58', '#e6c680', '#dcdbe0', '#e2708f', '#8a63d8', '#3f74d6', '#2b9c96', '#6da043'],
  top: CLOTH, legs: CLOTH, shoes: CLOTH,
};

export const HATS = ['own', 'none', 'beanie', 'cap', 'topper', 'crown', 'party', 'wizard', 'ears', 'wreath'];
export const BAGS = ['own', 'none', 'rucksack', 'guitar', 'wings', 'rocket'];
/** What they do when they win. */
export const WINS = ['hop', 'bow', 'dance', 'strong', 'guitar', 'flip'];

const one = (list, id, or) => (list.includes(id) ? id : or);

/** A look that can be drawn, whatever came in. The same look always comes out as the same text. */
export function cleanLook(x) {
  const given = x !== null && typeof x === 'object' ? x : {};
  const who = one(WHO, given.who, WHO[0]), person = PEOPLE[who];
  const look = { who };
  for (const part of Object.keys(COLOURS)) look[part] = Number.isInteger(given[part]) && given[part] > 0 && given[part] < COLOURS[part].length ? given[part] : 0;
  look.hat = one(HATS, given.hat, 'own');
  look.bag = one(BAGS, given.bag, 'own');
  if (!person.hat && look.hat === 'own') look.hat = 'none';
  if (!person.bag && look.bag === 'own') look.bag = 'none';
  look.win = one(WINS, given.win, WINS[0]);
  return look;
}

/** The colour of a part of a clean look, as '#rrggbb'. */
export const colourOf = (look, part) => COLOURS[part][look[part]] ?? PEOPLE[look.who][part];

/** Any look, for "Surprise me" and for computer players. `rand()` gives numbers from 0 up to 1. */
export function anyLook(rand) {
  const from = (list) => list[Math.floor(rand() * list.length)];
  const some = (part, chance) => (rand() < chance ? 1 + Math.floor(rand() * (COLOURS[part].length - 1)) : 0);
  const who = from(WHO);
  return cleanLook({
    who, skin: some('skin', 0.4), hair: some('hair', 0.6), top: some('top', 0.75), legs: some('legs', 0.65), shoes: some('shoes', 0.65),
    hat: rand() < 0.35 ? 'own' : from(HATS), bag: rand() < 0.4 ? 'own' : from(BAGS), win: from(WINS),
  });
}
