// Phones, places, weather and air.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Copy, Check, Minus, Plus, Sun } from 'lucide-react'
import { Button, Slider } from '../../ui'
import { hrefFor } from '../tools'
import { country, degrees, inside, num } from '../say'
import { B, BIG_FLAG, Bar, Country, Fact, Flag, Facts, Lead, Note, Out, Part, PlaceMap } from './parts'

/* ── Phone ── */
const LINES = { MOBILE: 'a mobile phone', FIXED_LINE: 'a landline', FIXED_LINE_OR_MOBILE: 'a landline or a mobile phone', TOLL_FREE: 'a free number', PREMIUM_RATE: 'a number that costs extra', SHARED_COST: 'a number with shared cost', VOIP: 'an internet phone', PERSONAL_NUMBER: 'a personal number', PAGER: 'a pager', UAN: 'a company number', VOICEMAIL: 'a voicemail box' }

function CopyLine({ label, value }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1600) } catch { /* not allowed: the text can be selected */ }
  }
  if (!value) return null
  return (
    <li className="flex items-center gap-4 py-2.5">
      <div className="min-w-0 flex-1"><p className="text-sm text-ink-2">{label}</p><p className="mt-0.5 text-lg font-medium tabular-nums text-ink-1 [overflow-wrap:anywhere]">{value}</p></div>
      <Button variant="subtle" onClick={copy} aria-label={done ? 'Copied' : `Copy: ${label}`} className="!min-h-[3rem] !w-12 !p-0" icon={done ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />} />
    </li>
  )
}

export function PhoneReport({ data: d, inputs }) {
  if (!d.valid) {
    const local = !/^\+/.test(d.input || inputs.num)
    return (
      <>
        <Lead verdict="Not a real number" tone="warn"><B>{d.input || inputs.num}</B> {d.possible ? 'has the right length, but no country uses it like that' : local ? 'cannot be read without its country' : 'fits no country'}.</Lead>
        <Note>{local ? 'Put the country code in front and leave out the first zero: 020 7946 0958 in London is +44 20 7946 0958.' : 'Check the digits. One may be missing, or one too many.'}</Note>
      </>
    )
  }
  const home = country(d.country)
  return (
    <>
      <Lead verdict="A real number" tone="good" picture={<Flag code={d.country} className={BIG_FLAG} />}>
        <B>{d.formatIntl}</B> is {LINES[d.type] || 'a number'}{home && <> in <B>{inside(d.country)}</B></>}.
      </Lead>
      <Part title="Ways to write it">
        <ul className="rep-rows">
          <CopyLine label="From abroad" value={d.formatIntl} />
          <CopyLine label={home ? `Inside ${inside(d.country)}` : 'At home'} value={d.formatNational} />
          <CopyLine label="For a computer" value={d.formatE164} />
        </ul>
      </Part>
      <Facts>
        <Fact label="Country code">+{d.countryCallingCode}</Fact>
        <Fact label="Country" to={home && hrefFor('wikipedia', { query: home })}>{home}</Fact>
      </Facts>
      <Note>This checks how the number is built. It does not say whose it is or whether anybody picks up.</Note>
    </>
  )
}

