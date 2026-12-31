// Which kind of a long list is on show. The address names it (/codex#arcade), so
// a link, Back and a reload bring it, and the page never moves for it.
//
//   const [kind, setKind] = useKind(["all", "arcade", "puzzle"])
//   useKind(KINDS, { old: (id) => id.replace("codex-", "") })   links from before
//
// The first one is what the plain address shows. Next to a search, see
// useKindAndSearch below: while somebody types, all kinds are looked through.
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";

const asIs = (id) => id;
const plain = (hash) => { try { return decodeURIComponent(hash.slice(1)); } catch { return ""; } };

export default function useKind(kinds, { old = asIs } = {}) {
  const { hash, key } = useLocation();
  const how = useNavigationType();
  const go = useNavigate();
  const named = () => { const id = old(plain(hash)); return kinds.includes(id) ? id : null; };
  const [kind, setKind] = useState(() => named() ?? kinds[0]);

  useEffect(() => {
    if (how === "REPLACE") return; // that is the page writing its own address
    const id = named();
    if (id || !hash) setKind(id ?? kinds[0]);
    // Once per entry of the history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const choose = useCallback((id) => {
    setKind(id);
    go({ search: window.location.search, hash: id === kinds[0] ? "" : id }, { replace: true, preventScrollReset: true });
  }, [go, kinds]);
  return [kind, choose];
}

/** The same for a kind that lives somewhere else, in ?cat= for example: a search
    starts with all of them, may be narrowed, and afterwards the kind from before is back. */
export function useNarrow(kind, setKind, query, all = "all") {
  const [narrow, setNarrow] = useState(all);
  const searching = !!query.trim();
  if (!searching && narrow !== all) setNarrow(all);
  return searching ? [narrow, setNarrow] : [kind, setKind];
}

/** Both together, the kind in the address (useKind) and the words beside it. */
export function useKindAndSearch(kinds, options) {
  const named = useKind(kinds, options);
  const [query, search] = useState("");
  const [kind, setKind] = useNarrow(...named, query, kinds[0]);
  return { kind, setKind, query, search };
}
