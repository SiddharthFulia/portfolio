// A text of page.js as the page shows it: numbers by the one rule of the core (a real
// minus, commas from 1,000 on, years as they are), code and formulas as they were written.
// What begins with six zeros after the point is said as a power of ten: nobody counts zeros.
import { readable } from '../../core/fit.js'
import Rich from '../parts/Rich'

const HIGH = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const power = (_, before, zeros, digits) => {
  const first = digits.replace(/0+$/, '')
  return `${before}${first === '1' ? '' : `${first[0]}${first.length > 1 ? `.${first.slice(1)}` : ''}·`}10⁻${[...String(zeros.length + 1)].map((d) => HIGH[d]).join('')}`
}
export const plain = (text) => String(text ?? '').split(/(`[^`]+`|\$[^$]+\$)/).map((part, i) => (i % 2 ? part : readable(part, { years: true }).replace(/(^|[^\d.,])0\.(0{6,})([1-9]\d*)/g, power))).join('')
const Said = ({ children }) => <Rich>{plain(children)}</Rich>
export default Said
export const Paragraphs = ({ of }) => [of].flat().filter(Boolean).map((t, i) => <p key={i}><Said>{t}</Said></p>)
