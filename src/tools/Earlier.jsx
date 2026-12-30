// "Earlier" on a tool page: what was done with this tool before. Opens a piece
// of work, deletes one, and says where it is kept.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Popover } from "antd";
import { History, Trash2 } from "lucide-react";
import { Button } from "../components/ui";
import { allWork, onWorkChange } from "./work/device";
import { forget, isOnline } from "./work/online";
import { notice } from "../lib/notice";

export const ago = (at) => {
  const s = (Date.now() - at) / 1000;
  const f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return s < 60 ? "just now" : s < 3600 ? f.format(-Math.round(s / 60), "minute") : s < 86400 ? f.format(-Math.round(s / 3600), "hour") : s < 86400 * 30 ? f.format(-Math.round(s / 86400), "day") : new Date(at).toLocaleDateString();
};

export function useAllWork() {
  const [list, setList] = useState([]);
  const read = useCallback(() => allWork().then(setList), []);
  useEffect(() => { read(); return onWorkChange(read); }, [read]);
  return list;
}

export const forgetOne = (id) => forget(id).catch((e) => notice.error(e.message));

export default function Earlier({ tool, now, onOpen }) {
  const [open, setOpen] = useState(false);
  const list = useAllWork().filter((w) => w.tool === tool.slug);
  if (!list.length) return null;
  const body = (
    <div className="tl-earlier">
      <ul>
        {list.map((w) => (
          <li key={w.id}>
            <Button variant="bare" aria-current={w.id === now || undefined} onClick={() => { onOpen(w.id); setOpen(false); }}><span>{w.title}</span><small>{ago(w.updatedAt)}</small></Button>
            <Button variant="subtle" aria-label={`Delete ${w.title}`} onClick={() => forgetOne(w.id)} icon={<Trash2 size={15} aria-hidden />} />
          </li>
        ))}
      </ul>
      <p className="tl-hint">{isOnline() ? "Kept in this browser and online." : "Kept in this browser only."} <Link to="/tools#your-work">Manage</Link></p>
    </div>
  );
  return (
    <Popover trigger="click" placement="bottomRight" open={open} onOpenChange={setOpen} content={body} arrow={false}>
      <Button variant="ghost" icon={<History size={16} aria-hidden />} aria-expanded={open}>Earlier<span className="tl-count">{list.length}</span></Button>
    </Popover>
  );
}
