// UrlscanViz — urlscan.
//
// Search returns { total, results: [{ _id, task: { url, time }, page: { ip,
// country, server } }] }. Scanned URLs are often malicious, so they are shown
// as plain text and only the urlscan.io report is linked.

import { flagEmoji, HeroLine, CollapseRawJson } from './_shared.jsx'

export default function UrlscanViz({ data }) {
  const rows = data?.results || []
  return (
    <div>
      <HeroLine
        eyebrow='urlscan.io'
        value={data?.has_more ? `${data.total.toLocaleString()}+ scans` : `${data?.total ?? rows.length} scans`}
        sub={rows.length ? `latest ${rows.length} shown` : 'Nothing scanned for that query yet'}
      />
      <ul className='max-h-64 overflow-y-auto divide-y divide-line text-xs' data-lenis-prevent>
        {rows.map((r) => (
          <li key={r._id} className='py-1.5'>
            <div className='text-ink-1 font-mono break-words [overflow-wrap:anywhere]'>{r.task?.url}</div>
            <div className='flex items-center justify-between gap-2 text-[10px] text-ink-3'>
              <span className='min-w-0 break-words'>
                {r.page?.country && `${flagEmoji(r.page.country)} `}{r.page?.ip || 'no IP'} · {new Date(r.task?.time).toLocaleDateString()}
              </span>
              <a href={`https://urlscan.io/result/${r._id}/`} target='_blank' rel='noopener noreferrer' className='shrink-0 text-accent hover:opacity-80'>
                Report →
              </a>
            </div>
          </li>
        ))}
      </ul>
      <CollapseRawJson data={data} />
    </div>
  )
}
