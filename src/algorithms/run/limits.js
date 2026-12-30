// The limits of the code panel, in one place. The page says them too.
export const LIMITS = {
  code: 20 * 1024, // letters of code
  test: { js: 3000, python: 6000 }, // ms for one test
  whole: 45000, // ms for one press
  output: 16 * 1024, // letters a solution may print in one test
  answer: 3 * 1024 * 1024, // letters of an answer; the largest right one is checked to stay below two thirds
  memory: 384 * 1024 * 1024, // bytes for Python
  ownTests: 12,
  ownText: 20000, // letters in one input field
}
