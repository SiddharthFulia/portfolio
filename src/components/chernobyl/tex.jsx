// Formulas of the reactor page and what each symbol means.
import { useMemo } from 'react'
import { Tooltip } from 'antd'
import katex from 'katex'

const render = (src, display) =>
  katex.renderToString(src, { throwOnError: false, displayMode: !!display, strict: 'ignore', output: 'html' })

export function Tex({ src, display, className = '' }) {
  const html = useMemo(() => render(src, display), [src, display])
  return (
    <span
      className={`katex-host ${display ? 'block overflow-x-auto overflow-y-hidden py-1' : 'inline-block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function Sym({ tex, help, className = '' }) {
  return (
    <Tooltip title={help} styles={{ root: { maxWidth: 340 } }}>
      <span
        tabIndex={0}
        className={`katex-host inline-block cursor-help underline decoration-dotted decoration-from-font underline-offset-4 ${className}`}
        dangerouslySetInnerHTML={{ __html: render(tex) }}
      />
    </Tooltip>
  )
}

export const HELP = {
  beta: 'The share of neutrons that arrive late, from decaying fragments. About 0.65 % for uranium-235. Reactivity is measured in units of it: one β is one dollar.',
  Lambda: 'Time from one generation of prompt neutrons to the next, about a thousandth of a second in an RBMK.',
  prompt: 'Prompt critical: the late neutrons no longer matter, only the immediate cascade counts. Power runs away.',
  rods: 'What the control rods add or take away. Rods in slows the reaction. In an RBMK the graphite tips briefly speed it up on the way in.',
  steam: 'Steam absorbs fewer neutrons than water. In an RBMK more steam means more fission, more heat and more steam again.',
  doppler: 'Hot fuel absorbs more neutrons in uranium-238. The only fast brake in this design, and a weak one.',
  xenon: 'Xenon-135 soaks up neutrons. It keeps building from iodine-135 for hours after a shutdown.',
  iodine: 'Iodine-135 comes from fission, has a half-life of 6.6 hours and turns into xenon-135.',
  xenon135: 'Xenon-135 absorbs about 2.6 million barns of thermal neutrons, more than any other known nucleus. Half-life 9.2 hours.',
  T: 'How long the reactor ran before the shutdown.',
  fuel: 'Temperature in the middle of the fuel pellets. They melt at about 2800 °C.',
  water: 'Temperature of the cooling water. At the pressure in an RBMK it boils at about 284 °C.',
  void: 'Share of steam in the channels. 0 % is all water, 100 % is a dry channel.',
  flow: 'Cooling water pumped through the core each second. Less water means more boiling.',
  power: 'Heat made by the reactor. An RBMK-1000 runs at 3200 MW of heat, which gives 1000 MW of electricity.',
  late: 'Fragments that will still send out neutrons. Six groups, with half-lives from 55 seconds down to a fifth of a second.',
  rodpos: '0 % is fully in, 100 % fully out. Above 90 % the graphite tips push the power up before the rods can brake it.',
  xenon0: '1 is the level at steady full power. After a shutdown it climbs to about three times that: the xenon pit.',
  duration: 'How many seconds are simulated. The accident itself took under a minute.',
  dt: 'The time step of the calculation. Use small steps for an emergency shutdown.',
}