/* ── Place ── */
const TILE = 256
const at = (lat, lng, z) => {
  const n = 2 ** z
  const r = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180
  return [((lng + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n]
}

/** Streets around a point. Pictures by OpenStreetMap, only what fits the frame.
    When none of them comes, the world map of this site takes their place. */
function Streets({ lat, lng, box, name }) {
  const frame = useRef(null)
  const [wide, setWide] = useState(0)
  const fitting = useMemo(() => {
    const [s, n, w, e] = box.map(Number)
    const size = Math.max(Math.abs(e - w), Math.abs(n - s) * 1.6, 0.0005)
    return Math.max(3, Math.min(17, Math.floor(Math.log2((360 / size) * 2))))
  }, [box])
  const [zoom, setZoom] = useState(fitting)
  const [drawn, setDrawn] = useState(false)
  const [late, setLate] = useState(false)
  const refused = useRef(0)
  useEffect(() => { const t = setTimeout(() => setLate(true), 5000); return () => clearTimeout(t) }, [])
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWide(Math.round(e.contentRect.width)))
    ro.observe(frame.current)
    return () => ro.disconnect()
  }, [])
  if (late && !drawn) return <PlaceMap lat={lat} lng={lng} label={`World map, ${name} is marked`} />
  const high = 360
  const [cx, cy] = at(lat, lng, zoom)
  const tiles = []
  if (wide) {
    const n = 2 ** zoom
    for (let y = Math.floor(cy - high / 2 / TILE); y <= Math.floor(cy + high / 2 / TILE); y++) {
      for (let x = Math.floor(cx - wide / 2 / TILE); x <= Math.floor(cx + wide / 2 / TILE); x++) {
        if (y >= 0 && y < n) tiles.push({ key: `${zoom}/${((x % n) + n) % n}/${y}`, left: wide / 2 + (x - cx) * TILE, top: high / 2 + (y - cy) * TILE })
      }
    }
  }
  return (
    <div ref={frame} className={`relative overflow-hidden rounded-2xl bg-surface-2 ${drawn ? '' : 'mo-sweep'}`} style={{ height: high }}>
      <div role="img" aria-label={`Street map around ${name}`} className="osint-streets absolute inset-0">
        {tiles.map((t) => <img key={t.key} src={`https://tile.openstreetmap.org/${t.key}.png`} alt="" width={TILE} height={TILE} draggable={false} onLoad={(e) => { e.currentTarget.style.opacity = 1; setDrawn(true) }} onError={() => { refused.current += 1; if (refused.current >= tiles.length) setLate(true) }} className="absolute max-w-none opacity-0 transition-opacity duration-300" style={{ left: t.left, top: t.top }} />)}
      </div>
      <span aria-hidden className="osint-needle" />
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <Button onClick={() => setZoom((z) => Math.min(18, z + 1))} disabled={zoom >= 18} aria-label="Closer" className="osint-zoom" icon={<Plus aria-hidden size={20} />} />
        <Button onClick={() => setZoom((z) => Math.max(2, z - 1))} disabled={zoom <= 2} aria-label="Further away" className="osint-zoom" icon={<Minus aria-hidden size={20} />} />
      </div>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="absolute bottom-0 right-0 flex min-h-[44px] items-end p-2 text-xs font-medium text-ink-1"><span className="rounded bg-bg/90 px-2 py-1">© OpenStreetMap contributors</span></a>
    </div>
  )
}

// The words of the map makers, in plain English.
const KIND = { pedestrian: 'pedestrian street', footway: 'footpath', residential: 'street', living_street: 'street', primary: 'road', secondary: 'road', tertiary: 'road', unclassified: 'road', trunk: 'main road', service: 'service road', motorway: 'motorway', yes: 'building', house: 'address', commercial: 'commercial building', retail: 'shopping area', attraction: 'sight', artwork: 'work of art' }
const kindOf = (p) => { const k = p.type === 'administrative' ? p.addresstype : p.type; return KIND[k] || (k || '').replace(/_/g, ' ') }

