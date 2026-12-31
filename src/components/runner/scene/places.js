// The three places of the way, one after the other, LONG metres each, for ever.
// Only colours and numbers: what stands there is in sea.js, garden.js and north.js.
//   top, mid, low   the sky from above to the horizon; the haze has its colour too
//   glow, at        the light in the sky and where it stands; disc: how large; seas: the spots of a moon
//   floor           the water, or the clouds, dark and light
//   edge            the two colours the path shines in
export const LONG = 400

export const PLACES = [
  {
    name: 'Moonlit sea', the: 'the moonlit sea',
    top: '#040613', mid: '#131a45', low: '#3a3c78', glow: '#ffe6c2', at: [0.17, 0.15, -1], shine: 0.62, disc: 0.0046, seas: 0.6, stars: 1, veil: 0.55, veilTint: '#6b6496', north: 0,
    deep: '#05081a', light: '#4a4f92', clouds: 0,
    panel: '#1a1f45', edge: ['#ffb14a', '#ff6d8f'], dust: '#ffd9a0',
    sun: '#cdd4ff', power: 1.5, above: '#6f7fd6', below: '#8a5a63', fill: 1.45, rim: '#ffd9a8', rimPower: 1.7,
    stone: '#c3c6ec', near: 30, far: 175,
  },
  {
    name: 'Cloud gardens', the: 'the cloud gardens',
    top: '#3f4fb5', mid: '#b98bd6', low: '#ffc9c0', glow: '#fff1cf', at: [-0.24, 0.10, -1], shine: 0.72, disc: 0.0034, seas: 0, stars: 0.12, veil: 0.7, veilTint: '#ffe3e6', north: 0,
    deep: '#a98cd2', light: '#fff0ee', clouds: 1,
    panel: '#7a4c9c', edge: ['#ffd27a', '#ff8fb0'], dust: '#ffffff',
    sun: '#fff0d6', power: 2.3, above: '#b9b4ff', below: '#e6a5b8', fill: 1.55, rim: '#fff0cf', rimPower: 1.1,
    stone: '#efe2f4', near: 45, far: 210,
  },
  {
    name: 'Northern light', the: 'the northern light',
    top: '#01040c', mid: '#052330', low: '#0f5560', glow: '#a8ffe4', at: [0.16, 0.27, -1], shine: 0.3, disc: 0.0012, seas: 0.6, stars: 1, veil: 0, veilTint: '#0f5560', north: 1,
    deep: '#010910', light: '#1f7f86', clouds: 0,
    panel: '#0e3442', edge: ['#7dffd2', '#a78bff'], dust: '#d8fff4',
    sun: '#c4f4ff', power: 1.6, above: '#4fc7c0', below: '#3b3a7a', fill: 1.5, rim: '#8effd6', rimPower: 1.6,
    stone: '#8fc6dc', near: 28, far: 165,
  },
]

export const placeAt = (way) => ((Math.floor(way / LONG) % PLACES.length) + PLACES.length) % PLACES.length
