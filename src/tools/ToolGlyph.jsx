// The small icon of a tool (`slug`) or of a whole shelf (`shelf`), for the menu.
import { SHELF_ICONS, iconOf } from "./icons";

export default function ToolGlyph({ slug, shelf }) {
  const Icon = slug ? iconOf({ slug, cat: shelf }) : SHELF_ICONS[shelf];
  return <Icon size={18} strokeWidth={1.75} aria-hidden />;
}
