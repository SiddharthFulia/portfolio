// When the line after a result may show itself: once per visit and kind of page,
// and not for a month after somebody pressed a link to Ko-fi or closed the line.
const REST = "kofi-rest", SEEN = "kofi-seen-";
const MONTH = 30 * 864e5;

export const rest = () => { try { localStorage.setItem(REST, Date.now()); } catch { /* then may() says no as well */ } };

export const seen = (kind) => { try { sessionStorage.setItem(SEEN + kind, "1"); } catch { /* the same */ } };

/** No where nothing can be kept: it would come back after it was closed. */
export const may = (kind) => {
  try { return Date.now() - localStorage.getItem(REST) > MONTH && !sessionStorage.getItem(SEEN + kind); } catch { return false; }
};
