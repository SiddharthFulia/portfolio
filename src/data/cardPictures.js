// Which /lab, /science and /explore cards have a picture. One line per card.
//
//   'still'   public/cards/<id>-400.webp and -800.webp
//   'clip'    the same, plus public/cards/<id>.webm that plays on hover
//
// Removing a module: delete its line here and its files. An id that is not
// listed gets a plain tinted tile, so nothing breaks in between.
// Retaking or adding pictures: scripts/capture-cards.mjs and card-shots.mjs.
//
// Unless a source is given, the picture is a capture of our own page or our own
// drawing. NASA pictures are in the public domain, with the credit named.

export const CARD_PICTURES = {
  // Lab: every picture is the demo itself
  'lab/aurora': 'clip',
  'lab/morphing': 'clip',
  'lab/marquee': 'clip',
  'lab/textanim': 'clip',
  'lab/neon': 'clip',
  'lab/wave': 'clip',
  'lab/warp': 'clip',
  'lab/neural': 'clip',
  'lab/particles': 'clip',
  'lab/glitch': 'clip',
  'lab/matrix': 'clip',
  'lab/fractal': 'clip',
  'lab/holographic': 'clip',
  'lab/thinking-orbs': 'clip',
  'lab/magnetic': 'clip',
  'lab/cube': 'clip',
  'lab/gradient': 'clip',
  'lab/shadow': 'clip',
  'lab/solar': 'clip',
  'lab/gameoflife': 'clip',
  'lab/gravity': 'clip',
  'lab/sorting': 'clip',
  'lab/pathfinding': 'clip',
  'lab/bst': 'clip',
  'lab/graph': 'clip',
  'lab/rbtree': 'clip',
  'lab/heap': 'clip',
  'lab/dp': 'clip',
  'lab/tictactoe': 'clip',
  'lab/sql': 'clip',
  'lab/code': 'clip',

  // Science
  'science/apod': 'still', // Helix Nebula, PIA15817. NASA/JPL-Caltech
  'science/epic': 'still', // the module's frame. NASA EPIC team, DSCOVR
  'science/imagery': 'still', // New York in the module. Landsat, NASA/USGS
  'science/media': 'still', // the module's "nebula" search. NASA/JPL-Caltech, NASA/STScI
  'science/weather': 'still', // solar eruption, GSFC_20171208_Archive_e001662. NASA/GSFC/SDO
  'science/earth': 'still',
  'science/asteroids': 'still', // asteroid Ida and its moon Dactyl, PIA00069. NASA/JPL
  'science/fireballs': 'still',
  'science/satellites': 'still', // map only; Science.jsx draws the ISS pin on it
  'science/tech': 'still', // Deep Space 1 ion engine, PIA04238. NASA/JPL
  'science/mars': 'still', // Curiosity on Mount Sharp, PIA19808. NASA/JPL-Caltech/MSSS

  // Explore: no sprites, card art, film stills or meme templates are stored
  'explore/pokedex': 'still', // the module's stats with our own creature
  'explore/rickmorty': 'still', // our own drawing
  'explore/launches': 'still', // night launch, KSC-20250115-PH-FMX02_0001. NASA/Frank Michaux
  'explore/mtg': 'still', // our own drawing
  'explore/memes': 'still', // the module's editor with an owl, KSC-00padig007. NASA
  'explore/food': 'still', // Good Food Display, image 2397. National Cancer Institute, public domain
  'explore/dogs': 'still', // "Ottawa dog", Anita Peeples on Unsplash via Wikimedia Commons. CC0
  'explore/countries': 'still',
  'explore/quotes': 'still',
}
