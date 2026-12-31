// The knapsack: which things are worth the most and still fit? Each is there once.
// best[i][w] is the answer for the first i things and room for w kilos: without the
// new one, or with it in the room that is left. Time and memory O(things · capacity).
type Thing = { name: string; weight: number; value: number }

const THINGS: Thing[] = [
  { name: 'tent', weight: 2, value: 6 },
  { name: 'stove', weight: 2, value: 10 },
  { name: 'camera', weight: 3, value: 12 },
  { name: 'laptop', weight: 5, value: 20 },
  { name: 'rope', weight: 1, value: 3 },
]

export function pack(things: Thing[], capacity: number): { value: number; packed: Thing[] } {
  const best = [Array<number>(capacity + 1).fill(0)]
  things.forEach(({ weight, value }, i) => {
    best.push(best[i].map((without, room) => (
      weight <= room ? Math.max(without, best[i][room - weight] + value) : without
    )))
  })

  // Back through the table: where the number changed, that thing went in.
  const packed: Thing[] = []
  let room = capacity
  for (let i = things.length; i > 0; i--) {
    if (best[i][room] === best[i - 1][room]) continue
    packed.unshift(things[i - 1])
    room -= things[i - 1].weight
  }
  return { value: best[things.length][capacity], packed }
}

const capacity = 8
const { value, packed } = pack(THINGS, capacity)
console.log(value, packed.map((thing) => thing.name).join(' '))
