// EarthImagery: any place on Earth as Landsat 8 and 9 saw it last, from NASA GIBS.
//
//   place     a well-known one, a click on the map, numbers, or where you are:
//             each of them loads its picture at once
//   day       the newest clear pass before it; Landsat comes by every few days
//   width     how much ground the picture shows

import { useState, useRef, useCallback, useEffect } from 'react'
import { fetchEarthImagery } from '../../api/nasa'
import { ModuleHero, Stage, FilterChips, FriendlyError, Field, fieldClass } from './ModuleShell'
import WorldMap, { Pin, x, y } from './WorldMap'
import { Result } from '../redesign/motion'
import { Button, Slider } from '../ui'
import { DrawnGround } from './drawn'

const PRESETS = [
  { key: 'ny',      label: 'New York',        lat: 40.7128,   lon: -74.006 },
  { key: 'london',  label: 'London',          lat: 51.5074,   lon: -0.1278 },
  { key: 'tokyo',   label: 'Tokyo',           lat: 35.6762,   lon: 139.6503 },
  { key: 'sydney',  label: 'Sydney',          lat: -33.8688,  lon: 151.2093 },
  { key: 'dubai',   label: 'Dubai',           lat: 25.2048,   lon: 55.2708 },
  { key: 'paris',   label: 'Paris',           lat: 48.8566,   lon: 2.3522 },
  { key: 'mumbai',  label: 'Mumbai',          lat: 19.076,    lon: 72.8777 },
  { key: 'sp',      label: 'São Paulo',       lat: -23.5505,  lon: -46.6333 },
  { key: 'cairo',   label: 'Cairo',           lat: 30.0444,   lon: 31.2357 },
  { key: 'gc',      label: 'Grand Canyon',    lat: 36.1069,   lon: -112.1129 },
  { key: 'amazon',  label: 'Amazon',          lat: -3.4653,   lon: -62.2159 },
  { key: 'sahara',  label: 'Sahara Desert',   lat: 23.4162,   lon: 25.6628 },
]
const today = () => new Date().toISOString().slice(0, 10)
const presetAt = (lat, lon) => PRESETS.find((p) => p.lat === +lat && p.lon === +lon)
const degrees = (lat, lon) => `${Math.abs(lat).toFixed(3)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(3)}° ${lon < 0 ? 'W' : 'E'}`
const nice = (date) => new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const across = (dim) => Math.round(dim * 111)

