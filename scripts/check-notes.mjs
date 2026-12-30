// The block below a tool says the same in three places: in tool-notes.mjs, which makes
// it, in src/tools/Notes.jsx, which draws it for the visitor, and in the HTML of the page,
// which search engines and assistants read. Here all three are compared word for word, so
// that the HTML never says something a visitor can't see. Above the block the HTML has
// the tool as it opens: where a slider begins and ends is not written there.
//
//   const troubles = await noteTroubles(html)     html: Map of path → HTML; check-heads.mjs calls it
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { toolAt } from '../src/tools/registry.js'
import { RANGE } from './page-text.mjs'
import { NOTES_AT, toolNotes } from './tool-notes.mjs'
import { toolTexts } from './tool-text.mjs'

const plain = (s) => s.replace(/\s+/g, ' ').trim()
const read = (html) => plain(html.replace(/<[^>]*>/g, ' ').replace(/&(lt|gt|quot|#x27|amp);/g, (_, n) => ({ lt: '<', gt: '>', quot: '"', '#x27': "'", amp: '&' })[n]))
/** Every text of a block. */
const textsOf = (notes) => notes.flatMap(({ title, parts }) => [title, ...parts.flatMap((x) => (x.p ? [x.p] : x.lines ?? x.terms?.flat() ?? x.rows?.flat() ?? (x.pre ? [x.label, x.pre] : [...x.table.head, ...x.table.rows.flat()])))]).map(plain).filter(Boolean)
const PLACE = /\b(in|on) (this|your) (browser|device|computer)\b/i // where something is saved is not said here

async function drawn() {
  const { outputFiles } = await build({ stdin: { contents: 'export { default } from "./src/tools/Notes.jsx"; export { createElement } from "react"; export { renderToStaticMarkup } from "react-dom/server.browser"', resolveDir: new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') }, bundle: true, write: false, format: 'esm', platform: 'browser', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' })
  const { default: Notes, createElement, renderToStaticMarkup } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  return (notes) => renderToStaticMarkup(createElement(Notes, { notes }))
}

export async function noteTroubles(html, dist) {
  const wrong = [], draw = await drawn(), told = await toolTexts()
  for (const [slug, notes] of await toolNotes()) {
    const path = `/tools/${slug}`, texts = textsOf(notes), about = plain(toolAt(slug).about)
    if (dist) {
      const file = join(dist, NOTES_AT, `${slug}.json`)
      if (!existsSync(file) || readFileSync(file, 'utf8') !== JSON.stringify(notes)) wrong.push(`${path}: the build has another block for the visitor than for its HTML (${NOTES_AT}/${slug}.json)`)
    }
    const opens = read(html.get(path).split('<div id="plain">')[1].split('<h2>')[0])
    const slider = told.get(slug).kind === 'page' && told.get(slug).settings.find(([name, may]) => RANGE.test(may) && opens.includes(`${name}: ${may.match(RANGE)[0].trim()}`))
    if (slider) wrong.push(`${path}: its HTML says "${slider[0]}: ${slider[1]}" above the block, but the page shows only where the slider stands`)
    if (!texts.length) continue
    // the note of a value stands before it on the screen and after it in the HTML: so the words are counted, not lined up
    const page = read(html.get(path)), screen = read(draw(notes)), count = (all) => all.join(' ').split(' ').sort().join(' ')
    for (const s of texts) if (!page.includes(s)) wrong.push(`${path}: its HTML does not say "${s.slice(0, 60)}", which stands below the tool`)
    if (count([screen]) !== count(texts)) wrong.push(`${path}: src/tools/Notes.jsx shows other words than tool-notes.mjs has`)
    if (notes.some(({ parts }) => parts.some((x) => x.p === about || x.lines?.includes(about)))) wrong.push(`${path}: the block repeats the sentence under the heading`)
    if (notes.some(({ title, parts }) => title === 'Good to know' && parts.some((x) => x.lines?.some((s) => PLACE.test(s) && /\b(save|saved|kept|stays?|stored)\b/i.test(s))))) wrong.push(`${path}: the block says where something is saved`)
  }
  return wrong
}
