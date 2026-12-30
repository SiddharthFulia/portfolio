// One of a few, side by side: the site's CategoryRail as the tools use it.
//
//   <Pick label="Beats in a bar" options={[[3, "3"], [4, "4", Icon]]} value={bar} onChange={setBar} />
//
// The options stand in as many columns as their words leave room for. row: one
// line as wide as its words, swiped when it is too long. Without a value that
// is in the list none is marked. A label that is only a sign has its name in
// fourth place.
import CategoryRail from "../../components/redesign/ui/CategoryRail";

const withIcon = (label, Icon) => <span className="inline-flex items-center gap-2"><Icon size={16} aria-hidden />{label}</span>;

export default function Pick({ options, row = false, cell = 44, ...rest }) {
  return <CategoryRail small marks={false} cell={row ? undefined : cell} options={options.map(([key, label, Icon, name]) => ({ key, name, title: name, label: Icon ? withIcon(label, Icon) : label }))} {...rest} />;
}
