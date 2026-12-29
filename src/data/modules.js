// The modules behind /science/<id> and /explore/<id>: one line each. Their own
// pages, the Workbench menu and the search read names and descriptions from here.

// cat: the chip it sits under on /science. live: a realtime feed, not a catalogue.
export const SCIENCE_MODULES = [
  { id: 'apod',       label: 'Picture of the Day',  api: 'APOD',         desc: "Today's space picture, with the story behind it.", cat: 'imagery',  live: true  },
  { id: 'epic',       label: 'EPIC Earth Camera',    api: 'EPIC',         desc: 'The whole sunlit Earth, photographed from 1.5 million km away.', cat: 'imagery',  live: true  },
  { id: 'imagery',    label: 'Earth Imagery',         api: 'Landsat',      desc: 'Any place on the planet from a Landsat satellite.', cat: 'imagery',  live: false },
  { id: 'media',      label: 'Media Library',        api: 'Images',       desc: 'Search every photo and film in the NASA archive.', cat: 'imagery',  live: false },
  { id: 'weather',    label: 'Space Weather',        api: 'DONKI',        desc: 'The Sun right now, its flares and the storms they set off.', cat: 'weather',  live: true  },
  { id: 'earth',      label: 'Earth Events',         api: 'EONET',        desc: 'Wildfires, volcanoes and storms on a satellite map.', cat: 'weather',  live: true  },
  { id: 'asteroids',  label: 'Asteroid Tracker',     api: 'NeoWs',        desc: 'Every rock that came past us this week, and how far off it was.', cat: 'objects',  live: true  },
  { id: 'fireballs',  label: 'Fireball Tracker',     api: 'CNEOS',        desc: 'Rocks that burned up in the air, played back since 1988.', cat: 'objects',  live: true  },
  { id: 'satellites', label: 'Satellite Tracker',    api: 'TLE / ISS',    desc: 'The space station live, and the orbit of any satellite.', cat: 'missions', live: true  },
  { id: 'tech',       label: 'Tech Portal',          api: 'TechTransfer', desc: 'Things NASA invented that companies can now build.', cat: 'missions', live: false },
  { id: 'mars',       label: 'Mars Rovers',          api: 'Mars',         desc: 'The newest photos from Curiosity and Perseverance.', cat: 'missions', live: true  },
]

export const EXPLORE_MODULES = [
  { id: 'pokedex',   label: 'Pokedex',           hue: 'var(--cat-tool)', desc: '386 Pokemon across three generations, with stats, types, and abilities.' },
  { id: 'rickmorty', label: 'Rick & Morty',       hue: 'var(--cat-game)', desc: '826 characters, filtered by status, species, or free-text search.' },
  { id: 'launches',  label: 'Space Launches',     hue: 'var(--cat-eng)',  desc: 'Upcoming rocket launches with live T-minus countdowns and mission details.' },
  { id: 'mtg',       label: 'Magic Cards',        hue: 'var(--cat-ai)',   desc: 'Search Scryfall by name, oracle text, or type. Random hands on demand.' },
  { id: 'memes',     label: 'Meme Generator',     hue: 'var(--cat-ai)',   desc: 'Pick a template, add top and bottom captions, download the PNG.' },
  { id: 'food',      label: 'Recipe Gallery',     hue: 'var(--cat-tool)', desc: 'Real recipes with ingredients, instructions, and video guides.' },
  { id: 'dogs',      label: 'Dog Explorer',       hue: 'var(--cat-ai)',   desc: '110+ breeds and sub-breeds, shuffled or filtered.' },
  { id: 'countries', label: 'World Countries',    hue: 'var(--cat-game)', desc: '250 countries with flags, population, languages, and clickable neighbours.' },
  { id: 'quotes',    label: 'Quote Wall',         hue: 'var(--cat-eng)',  desc: 'Endless quote batches with copy, favourite, and search.' },
]
