// A tool as a picture for the menu: its icon, large, on the colour of its shelf.
import { categoryAt } from "./categories";
import { iconOf } from "./icons";
import { toolAt } from "./registry";

export default function ToolPicture({ slug }) {
  const tool = toolAt(slug);
  if (!tool) return null;
  const Icon = iconOf(tool), { hue } = categoryAt(tool.cat);
  return (
    <span className="absolute inset-0 grid place-items-center [container-type:size]" style={{ background: `radial-gradient(120% 120% at 80% 0%, color-mix(in srgb, ${hue} 46%, transparent), transparent 70%), color-mix(in srgb, ${hue} 13%, var(--surface-2))`, color: `color-mix(in srgb, ${hue} 55%, var(--text-1))` }}>
      <Icon strokeWidth={1.5} style={{ width: "46cqmin", height: "46cqmin" }} />
    </span>
  );
}
