// Tile: one thing in a list you can open. The glass card of the rest of the
// site, as a real button.
import GlassCard from '../redesign/ui/GlassCard'

export default function Tile({ className = '', children, ...rest }) {
  return <GlassCard as="button" type="button" className={`flex w-full min-w-0 flex-col items-stretch justify-start text-left ${className}`} {...rest}>{children}</GlassCard>
}
