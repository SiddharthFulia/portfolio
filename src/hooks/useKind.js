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

/** The kind beside a search field: a search starts with all of them, may be
    narrowed, and without words the kind from before is back. */
export function useKindAndSearch(kinds, options) {
  const [kind, setKind] = useKind(kinds, options);
  const [query, setQuery] = useState("");
  const [narrow, setNarrow] = useState(kinds[0]);
  const search = (words) => { if (!query.trim()) setNarrow(kinds[0]); setQuery(words); };
  return query.trim() ? { kind: narrow, setKind: setNarrow, query, search } : { kind, setKind, query, search };
}