const EarthImagery = () => {
  const [lat, setLat] = useState('40.7128')
  const [lon, setLon] = useState('-74.006')
  const [date, setDate] = useState(today)
  const [dim, setDim] = useState(0.15)
  const [shot, setShot] = useState(null) // { url, date, lat, lon, dim } of the loaded crop
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [geoState, setGeoState] = useState('idle') // idle | loading | denied
  const abortRef = useRef(null)
  const stageRef = useRef(null)

  const valid = lat !== '' && lon !== '' && Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180

  // Loads what is set, or with something changed about it right now.
  const fetchImage = useCallback(async (now = {}) => {
    const ask = { lat, lon, date, dim, ...now }
    if (ask.lat === '' || ask.lon === '') { setError('No coordinates given'); return }
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    const { data, error: err } = await fetchEarthImagery(ask, { signal: controller.signal })
    if (controller.signal.aborted) return
    setLoading(false)
    setError(err)
    if (data) setShot({ ...data, lat: ask.lat, lon: ask.lon, dim: ask.dim })
  }, [lat, lon, date, dim])

  useEffect(() => {
    fetchImage()
    return () => abortRef.current?.abort()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url) }, [shot])

  const goTo = (nextLat, nextLon) => {
    const at = { lat: String(nextLat), lon: String(nextLon) }
    setLat(at.lat)
    setLon(at.lon)
    fetchImage(at)
  }
  const useMyLocation = () => {
    if (!navigator.geolocation) { setGeoState('denied'); return }
    setGeoState('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoState('idle')
        goTo(pos.coords.latitude.toFixed(4), pos.coords.longitude.toFixed(4))
      },
      () => setGeoState('denied'),
      { timeout: 8000 }
    )
  }

  const place = shot && presetAt(shot.lat, shot.lon)?.label

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Earth *imagery*"
        subtitle="Any place on the planet as the Landsat satellites saw it on their last clear pass. Click the map to go there."
        live={false}
      />

      <FilterChips
        label="Places"
        options={PRESETS.map(p => ({ key: p.key, label: p.label }))}
        value={presetAt(lat, lon)?.key || ''}
        onChange={(key) => { const p = PRESETS.find((one) => one.key === key); goTo(p.lat, p.lon) }}
      />

      <div ref={stageRef}>
        <Stage label="Satellite picture" aria-busy={loading}>
          <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="relative aspect-square overflow-hidden bg-surface-1 lg:aspect-auto lg:min-h-[36rem]">
              {/* where it will be, on the map, until the satellite picture is here */}
              {!shot && valid && <div aria-hidden className={`absolute inset-0 ${loading ? '' : 'opacity-30'}`}><DrawnGround at={[+lon, +lat]} span={9} /></div>}
              {shot && (
                <Result on={shot.url} how="scan">
                  <img src={shot.url} alt={`${place || degrees(+shot.lat, +shot.lon)} from space`} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loading ? 'opacity-40' : ''}`} />
                </Result>
              )}
              {loading && <div role="status" className="mo-sweep absolute inset-0 flex items-end p-4 sm:p-6"><p className="rounded-xl bg-black/70 px-3.5 py-2 text-body text-white">Looking for the last clear pass</p></div>}
              {error && !loading && !shot && <div className="absolute inset-0 flex items-center p-5 sm:p-10"><FriendlyError error={error} onRetry={() => fetchImage()} className="w-full" /></div>}
              {shot && !loading && (
                <p className="absolute bottom-4 left-4 rounded-xl bg-black/70 px-3.5 py-2 text-sm text-white sm:bottom-6 sm:left-6">
                  {shot.date ? nice(shot.date) : 'Date not known'}, {across(shot.dim)} km across
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col">
              <WorldMap
                compact look="day" focus={[+lon || 0, +lat || 0]} label={`Map, ${degrees(+lat, +lon)} is marked`}
                onPick={(lng, la) => goTo(Math.max(-85, Math.min(85, la)).toFixed(3), lng.toFixed(3))}
                className="border-b border-line max-lg:border-t"
              >
                {valid && (
                  <g key={`${lat},${lon}`}>
                    <circle className="ev-ping" cx={x(+lon)} cy={y(+lat)} r="12" fill="none" stroke="#ffb454" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    <Pin at={[+lon, +lat]} hue="#ffb454" size={10} active />
                  </g>
                )}
              </WorldMap>

              <form onSubmit={(e) => { e.preventDefault(); fetchImage() }} className="flex flex-1 flex-col justify-between gap-6 p-5 sm:p-8">
                <div>
                  <h2 className="text-3xl font-semibold leading-tight tracking-tight">{presetAt(lat, lon)?.label || 'Your own place'}</h2>
                  <p className="mt-1.5 text-body tabular-nums text-ink-2">{valid ? degrees(+lat, +lon) : 'Latitude goes from -90 to 90, longitude from -180 to 180.'}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Latitude"><input type="number" inputMode="decimal" step="any" min="-90" max="90" required value={lat} onChange={(e) => setLat(e.target.value)} className={fieldClass} /></Field>
                  <Field label="Longitude"><input type="number" inputMode="decimal" step="any" min="-180" max="180" required value={lon} onChange={(e) => setLon(e.target.value)} className={fieldClass} /></Field>
                  <Field label="Last clear pass before" className="col-span-2"><input type="date" value={date} max={today()} required onChange={(e) => setDate(e.target.value)} className={fieldClass} /></Field>
                  <div className="col-span-2">
                    <p className="flex justify-between text-sm font-medium text-ink-2"><span>Width of the picture</span><span className="tabular-nums text-ink-1">{across(dim)} km</span></p>
                    <Slider min={0.02} max={0.5} step={0.01} value={dim} onChange={setDim} onChangeComplete={(v) => fetchImage({ dim: v })} tooltip={{ open: false }} ariaLabelForHandle="Width of the picture in degrees" className="!mx-1 !mb-0" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button htmlType="submit" variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" loading={loading && !!shot} disabled={!valid}>Get the picture</Button>
                  <Button className="min-h-[48px] !rounded-full !px-6" onClick={useMyLocation} loading={geoState === 'loading'}>Where I am</Button>
                  {geoState === 'denied' && <p role="alert" className="w-full text-body text-ink-1">Your browser did not share your location. Click the map instead.</p>}
                </div>
                {error && !loading && shot && <p role="alert" className="text-body text-ink-1">That one did not load, so you still see the picture before it. Try another day or place.</p>}
              </form>
            </div>
          </div>
        </Stage>
      </div>
    </div>
  )
}

export default EarthImagery
