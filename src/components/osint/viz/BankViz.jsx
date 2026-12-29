// BankViz — fdic.
//
// FDIC BankFind returns { data: [{ data: { NAME, CERT, ADDRESS, CITY, STALP,
// ZIP, ACTIVE } }] }. Yes — data.data is nested. We flatten once and render
// a compact table of matching institutions.

import { HeroLine, Chip, CollapseRawJson } from './_shared.jsx'

export default function BankViz({ data }) {
  const rows = (data?.data || []).map((r) => r.data || r).filter(Boolean)
  return (
    <div>
      <HeroLine
        eyebrow='FDIC BankFind'
        value={`${rows.length} match${rows.length === 1 ? '' : 'es'}`}
        sub='US-insured institutions'
      />
      {rows.length === 0 ? (
        <div className='text-ink-3 text-xs'>No results — try a shorter name fragment or a specific state.</div>
      ) : (
        <div className='overflow-auto max-h-72 -mx-2' data-lenis-prevent>
          <table className='w-full min-w-[400px] text-xs'>
            <thead>
              <tr className='text-left text-ink-3 border-b border-white/5'>
                <th className='px-2 py-1.5 font-medium'>Name</th>
                <th className='px-2 py-1.5 font-medium w-16'>Cert</th>
                <th className='px-2 py-1.5 font-medium'>Location</th>
                <th className='px-2 py-1.5 font-medium w-14 text-right'>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.CERT || i}`} className='border-b border-ink-1/[0.03]'>
                  <td className='px-2 py-1.5 text-ink-1 truncate max-w-[10rem]' title={r.NAME}>{r.NAME}</td>
                  <td className='px-2 py-1.5 font-mono text-ink-2'>{r.CERT}</td>
                  <td className='px-2 py-1.5 text-ink-2'>{r.CITY}, {r.STALP}</td>
                  <td className='px-2 py-1.5 text-right'>
                    {r.ACTIVE ? <Chip tone='emerald'>active</Chip> : <Chip tone='rose'>closed</Chip>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <CollapseRawJson data={data} />
    </div>
  )
}
