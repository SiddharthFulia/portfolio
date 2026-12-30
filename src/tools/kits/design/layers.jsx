// A short list of layers: pick one, add, copy, move, hide, remove.
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { Group } from "./studio";

export const swap = (list, i, k) => { const l = [...list]; [l[i], l[k]] = [l[k], l[i]]; return l; };
export const patch = (list, i, change) => list.map((x, k) => (k === i ? { ...x, ...change } : x));

export default function Layers({ title = "Layers", list, at, set, make, name, chip, most = 8, least = 1, word = "layer" }) {
  const put = (next, on = at) => set({ list: next, at: Math.max(0, Math.min(on, next.length - 1)) });
  return (
    <Group title={title} end={<Button variant="subtle" disabled={list.length >= most} onClick={() => put([...list, make(list)], list.length)} icon={<Plus size={16} aria-hidden />}>Add</Button>}>
      <ul className="ds-list">
        {list.map((x, i) => (
          <li key={i} className="ds-item" data-on={i === at || undefined}>
            <Button variant="bare" aria-pressed={i === at} onClick={() => put(list, i)}>{chip && <span aria-hidden className="ds-chip" style={chip(x)} />}<span style={{ opacity: x.off ? 0.5 : 1 }}>{name(x, i)}</span></Button>
            {i === at && list.length > 1 && <Button variant="subtle" aria-label={i > 0 ? `Move ${word} ${i + 1} up` : `Move ${word} ${i + 1} down`} onClick={() => (i > 0 ? put(swap(list, i, i - 1), i - 1) : put(swap(list, i, i + 1), i + 1))} icon={i > 0 ? <ArrowUp size={16} aria-hidden /> : <ArrowDown size={16} aria-hidden />} />}
            {i === at && list.length < most && <Button variant="subtle" aria-label={`Copy ${word} ${i + 1}`} onClick={() => put([...list.slice(0, i + 1), { ...x }, ...list.slice(i + 1)], i + 1)} icon={<Copy size={15} aria-hidden />} />}
            <Button variant="subtle" aria-label={x.off ? `Show ${word} ${i + 1}` : `Hide ${word} ${i + 1}`} onClick={() => put(patch(list, i, { off: !x.off }), i)} icon={x.off ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />} />
            {list.length > least && <Button variant="subtle" aria-label={`Remove ${word} ${i + 1}`} onClick={() => put(list.filter((_, k) => k !== i), i <= at ? at - 1 : at)} icon={<X size={16} aria-hidden />} />}
          </li>
        ))}
      </ul>
    </Group>
  );
}
