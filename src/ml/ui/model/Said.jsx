// A text of page.js as the page shows it: numbers by the one rule of the core (a real
// minus, commas from 1,000 on, years as they are), code and formulas as they were written.
import { readable } from '../../core/fit.js'
import Rich from '../parts/Rich'

export const plain = (text) => String(text ?? '').split(/(`[^`]+`|\$[^$]+\$)/).map((part, i) => (i % 2 ? part : readable(part, { years: true }))).join('')
const Said = ({ children }) => <Rich>{plain(children)}</Rich>
export default Said
export const Paragraphs = ({ of }) => [of].flat().filter(Boolean).map((t, i) => <p key={i}><Said>{t}</Said></p>)