export function PlaceReport({ data: list, brief }) {
  const [id, setId] = useState(list[0].place_id)
  const p = list.find((x) => x.place_id === id) || list[0]
  const [lat, lng] = [+p.lat, +p.lon]
  const name = p.name || p.display_name.split(',')[0]
  const a = p.address || {}
  const town = a.city || a.town || a.village || a.municipality || a.county
  return (
    <>
      <Lead><B>{name}</B> is {kindOf(p) && <>{/^[aeiou]/.test(kindOf(p)) ? 'an' : 'a'} {kindOf(p)} </>}{town && town !== name ? <>in <B>{[town, a.country].filter(Boolean).join(', ')}</B></> : a.country && a.country !== name ? <>in <B>{a.country}</B></> : 'on the map'}.</Lead>
      <Streets key={p.place_id} lat={lat} lng={lng} box={p.boundingbox} name={name} />
      <Facts>
        <Fact label="Address">{p.display_name}</Fact>
        <Fact label="Country">{a.country_code && <Country code={a.country_code} name={country(a.country_code)} />}</Fact>
        <Fact label="Coordinates" out={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}>{lat.toFixed(5)}, {lng.toFixed(5)}</Fact>
        <Fact label="Weather" to={hrefFor('open-meteo', { lat: lat.toFixed(4), lng: lng.toFixed(4) })}>The next two days there</Fact>
        <Fact label="Air" to={town && hrefFor('waqi', { city: town })}>{town && `Air quality in ${town}`}</Fact>
      </Facts>
      {list.length > 1 && !brief && (
        <Part title="Did you mean another one?">
          <ul className="rep-rows">
            {list.filter((x) => x !== p).map((x) => (
              <li key={x.place_id} className="py-1">
                <Button variant="subtle" block onClick={() => setId(x.place_id)} className="osint-row !min-h-[52px] !px-0 !py-2.5 !text-left hover:!bg-transparent">
                  <span className="min-w-0"><span className="block text-body font-medium text-ink-1">{x.name || x.display_name.split(',')[0]} <span className="font-normal text-ink-2">{kindOf(x)}</span></span><span className="mt-0.5 block text-sm text-ink-2">{x.display_name}</span></span>
                </Button>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </>
  )
}

/* ── Weather ── */
const SKY = [[0, 'Clear', Sun], [1, 'Mostly clear', CloudSun], [2, 'Some clouds', CloudSun], [3, 'Overcast', Cloud], [48, 'Fog', CloudFog], [57, 'Drizzle', CloudDrizzle], [67, 'Rain', CloudRain], [77, 'Snow', CloudSnow], [82, 'Showers', CloudRain], [86, 'Snow showers', CloudSnow], [99, 'Thunderstorm', CloudLightning]]
export const skyOf = (code) => SKY.find(([to]) => code <= to) || [0, 'Unknown', Cloud]
const f = (c) => Math.round(c * 1.8 + 32)
const utc = (t) => new Date(`${t}Z`)
const hourText = (t) => utc(t).toLocaleString('en', { weekday: 'short', hour: 'numeric', minute: '2-digit' })

export function WeatherReport({ data: d, brief }) {
  const now = d.current
  const h = d.hourly
  const start = Math.max(0, h.time.findIndex((t) => t.slice(0, 13) === now.time.slice(0, 13)))
  const hours = h.time.slice(start, start + 49).map((t, i) => ({ t, c: h.temperature_2m[start + i], rain: h.precipitation_probability[start + i] ?? 0, code: h.weather_code[start + i] }))
  const [pick, setPick] = useState(0)
  const it = hours[pick]
  const [, words, Icon] = skyOf(it.code)
  const temp = pick ? it.c : now.temperature_2m
  const cs = hours.map((x) => x.c)
  const [low, high] = [Math.min(...cs), Math.max(...cs)]
  const X = (i) => (i / (hours.length - 1)) * 1000
  const Y = (c) => 20 + (1 - (c - low) / (high - low || 1)) * 130
  const line = hours.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.c).toFixed(1)}`).join('')
  const wet = hours.find((x) => x.rain >= 60)
  return (
    <>
      <Lead>{wet === hours[0] ? 'It is probably wet now' : wet ? <>Rain or snow is likely from <B>{hourText(wet.t)}</B></> : <B>Probably dry for two days</B>}, between <B>{Math.round(low)} and {Math.round(high)} °C</B>.</Lead>
      <div className="osint-sky">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 pt-6 sm:px-8 sm:pt-8" aria-live="polite">
          <p className="flex items-center gap-4 sm:gap-6"><Icon aria-hidden strokeWidth={1.4} className="h-16 w-16 shrink-0 text-accent sm:h-20 sm:w-20" /><span><span className="block text-5xl font-semibold leading-none tracking-tight tabular-nums text-ink-1 sm:text-6xl">{num(temp, 1)}°</span><span className="mt-2 block text-body text-ink-2">{f(temp)} °F</span></span></p>
          <p className="text-right"><span className="block text-xl font-semibold text-ink-1">{words}</span><span className="mt-1 block text-body text-ink-2">{pick ? hourText(it.t) : 'Now'}, {it.rain}% chance of rain</span></p>
        </div>
        <svg viewBox="0 0 1000 220" preserveAspectRatio="none" role="img" aria-label={`Temperature over two days, from ${Math.round(low)} to ${Math.round(high)} degrees`} className="mt-4 block h-40 w-full sm:h-48">
          {hours.map((x, i) => <rect key={x.t} data-grow x={X(i) - 9} width="18" y={220 - x.rain * 0.9} height={x.rain * 0.9} rx="3" fill="var(--cat-eng)" opacity={i === pick ? 0.75 : 0.32} />)}
          <path data-draw d={line} fill="none" stroke="var(--cat-ai)" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path d={`M${X(pick)} 0V220`} stroke="var(--text-1)" strokeOpacity="0.5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={`M${X(pick)} ${Y(it.c)}h0`} stroke="var(--text-1)" strokeWidth="12" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div>
        <Slider min={0} max={hours.length - 1} value={pick} onChange={setPick} aria-label="Hour" tooltip={{ open: false }} styles={{ handle: { borderRadius: '50%' } }} ariaValueTextFormatterForHandle={(v) => hourText(hours[v].t)} />
        <p className="flex justify-between text-sm text-ink-2"><span>Now</span><span>In two days</span></p>
      </div>
      {!brief && <PlaceMap lat={d.latitude} lng={d.longitude} label="World map, the place is marked" />}
      <Facts>
        <Fact label="Wind now">{num(now.wind_speed_10m)} km/h</Fact>
        <Fact label="Humidity now">{now.relative_humidity_2m}%</Fact>
        <Fact label="Rain now">{now.precipitation ? `${num(now.precipitation, 1)} mm` : 'None'}</Fact>
        <Fact label="Height">{d.elevation != null && `${num(d.elevation)} m above the sea`}</Fact>
        <Fact label="Coordinates">{degrees(d.latitude, d.longitude)}</Fact>
      </Facts>
      <Note>Times are on your clock, not on the clock of that place.</Note>
    </>
  )
}

/* ── Air ── */
const AIR = [
  [50, 'Good', 'Open the windows. Nobody has to hold back.', 'var(--cat-game)', 'good'],
  [100, 'Fair', 'Fine for nearly everybody. Very sensitive people may notice it.', '#e5c03b', 'good'],
  [150, 'Bad for sensitive people', 'Children, older people and people with asthma should not run around outside for long.', '#f59e0b', 'warn'],
  [200, 'Unhealthy', 'Keep sports inside and the windows shut.', '#f0644b', 'bad'],
  [300, 'Very unhealthy', 'Stay inside if you can. A good mask helps outside.', '#b266d9', 'bad'],
  [500, 'Dangerous', 'Stay inside and keep the windows shut.', '#a13a52', 'bad'],
]
const STUFF = { pm25: ['Fine dust', 'PM2.5'], pm10: ['Dust', 'PM10'], o3: ['Ozone', 'O₃'], no2: ['Nitrogen dioxide', 'NO₂'], so2: ['Sulphur dioxide', 'SO₂'], co: ['Carbon monoxide', 'CO'] }
const bandOf = (v) => AIR.find(([to]) => v <= to) || AIR.at(-1)

export function AirReport({ data }) {
  const d = data.data
  const [, word, advice, hue, tone] = bandOf(d.aqi)
  const i = AIR.findIndex((a) => a[1] === word)
  const [from, to] = [i ? AIR[i - 1][0] : 0, AIR[i][0]]
  const where = ((i + Math.min(1, (d.aqi - from) / (to - from))) / AIR.length) * 100   // every band is as wide as the others
  const parts = Object.entries(STUFF).filter(([k]) => d.iaqi?.[k]?.v != null).map(([k, n]) => [...n, d.iaqi[k].v]).sort((a, b) => b[2] - a[2])
  const [city] = (d.city?.name || '').split(',')
  return (
    <>
      <Lead verdict={word} tone={tone}>The air in <B>{city}</B> is at <B>{d.aqi}</B> right now. {advice}</Lead>
      <div role="img" aria-label={`${d.aqi} on the scale from 0 to 500`} className="relative pt-14">
        <span aria-hidden data-pop className="absolute top-0 -translate-x-1/2 text-4xl font-semibold tabular-nums leading-none text-ink-1" style={{ left: `clamp(1.75rem, ${where}%, calc(100% - 2.25rem))` }}>{d.aqi}</span>
        <div className="flex gap-1">{AIR.map(([, w, , c]) => <span key={w} className="h-5 flex-1 rounded-md transition-opacity" style={{ background: c, opacity: w === word ? 1 : 0.3 }} />)}</div>
        <span aria-hidden className="absolute bottom-7 h-8 w-1.5 -translate-x-1/2 rounded-full bg-ink-1 shadow-[0_0_0_3px_rgb(var(--surface-1-c))]" style={{ left: `${where}%` }} />
        <div className="mt-2 flex gap-1 text-sm tabular-nums text-ink-2">{AIR.map(([n]) => <span key={n} className="flex-1 text-right">{n}</span>)}</div>
      </div>
      {parts.length > 0 && (
        <Part title="What is in it" aside="All on the same scale">
          <ul className="grid gap-x-12 gap-y-6 sm:grid-cols-2">
            {parts.map(([n, short, v]) => <li key={short}><p className="mb-2.5 flex items-baseline justify-between gap-4 text-body"><span className="font-medium text-ink-1">{n} <span className="font-normal text-ink-2">{short}</span></span><span className="tabular-nums text-ink-1">{num(v)}</span></p><Bar part={v / Math.max(100, parts[0][2])} hue={bandOf(v)[3]} /></li>)}
          </ul>
        </Part>
      )}
      <Facts>
        <Fact label="Measured for">{d.city?.name}</Fact>
        <Fact label="Time">{d.time?.iso && new Date(d.time.iso).toLocaleString('en', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}</Fact>
        <Fact label="Weather" to={d.city?.geo && hrefFor('open-meteo', { lat: d.city.geo[0], lng: d.city.geo[1] })}>The next two days there</Fact>
      </Facts>
      <Out href={d.city?.url}>Open the station</Out>
      <Note>This is the US air quality index. The highest single value decides. It comes from a computer model of the atmosphere, not from a sensor in your street.</Note>
    </>
  )
}
