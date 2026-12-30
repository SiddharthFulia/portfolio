// The problems of src/algorithms/problems, read from the folder. For everything
// that runs in Node: the build, the sitemap, the tests, the readable text.
//
//   problemFiles()          [{ slug, section, file }] in the order of the list
//   await allProblems()     the same with everything that is in the files
import { readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const FOLDER = fileURLToPath(new URL('../../src/algorithms/problems/', import.meta.url)).replaceAll('\\', '/')

export const problemFiles = () => readdirSync(FOLDER, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(FOLDER + d.name).filter((f) => f.endsWith('.js')).map((f) => ({ slug: f.slice(0, -3), section: d.name, file: `${FOLDER}${d.name}/${f}` })))

export async function allProblems(files = problemFiles()) {
  const all = await Promise.all(files.map(async (f) => ({ ...f, ...(await import(pathToFileURL(f.file).href)).default })))
  return all.sort((a, b) => a.rank - b.rank || (a.slug < b.slug ? -1 : 1))
}
