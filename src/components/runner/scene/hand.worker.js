import carve from './hand'

self.onmessage = ({ data: name }) => {
  const hand = carve(name)
  self.postMessage({ name, hand }, Object.values(hand).map((list) => list.buffer))
}
