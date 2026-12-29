// The modules behind /science/<id> and /explore/<id>: one line each. Their own
// pages, the Workbench menu and the search read names and descriptions from here.

// cat: the chip it sits under on /science. live: a realtime feed, not a catalogue.
export const SCIENCE_MODULES = [
  { id: 'apod',       label: 'Picture of the Day',  api: 'APOD',         desc: 'Daily astronomy image with full expert context.',                cat: 'imagery',  live: true  },
  { id: 'epic',       label: 'EPIC Earth Camera',    api: 'EPIC',         desc: 'Daily full-disk Earth photos from DSCOVR at L1, 1.5 M km out.',  cat: 'imagery',  live: true  },
  { id: 'imagery',    label: 'Earth Imagery',         api: 'Landsat',      desc: 'Landsat 8 satellite crops of any lat / lng on the planet.',      cat: 'imagery',  live: false },
  { id: 'media',      label: 'Media Library',        api: 'Images',       desc: 'Search 240,000+ NASA images, videos and audio files.',          cat: 'imagery',  live: false },
  { id: 'weather',    label: 'Space Weather',        api: 'DONKI',        desc: 'Solar flares, geomagnetic storms & CMEs (last 30 days).',       cat: 'weather',  live: true  },
  { id: 'earth',      label: 'Earth Events',         api: 'EONET',        desc: 'Live wildfires, volcanoes, storms tracked from orbit.',         cat: 'weather',  live: true  },
  { id: 'asteroids',  label: 'Asteroid Tracker',     api: 'NeoWs',        desc: 'Every near-Earth object detected this week + hazard flags.',    cat: 'objects',  live: true  },
  { id: 'fireballs',  label: 'Fireball Tracker',     api: 'CNEOS',        desc: 'Atmospheric fireball events — energy, velocity, impact zones.', cat: 'objects',  live: true  },
  { id: 'satellites', label: 'Satellite Tracker',    api: 'TLE / ISS',    desc: 'Live ISS lat/lng, altitude, and orbital elements.',             cat: 'missions', live: true  },
  { id: 'tech',       label: 'Tech Portal',          api: 'TechTransfer', desc: 'Search NASA patents, tech transfer catalogue, spinoffs.',       cat: 'missions', live: false },
  { id: 'mars',       label: 'Mars Rovers',          api: 'Mars',         desc: 'Newest photos from Curiosity and Perseverance on the surface.',  cat: 'missions', live: true  },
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
