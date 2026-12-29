// Pictures of the Earth from NASA GIBS: any box, any day, no key, open to
// browsers (https://nasa-gibs.github.io/gibs-api-docs).
const WMS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi'
const DAILY = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor'
const STILL = 'BlueMarble_NextGeneration'

const day = (date) => date.toISOString().slice(0, 10)
// The newest day that every orbit has finished.
export const lastFullDay = () => new Date(Date.now() - 30 * 3_600_000)

/** How far north the Sun stands overhead on that day, in degrees. */
export const sunLat = (date) => {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  return -23.44 * Math.cos((2 * Math.PI * ((date - start) / 86_400_000 + 10)) / 365.25)
}

const picture = (layer, [south, west, north, east], width, height, date) => `${WMS}?${new URLSearchParams({
  SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: '1.3.0', CRS: 'EPSG:4326', FORMAT: 'image/jpeg',
  LAYERS: layer, BBOX: [south, west, north, east].map((n) => +n.toFixed(3)).join(','), WIDTH: width, HEIGHT: height, ...(date && { TIME: day(date) }),
})}`

/** The whole Earth, yesterday. */
export const earthYesterday = (width = 2048) => picture(DAILY, [-90, -180, 90, 180], width, width / 2, lastFullDay())

/** A place, yesterday. In its polar night there is nothing to see: a still then. */
export function placeYesterday(lng, lat, { span = 5, width = 760, height = 480 } = {}) {
  const date = lastFullDay()
  const dark = 90 - Math.abs(lat - sunLat(date)) < 8
  const tall = (span * height) / width
  const south = Math.min(90 - tall, Math.max(-90, lat - tall / 2))
  const box = [south, lng - span / 2, south + tall, lng + span / 2]
  return { src: picture(dark ? STILL : DAILY, box, width, height, dark ? null : date), date: dark ? null : date }
}
