// Two small things that both the rows and the details show.
import { Link } from 'react-router-dom'
import { marked } from './guide'

/** A text in which the words that were searched for are marked. */
export const Hits = ({ text, words }) => (words ? marked(text, words).map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : p.text)) : text)

/** A page of the site. One with a part to fill in, like /play/:code, can't be opened from here. */
export const Page = ({ page, words }) => (/[:*]/.test(page) ? <span><Hits text={page} words={words} /></span> : <Link to={page}><Hits text={page} words={words} /></Link>)
