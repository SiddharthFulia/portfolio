// What a page is, in the words that search engines agreed on (schema.org), and where
// it lies. The build writes it into the HTML of each address (page-heads.mjs):
//
//   a tool, a studio, a simulation   WebApplication: free, and what it needs besides a browser
//   a game                           the same, and VideoGame
//   a lesson, a problem              LearningResource: level, what it teaches, the languages of its code
//   a list of things                 CollectionPage
//   /about                           ProfilePage, with all that is said about the owner
//   /contact, and anything else      ContactPage, WebPage
//
// Only what a visitor sees on that page: no ratings, no numbers of users, no dates.
// Each page is read on its own, so the owner has a name on all of them, and the rest
// about them is on / and /about. When somebody goes on to another page the app takes
// this away (components/PageHead.jsx). check-facts.mjs looks through all of it.
//
// A new tool, game, lesson, problem or AI tool needs nothing here. Any other page that
// is an application gets a line in APPS.
import { ROLE, SITE } from '../src/data/heads.js'
import { pathOf } from '../src/algorithms/entry.js'
import { levelOf } from '../src/algorithms/sections.js'
import { PLAYABLE_GAMES } from '../src/components/arcade/gameRegistry.js'
import { toolAt } from '../src/tools/registry.js'
import { allProblems } from './algorithms/files.mjs'

/** The profiles at the end of every page, and with them those that only the About page links to. */
export const IN_FOOTER = ['https://www.linkedin.com/in/siddharth-fulia/', 'https://github.com/SiddharthFulia']
export const PROFILES = [...IN_FOOTER, 'https://github.com/Sid-passion', 'https://www.codechef.com/users/fulia', 'https://codeforces.com/profile/Fulia6464']
const OWNER = { '@type': 'Person', '@id': `${SITE}/#siddharth`, name: 'Siddharth Fulia', url: `${SITE}/about` }

// Google knows a fixed list of categories. What is not named here is a utility.
const OF_SHELF = { image: 'Multimedia', media: 'Multimedia', design: 'Design', code: 'Developer', business: 'Business' }
const OF_STUDIO = { video: 'Multimedia', image: 'Multimedia', audio: 'Multimedia', '3d': 'Design' }
export const APPS = {
  '/chess': 'Game', '/runner': 'Game',
  '/pathfinding': 'Educational', '/physics': 'Educational', '/chernobyl': 'Educational', '/atoms': 'Educational', '/science/imagery': 'Educational', '/science/satellites': 'Educational',
  '/hand': 'Entertainment', '/gesture-memes': 'Entertainment', '/gesture-hammy': 'Entertainment',
  '/qr': 'Design', '/yt-dl': 'Multimedia', '/explore/memes': 'Multimedia', '/osint': 'Utilities',
}
/** What a page can't do without, besides a browser with JavaScript. */
export const NEEDS = {
  '/hand': 'a camera', '/gesture-memes': 'a camera', '/gesture-hammy': 'a camera', '/tools/camera-recorder': 'a camera', '/tools/photo-booth': 'a camera',
  '/tools/voice-recorder': 'a microphone', '/tools/instrument-tuner': 'a microphone', '/tools/screen-recorder': 'a browser that can record the screen',
  '/ai/video/edit/advanced': 'a wide window on a computer',
}
/** The live camera of Sentinel is behind the vault password, so nobody is told that this page is free. */
export const LOCKED = ['/ai/vision/sentinel']
/** Pages that show many things, but have no drawer in the menu, and two that explain how something works. */
export const LISTS = ['/ai', '/projects', '/ai/video/showreel', '/ai/video/realism/library', '/ai/video/edit/library']
export const LESSONS = ['/chess-classic', '/simple-game']

const PROBLEMS = new Map((await allProblems()).map((p) => [pathOf(p.slug), p]))
const FREE = { isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' } }

const categoryOf = ({ path, item, route }) => (item?.kind === 'Game' ? 'Game' : item?.kind === 'Tool' ? OF_SHELF[toolAt(item.icon).cat] ?? 'Utilities'
  : APPS[path] ?? (route?.studio && !LISTS.includes(path) ? OF_STUDIO[route.studio] ?? 'Utilities' : null))

/** The names over the code blocks of a text. */
const languagesIn = (text) => [...new Set([...text.matchAll(/<h3>([^<]+)<\/h3><pre><code>/g)].map((m) => m[1]))].filter((name) => name !== 'Pseudocode')

function whatItIs(page, text) {
  const { path, name, about, item, route, trail, picture } = page
  const kind = item?.kind, category = categoryOf(page)
  // The library has one picture for all its problems: it shows none of them.
  const it = { name, url: SITE + path, description: about, ...(picture && !/^Problem/.test(kind) && { image: SITE + picture.file }) }
  if (category) {
    const genre = PLAYABLE_GAMES.find((g) => path === `/codex/${g.slug}`)?.category
    return {
      '@type': category === 'Game' ? ['VideoGame', 'WebApplication'] : 'WebApplication', ...it, applicationCategory: `${category}Application`,
      ...(category === 'Game' && { genre, gamePlatform: 'Web browser' }), operatingSystem: 'Any', browserRequirements: `Requires JavaScript${NEEDS[path] ? ` and ${NEEDS[path]}` : ''}`,
      ...(!LOCKED.includes(path) && FREE), author: OWNER,
    }
  }
  const mine = { inLanguage: 'en', author: OWNER }
  const above = kind && trail.at(-2), isPartOf = above && { '@type': 'CollectionPage', name: above.name, url: SITE + above.path }
  if (kind === 'Algorithm' || kind === 'Problem' || kind === 'Model' || LESSONS.includes(path)) {
    const problem = PROBLEMS.get(path), languages = languagesIn(text)
    return {
      '@type': 'LearningResource', ...it, ...mine, isAccessibleForFree: true, isPartOf,
      ...(problem ? { alternateName: problem.known, learningResourceType: 'Practice problem', educationalLevel: levelOf(problem.level).name, teaches: problem.tags } : kind && { learningResourceType: 'Lesson', teaches: name }),
      ...(languages.length && { hasPart: { '@type': 'SoftwareSourceCode', name: problem ? 'Solutions' : 'Code', programmingLanguage: languages } }),
    }
  }
  if (path === '/about') return { '@type': 'ProfilePage', ...it, inLanguage: 'en', mainEntity: { ...OWNER, jobTitle: ROLE, worksFor: { '@type': 'Organization', name: 'Passionfruit', url: 'https://getpassionfruit.com' }, sameAs: PROFILES } }
  if (kind || route?.drawer || LISTS.includes(path)) return { '@type': 'CollectionPage', ...it, ...mine, isPartOf }
  return { '@type': path === '/contact' ? 'ContactPage' : 'WebPage', ...it, ...mine }
}

/** `page` is one of publicPages(), `text` is its HTML from textOf(). */
export function factsOf(page, text) {
  if (page.path === '/') {
    return [
      { '@type': 'WebSite', '@id': `${SITE}/#site`, name: page.name, url: `${SITE}/`, description: page.about, inLanguage: 'en', author: { '@id': OWNER['@id'] } },
      { ...OWNER, jobTitle: ROLE, sameAs: IN_FOOTER },
    ]
  }
  return [whatItIs(page, text), { '@type': 'BreadcrumbList', itemListElement: page.trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: SITE + t.path })) }]
}
