// The lookup tools on /osint: one line per tool. The page groups its cards with
// this, the Workbench search finds each tool by what it does. The ids are the
// names the backend answers to (services/osint).

export const OSINT_CATEGORIES = [
  { slug: 'network',   label: 'Network & IP',          short: 'Network',   hue: 'var(--cat-eng)',  subhead: 'IP geolocation, ASN routing, peering data, threat reports — trace who owns what on the wire.' },
  { slug: 'domain',    label: 'Domain & DNS',          short: 'Domain',    hue: 'var(--cat-sim)',  subhead: 'WHOIS registration, DNS records, mail servers, public URL scans — the paper trail behind a domain.' },
  { slug: 'people',    label: 'People & Identity',     short: 'People',    hue: 'var(--cat-tool)', subhead: 'Statistical inference on a first name: likely gender, age band, country of origin.' },
  { slug: 'finance',   label: 'Finance & Crypto',      short: 'Finance',   hue: 'var(--cat-game)', subhead: 'Card BIN lookup, live crypto prices, FX rates, US bank registry.' },
  { slug: 'knowledge', label: 'Knowledge & Reference', short: 'Knowledge', hue: 'var(--cat-ai)',   subhead: 'Encyclopedia, structured facts, books by ISBN, slang — the reference shelf.' },
  { slug: 'comms',     label: 'Communications',        short: 'Comms',     hue: '#f98a94',         subhead: 'Phone number validation, country and line type.' },
  { slug: 'location',  label: 'Location & Weather',    short: 'Location',  hue: '#6ea8fe',         subhead: 'Geocoding, current weather, and air quality by coordinates or place name.' },
  { slug: 'space',     label: 'Space & Science',       short: 'Space',     hue: '#d97bf0',         subhead: 'Near-Earth objects and orbital data straight from NASA.' },
  { slug: 'dev',       label: 'Developer',             short: 'Developer', hue: '#a9d64b',         subhead: 'GitHub profiles and repo stats, plus placeholder imagery for prototypes.' },
  { slug: 'fun',       label: 'Fun & Misc',            short: 'Fun',       hue: '#fb8a5c',         subhead: 'Playful endpoints — random personas and one-liner jokes.' },
]

// In the order the cards stand on the page.
export const OSINT_TOOLS = [
  { id: 'ipwho',        cat: 'network',   title: 'IP location',           desc: 'Where an IP address is, its provider and its time zone.' },
  { id: 'ipapi-lite',   cat: 'network',   title: 'IP location (ipapi)',   desc: 'The same question, asked at a second source.' },
  { id: 'ipify',        cat: 'network',   title: 'My IP address',         desc: 'The address other sites see when you visit them.' },
  { id: 'bgpview',      cat: 'network',   title: 'Network owner (ASN)',   desc: 'Who holds a network number and which addresses it announces.' },
  { id: 'peeringdb',    cat: 'network',   title: 'Network peering',       desc: 'Where a network connects to others, from PeeringDB.' },
  { id: 'otx',          cat: 'network',   title: 'Threat reports',        desc: 'What AlienVault knows about an address, a domain or a link.' },
  { id: 'rdap',         cat: 'domain',    title: 'Domain lookup (WHOIS)', desc: 'Registrar, dates and signing of a domain.' },
  { id: 'dnslytics',    cat: 'domain',    title: 'IP to network',         desc: 'Which network an IP address belongs to.' },
  { id: 'mxrecords',    cat: 'domain',    title: 'Mail servers (MX)',     desc: 'The servers that take the mail of a domain.' },
  { id: 'urlscan',      cat: 'domain',    title: 'Website scans',         desc: 'Public scans of a site, from urlscan.io.' },
  { id: 'genderize',    cat: 'people',    title: 'Gender from a name',    desc: 'The likely gender behind a first name.' },
  { id: 'agify',        cat: 'people',    title: 'Age from a name',       desc: 'The likely age behind a first name.' },
  { id: 'nationalize',  cat: 'people',    title: 'Country from a name',   desc: 'The likely nationality behind a first name.' },
  { id: 'binlist',      cat: 'finance',   title: 'Card issuer (BIN)',     desc: 'Bank, country and type of a card, from its first digits.' },
  { id: 'coingecko',    cat: 'finance',   title: 'Crypto prices',         desc: 'Price and market value of a coin right now.' },
  { id: 'exchangerate', cat: 'finance',   title: 'Exchange rates',        desc: 'One currency in another, updated daily.' },
  { id: 'fdic',         cat: 'finance',   title: 'US banks',              desc: 'Find an insured US bank by name or state.' },
  { id: 'wikipedia',    cat: 'knowledge', title: 'Wikipedia',             desc: 'The summary and picture of a topic.' },
  { id: 'wikidata',     cat: 'knowledge', title: 'Wikidata',              desc: 'Facts about people, places and things, with their numbers.' },
  { id: 'openlibrary',  cat: 'knowledge', title: 'Book by ISBN',          desc: 'Title, author and cover of a book.' },
  { id: 'urban',        cat: 'knowledge', title: 'Slang dictionary',      desc: 'What a word means in the street, from Urban Dictionary.' },
  { id: 'phone',        cat: 'comms',     title: 'Phone number check',    desc: 'Is the number valid, and which country is it from.' },
  { id: 'nominatim',    cat: 'location',  title: 'Place finder',          desc: 'The coordinates of a place, from OpenStreetMap.' },
  { id: 'open-meteo',   cat: 'location',  title: 'Weather forecast',      desc: 'The weather now and by the hour, for any coordinates.' },
  { id: 'waqi',         cat: 'location',  title: 'Air quality',           desc: 'How clean the air of a city is right now.' },
  { id: 'nasa-neo',     cat: 'space',     title: 'Asteroids near Earth',  desc: 'What flies past us on a given day, from NASA.' },
  { id: 'github-user',  cat: 'dev',       title: 'GitHub profile',        desc: 'Repositories, followers and bio of a user.' },
  { id: 'github-repo',  cat: 'dev',       title: 'GitHub repository',     desc: 'Stars, forks and topics of a repository.' },
  { id: 'picsum',       cat: 'dev',       title: 'Placeholder photos',    desc: 'Free photos to fill a layout with.' },
  { id: 'randomuser',   cat: 'fun',       title: 'Made-up person',        desc: 'A random name, face and address for tests.' },
  { id: 'joke',         cat: 'fun',       title: 'Dad joke',              desc: 'One joke, taken at random.' },
]
