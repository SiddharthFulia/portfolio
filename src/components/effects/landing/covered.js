// A dialog or one of the menus is open: the page behind it is only a backdrop.
export const covered = () => document.body.classList.contains('workshop-open')
  || [...document.querySelectorAll('[role="dialog"]')].some((d) => d.getClientRects().length > 0)
