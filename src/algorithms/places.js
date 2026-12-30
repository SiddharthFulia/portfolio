// The problems and their sections for the lists of the site (data/collections.js):
// search, sitemap, llms.txt, page heads. This is the version for Node, which reads
// the folder. The browser gets places.browser.js instead (scripts/algorithms/plugin.mjs).
import { allProblems } from '../../scripts/algorithms/files.mjs'
import { problemPlace, sectionPlace } from './entry.js'
import { SECTIONS } from './sections.js'

const problems = await allProblems()
export const PROBLEM_PLACES = [...SECTIONS.filter((s) => problems.some((p) => p.section === s.id)).map(sectionPlace), ...problems.map(problemPlace)]
export const morePlaces = async () => []
