// TypeScript. See code/judged.js for what goes in and out. The compiler looks at the
// visitor's code only: our part, the same as for JavaScript, is a text to it.
import { FORMS, uses } from '../forms.js'
import { PAGE, callOf, kitOf } from './js.js'

export default function build({ problem, code }) {
  const { name } = problem.call, tree = uses(problem, 'tree'), list = uses(problem, 'ring') || uses(problem, 'list'), one = (text) => `${text.replace(/\n\s*/g, (m, at) => (/[{}]\s*$/.test(text.slice(0, at)) ? ' ' : '; ')).trim()} `
  return `${tree ? one(FORMS.ts.tree) : ''}${list ? one(FORMS.ts.list) : ''}${code}
;new Function("require", "it", "TreeNode", "ListNode", ${JSON.stringify(PAGE(callOf(problem), kitOf(problem), code.split('\n').length))})(require, ${name}, ${tree ? 'TreeNode' : 'null'}, ${list ? 'ListNode' : 'null'})
export {}
`
}
