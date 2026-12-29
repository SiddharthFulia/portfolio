// WeatherViz — open-meteo.
//
// Open-Meteo returns { current: { temperature_2m, wind_speed_10m,
// precipitation, relative_humidity_2m }, hourly: { time: [], temperature_2m: [],
// weather_code: [] } }. We show the current block big + a compact 12-hour
// temperature strip.

import { CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from 'lucide-react'
import { Roll } from '../../redesign/motion'
import { HeroLine, Chip, CollapseRawJson } from './_shared.jsx'

// WMO weather code → icon and its name. Compact mapping — good enough for
// a summary strip; the raw JSON footer exposes the numeric code for anyone
// who needs the exact WMO reference.
const SKIES = [
  [0, Sun, 'clear'], [3, CloudSun, 'partly cloudy'], [48, CloudFog, 'fog'], [57, CloudDrizzle, 'drizzle'],
  [67, CloudRain, 'rain'], [77, CloudSnow, 'snow'], [82, CloudRain, 'showers'], [86, CloudSnow, 'snow showers'], [99, CloudLightning, 'thunderstorm'],
]
function Sky({ code }) {
  const [, Icon, name] = (code != null && SKIES.find(([upTo]) => code <= upTo)) || []
  return Icon ? <Icon role='img' aria-label={name} size={20} strokeWidth={1.75} className='mx-auto text-ink-2' /> : null
}

export default function WeatherViz({ data }) {
  const c = data?.current
  if (!c) {
    return (
      <div>
        <div className='text-ink-3 text-xs'>No weather data for that coordinate.</div>
        <CollapseRawJson data={data} />
      </div>
    )
  }
  const hourly = data.hourly || {}
  const times = hourly.time || []
  const temps = hourly.temperature_2m || []
  const codes = hourly.weather_code || []
  // `current` ticks every 15 min, `hourly` on the hour: match on the hour.
  const nowIdx = Math.max(0, times.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13)))
  const strip = times.slice(nowIdx, nowIdx + 12).map((t, i) => ({
    t, temp: temps[nowIdx + i], code: codes[nowIdx + i],
  }))
  return (
    <div>
      <HeroLine
        eyebrow='Now'
        value={<><span className='text-3xl'><Roll value={`${Math.round(c.temperature_2m)}°`} /></span> <span className='text-xs text-ink-2 font-normal'>{data.current_units?.temperature_2m || 'C'}</span></>}
        sub={`Humidity ${c.relative_humidity_2m}% · Wind ${c.wind_speed_10m} ${data.current_units?.wind_speed_10m || 'km/h'}`}
        right={<Chip tone='cyan'>{data.timezone_abbreviation || 'UTC'}</Chip>}
      />
      {strip.length > 0 && (
        <div className='flex overflow-x-auto gap-1 mt-2 pb-1'>
          {strip.map((h) => (
            <div key={h.t} className='shrink-0 w-14 text-center bg-ink-1/[0.03] rounded px-1 py-1.5'>
              <div className='text-[9px] text-ink-3'>{h.t?.slice(11, 16)}</div>
              <div className='my-1 h-5'><Sky code={h.code} /></div>
              <div className='text-ink-1 text-xs'>{Math.round(h.temp)}°</div>
            </div>
          ))}
        </div>
      )}
      <CollapseRawJson data={data} />
    </div>
  )
}
