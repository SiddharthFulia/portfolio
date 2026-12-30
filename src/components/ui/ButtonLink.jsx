// <ButtonLink to="/ai/video"> — a Button that goes to another page. It is a real
// link: it opens in a new tab with the middle mouse button, and search engines
// find the page behind it. All props of <Button> pass through.
import { useHref, useLinkClickHandler } from 'react-router-dom'
import Button from './Button'

export default function ButtonLink({ to, ...rest }) {
  return <Button href={useHref(to)} onClick={useLinkClickHandler(to)} {...rest} />
}
