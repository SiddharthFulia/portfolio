// Runs a stopwatch while somebody plays, for games that have a pause. A tab that
// gets hidden is a pause; a page opened in the background waits for the first look.
//
//   watch   from stopwatch.js
//   pause() the game goes into its pause
//
// Returns what stops it; the second that had begun is kept.
export default function playClock(watch, pause, page = document) {
  const look = () => { if (page.hidden) pause(); else watch.go() }
  if (!page.hidden) watch.go()
  page.addEventListener('visibilitychange', look)
  return () => { page.removeEventListener('visibilitychange', look); watch.rest() }
}
