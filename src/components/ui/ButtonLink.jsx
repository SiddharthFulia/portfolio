// <ButtonLink to="/ai/video"> — a Button that goes to another page. It is a real
// link: it opens in a new tab with the middle mouse button, and search engines
// find the page behind it. All props of <Button> pass through.
import { useHref, useLinkClickHandler } from 'react-router-dom'
import Button from './Button'

export default function ButtonLink({ to, onClick, ...rest }) {
  const follow = useLinkClickHandler(to)
  // Where ViewTransitionNav has taken the click it leads there itself. A second time would cost Back a second press.
  return <Button href={useHref(to)} {...rest} onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) follow(e) }} />
}
