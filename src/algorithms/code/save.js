import { STANDARD } from './languages.js'

/** A file to save: a program that runs the samples and prints what should come out, or the code alone in a language we have no such program for. */
export async function savedFile(lang, problem, code) {
  if (!STANDARD.includes(lang)) return code
  const { program } = await import('./programs.js')
  return program(lang, problem, code, problem.examples.map((e) => e.in), { wants: problem.examples.map((e) => e.out) })
}
